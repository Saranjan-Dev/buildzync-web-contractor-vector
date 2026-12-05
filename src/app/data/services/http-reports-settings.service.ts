import { Injectable, inject } from '@angular/core';
import { Observable, catchError, forkJoin, map, of, switchMap, throwError } from 'rxjs';
import { ApiError } from '../../core/http/api-error';
import { ApiService } from '../../core/http/api.service';
import type {
  BackendClaimDetail,
  BackendCommandReceipt,
  BackendContractorAiFeatureConfig,
  BackendContractorCompanyProfileResponse,
  BackendContractorProjectDetail,
  BackendContractorProjectSummary,
  BackendCurrentUserResponse,
  BackendListEnvelope,
  BackendMilestoneDetail,
  BackendNotificationListResponse,
  BackendProjectStatusHistoryItem,
} from '../../core/http/backend-dtos';
import {
  mapAiFeatureConfig,
  mapCommandReceipt,
  mapCompanyProfileToOrg,
  mapCurrentUserToProfile,
  mapLocale,
  mapMilestoneDetail,
  mapNotificationItem,
  mapPortalRole,
  mapProjectStatus,
  mapVerificationState,
  minorUnitsToLkr,
} from '../../core/http/backend-mappers';
import { AuthSessionService } from '../../core/services/auth-session.service';
import { ReportsSettingsService } from '../../core/services/reports-settings.service';
import type {
  AccountSettingsSnapshot,
  AiFeatureSwitchItem,
  AuditLogEvent,
  ChangePasswordPayload,
  CommandReceipt,
  NotificationItem,
  PortfolioReportSnapshot,
  ProjectReportRow,
  UpdateAccountProfilePayload,
  UpdateCompanySettingsPayload,
} from '../models';

@Injectable()
export class HttpReportsSettingsService extends ReportsSettingsService {
  private readonly api = inject(ApiService);
  private readonly session = inject(AuthSessionService);

  override getPortfolioReport(): Observable<PortfolioReportSnapshot> {
    return this.api
      .get<BackendListEnvelope<BackendContractorProjectSummary>>('/contractor/projects', {
        params: { page: 1, pageSize: 100 },
      })
      .pipe(
        switchMap((envelope) => {
          const items = envelope?.items ?? [];
          if (items.length === 0) {
            return of<PortfolioReportSnapshot>({
              totalContractValueLkr: 0,
              totalVerifiedCashLkr: 0,
              totalPendingClaimsLkr: 0,
              averagePhysicalProgress: 0,
              activeProjectsCount: 0,
              completedProjectsCount: 0,
              rows: [],
            });
          }

          return forkJoin(
            items.map((p) =>
              forkJoin({
                detail: this.api
                  .get<BackendContractorProjectDetail>(`/contractor/projects/${p.id}`)
                  .pipe(catchError(() => of(null))),
                claims: this.api
                  .get<readonly BackendClaimDetail[]>(`/projects/${p.id}/claims`)
                  .pipe(catchError(() => of([] as readonly BackendClaimDetail[]))),
                milestones: this.api
                  .get<readonly BackendMilestoneDetail[]>(`/projects/${p.id}/milestones`)
                  .pipe(catchError(() => of([] as readonly BackendMilestoneDetail[]))),
              }),
            ),
          ).pipe(
            map((bundles) => {
              let totalContractValueLkr = 0;
              let totalVerifiedCashLkr = 0;
              let totalPendingClaimsLkr = 0;
              let activeProjectsCount = 0;
              let completedProjectsCount = 0;

              const rows: ProjectReportRow[] = items.map((sum, idx) => {
                const { detail, claims, milestones } = bundles[idx];
                const status = mapProjectStatus(detail?.status ?? sum.status);
                const contractValueLkr = minorUnitsToLkr(
                  detail?.approvedContractMinorUnits ?? sum.approvedContractMinorUnits,
                );
                const verifiedCashLkr = detail
                  ? minorUnitsToLkr(detail.totalPaidMinorUnits)
                  : claims.reduce(
                      (s, c) => s + minorUnitsToLkr(c.paidAmountMinorUnits),
                      0,
                    );
                const pendingClaimsLkr = claims
                  .filter(
                    (c) =>
                      c.status !== 'Reconciled' &&
                      c.status !== 'Rejected' &&
                      c.status !== 'Cancelled',
                  )
                  .reduce(
                    (s, c) =>
                      s +
                      Math.max(
                        0,
                        minorUnitsToLkr(c.totalAmountMinorUnits) -
                          minorUnitsToLkr(c.paidAmountMinorUnits),
                      ),
                    0,
                  );

                const mappedMs = milestones.map(mapMilestoneDetail);
                const totalWeight = mappedMs.reduce((s, m) => s + m.weightPercent, 0);
                const reportedProgressPercent =
                  totalWeight > 0
                    ? Math.round(
                        mappedMs.reduce(
                          (s, m) => s + m.weightPercent * m.reportedProgressPercent,
                          0,
                        ) / totalWeight,
                      )
                    : status === 'Completed'
                      ? 100
                      : 0;
                const acceptedProgressPercent =
                  totalWeight > 0
                    ? Math.round(
                        mappedMs.reduce(
                          (s, m) => s + m.weightPercent * m.acceptedProgressPercent,
                          0,
                        ) / totalWeight,
                      )
                    : status === 'Completed'
                      ? 100
                      : 0;

                totalContractValueLkr += contractValueLkr;
                totalVerifiedCashLkr += verifiedCashLkr;
                totalPendingClaimsLkr += pendingClaimsLkr;
                if (status === 'Active' || status === 'HandoverPending') {
                  activeProjectsCount++;
                } else if (status === 'Completed') {
                  completedProjectsCount++;
                }

                return {
                  projectId: sum.id,
                  title: sum.title,
                  district: sum.district,
                  status,
                  contractValueLkr,
                  verifiedCashLkr,
                  pendingClaimsLkr,
                  reportedProgressPercent,
                  acceptedProgressPercent,
                };
              });

              const averagePhysicalProgress =
                rows.length > 0
                  ? Math.round(
                      rows.reduce((s, r) => s + r.reportedProgressPercent, 0) /
                        rows.length,
                    )
                  : 0;

              return {
                totalContractValueLkr,
                totalVerifiedCashLkr,
                totalPendingClaimsLkr,
                averagePhysicalProgress,
                activeProjectsCount,
                completedProjectsCount,
                rows,
              };
            }),
          );
        }),
        catchError((err: unknown) => {
          const status = (err as { status?: number } | null)?.status;
          if (status === 403 || status === 404) {
            return of<PortfolioReportSnapshot>({
              totalContractValueLkr: 0,
              totalVerifiedCashLkr: 0,
              totalPendingClaimsLkr: 0,
              averagePhysicalProgress: 0,
              activeProjectsCount: 0,
              completedProjectsCount: 0,
              rows: [],
            });
          }
          return throwError(() => err);
        }),
      );
  }

  override getAuditLogs(): Observable<readonly AuditLogEvent[]> {
    return this.api
      .get<BackendListEnvelope<BackendContractorProjectSummary>>('/contractor/projects', {
        params: { page: 1, pageSize: 50 },
      })
      .pipe(
        switchMap((envelope) => {
          const items = envelope?.items ?? [];
          if (items.length === 0) {
            return of([] as readonly AuditLogEvent[]);
          }

          return forkJoin(
            items.map((p) =>
              this.api
                .get<readonly BackendProjectStatusHistoryItem[]>(
                  `/projects/${p.id}/status-history`,
                )
                .pipe(
                  map((hist) =>
                    (hist ?? []).map((h) => ({
                      id: h.id,
                      timestamp: h.occurredAt,
                      category: 'Commercial' as const,
                      action: `Project ${h.fromStatus ?? 'New'} → ${h.toStatus}`,
                      actorName: h.changedByRole,
                      actorRole:
                        h.changedByRole === 'ProjectOwner'
                          ? ('Owner' as const)
                          : h.changedByRole === 'PlatformAdmin'
                            ? ('PlatformAdmin' as const)
                            : mapPortalRole(h.changedByRole),
                      projectId: h.projectId,
                      projectTitle: p.title,
                      resourceVersion: p.projectCode,
                      outcome: 'Success' as const,
                      detail: h.note ?? `Transitioned to ${h.toStatus}`,
                    })),
                  ),
                  catchError(() => of([] as readonly AuditLogEvent[])),
                ),
            ),
          ).pipe(
            map((lists) =>
              lists
                .flat()
                .sort((a, b) => b.timestamp.localeCompare(a.timestamp)),
            ),
          );
        }),
        catchError((err: unknown) => {
          const status = (err as { status?: number } | null)?.status;
          if (status === 403 || status === 404) {
            return of([] as readonly AuditLogEvent[]);
          }
          return throwError(() => err);
        }),
      );
  }

  override getNotifications(): Observable<readonly NotificationItem[]> {
    return this.api
      .get<BackendNotificationListResponse>('/notifications', {
        params: { page: 1, pageSize: 50 },
      })
      .pipe(
        map((res) => {
          this.session.setUnreadNotificationCount(res?.unreadCount ?? 0);
          return (res?.items ?? []).map(mapNotificationItem);
        }),
        catchError((err: unknown) => {
          const status = (err as { status?: number } | null)?.status;
          if (status === 403 || status === 404) {
            this.session.setUnreadNotificationCount(0);
            return of([] as readonly NotificationItem[]);
          }
          return throwError(() => err);
        }),
      );
  }

  override markNotificationRead(id: string): Observable<CommandReceipt> {
    return this.api
      .post<BackendCommandReceipt>(`/notifications/${id}/read`, {})
      .pipe(
        map((res) => {
          this.session.setUnreadNotificationCount(
            Math.max(0, this.session.unreadNotificationCount() - 1),
          );
          return mapCommandReceipt(res);
        }),
      );
  }

  override markAllNotificationsRead(): Observable<CommandReceipt> {
    return this.api
      .post<BackendCommandReceipt>('/notifications/read-all', {})
      .pipe(
        map((res) => {
          this.session.setUnreadNotificationCount(0);
          return mapCommandReceipt(res);
        }),
      );
  }

  override getSettingsSnapshot(): Observable<AccountSettingsSnapshot> {
    const isPm = this.session.isPm();
    return forkJoin({
      me: this.api
        .get<BackendCurrentUserResponse>('/auth/me')
        .pipe(catchError(() => of(null))),
      company: isPm
        ? this.api
            .get<BackendContractorCompanyProfileResponse>('/contractor/company')
            .pipe(catchError(() => of(null)))
        : of(null),
      aiConfig: isPm
        ? this.api
            .get<readonly BackendContractorAiFeatureConfig[]>(
              '/contractor/company/ai-feature-config',
            )
            .pipe(catchError(() => of([] as readonly BackendContractorAiFeatureConfig[])))
        : of([] as readonly BackendContractorAiFeatureConfig[]),
    }).pipe(
      map(({ me, company, aiConfig }) => {
        const cachedUser = this.session.currentUser();
        const cachedOrg = this.session.currentOrg();
        const profile = me ? mapCurrentUserToProfile(me) : cachedUser;
        if (profile) {
          this.session.setUser(profile);
        }
        if (company) {
          this.session.setOrganisation(mapCompanyProfileToOrg(company));
        }

        const aiFeatures: AiFeatureSwitchItem[] = (aiConfig ?? []).map(mapAiFeatureConfig);
        return {
          fullName: me?.fullName ?? cachedUser?.fullName ?? '',
          email: me?.email ?? cachedUser?.email ?? '',
          phone: me?.phone ?? cachedUser?.phone ?? '',
          titleLabel: profile?.titleLabel ?? 'Project Manager',
          role: profile?.accountCategory ?? 'ContractorPM',
          preferredLocale: mapLocale(me?.preferredLocale ?? cachedUser?.preferredLocale),
          mfaEnabled: me?.mfaEnabled ?? cachedUser?.mfaEnabled ?? false,
          activeSessionCount: cachedUser?.activeSessionCount ?? 1,
          companyLegalName:
            company?.legalName ?? me?.company?.legalName ?? cachedOrg?.legalName ?? '',
          companyTradingName:
            company?.tradingName ?? me?.company?.tradingName ?? cachedOrg?.tradingName ?? '',
          cidaGrade: company?.cidaGrade ?? me?.company?.cidaGrade ?? cachedOrg?.cidaGrade ?? '',
          verificationState: mapVerificationState(
            company?.verificationState ??
              me?.company?.verificationState ??
              cachedOrg?.verificationState,
          ),
          primaryDistrict:
            company?.serviceDistricts?.[0] ??
            company?.locationSummary ??
            cachedOrg?.serviceDistricts?.[0] ??
            cachedOrg?.locationSummary ??
            '',
          aiFeatures,
        };
      }),
    );
  }

  override updateAccountProfile(
    payload: UpdateAccountProfilePayload,
  ): Observable<AccountSettingsSnapshot> {
    return this.api
      .patch<BackendCurrentUserResponse>('/auth/me', {
        fullName: payload.fullName.trim(),
        phone: payload.phone.trim() || null,
        preferredLocale: payload.preferredLocale,
      })
      .pipe(
        switchMap(() => {
          this.session.setLocale(payload.preferredLocale);
          return this.getSettingsSnapshot();
        }),
      );
  }

  override updateCompanySettings(
    payload: UpdateCompanySettingsPayload,
  ): Observable<AccountSettingsSnapshot> {
    const existingDistricts = this.session.currentOrg()?.serviceDistricts ?? [];
    const districts = Array.from(
      new Set([payload.primaryDistrict, ...existingDistricts].filter(Boolean)),
    );

    return this.api
      .patch<BackendContractorCompanyProfileResponse>('/contractor/company', {
        tradingName: payload.tradingName.trim(),
        locationSummary: payload.primaryDistrict.trim(),
        serviceDistricts: districts,
      })
      .pipe(switchMap(() => this.getSettingsSnapshot()));
  }

  override toggleAiFeature(
    _featureKey: string,
    _enabled: boolean,
  ): Observable<AccountSettingsSnapshot> {
    return throwError(
      () =>
        new ApiError(
          'AI feature toggles are governed by Platform Administration and cannot be modified here.',
          403,
          {
            title: 'Admin Governed Setting',
            status: 403,
          },
        ),
    );
  }

  override changePassword(payload: ChangePasswordPayload): Observable<CommandReceipt> {
    return this.api
      .post<BackendCommandReceipt>('/auth/change-password', {
        currentPassword: payload.currentPassword,
        newPassword: payload.newPassword,
      })
      .pipe(map(mapCommandReceipt));
  }
}
