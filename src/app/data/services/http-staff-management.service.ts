import { Injectable, inject } from '@angular/core';
import { Observable, catchError, forkJoin, map, of, switchMap, throwError } from 'rxjs';
import { ApiError } from '../../core/http/api-error';
import { ApiService } from '../../core/http/api.service';
import type {
  BackendCommandReceipt,
  BackendContractorProjectSummary,
  BackendListEnvelope,
  BackendProjectStaffAssignment,
  BackendStaffInvitation,
  BackendStaffInvitationReceipt,
  BackendStaffMemberItem,
} from '../../core/http/backend-dtos';
import {
  mapCommandReceipt,
  mapProjectStaffAssignment,
  mapProjectStatus,
  mapStaffInvitation,
} from '../../core/http/backend-mappers';
import { AuthSessionService } from '../../core/services/auth-session.service';
import {
  StaffManagementService,
  type AssignProjectStaffPayload,
} from '../../core/services/staff-management.service';
import type {
  AssignableStaffRole,
  CommandReceipt,
  InviteStaffPayload,
  ManagedStaffInvite,
  ManagedStaffMember,
  RevokeStaffPayload,
  StaffDirectorySnapshot,
  UpdateStaffRolePayload,
} from '../models';

@Injectable()
export class HttpStaffManagementService extends StaffManagementService {
  private readonly api = inject(ApiService);
  private readonly session = inject(AuthSessionService);

  private readonly assignmentCache = new Map<string, ManagedStaffMember>();

  override getStaffDirectory(): Observable<StaffDirectorySnapshot> {
    const org = this.session.currentOrg();
    const orgId = org?.id ?? '';
    const orgName = org?.tradingName ?? org?.legalName ?? 'Contracting Firm';

    return forkJoin({
      staff: this.api
        .get<readonly BackendStaffMemberItem[]>('/contractor/company/staff')
        .pipe(catchError(() => of([] as readonly BackendStaffMemberItem[]))),
      invitations: this.api
        .get<BackendListEnvelope<BackendStaffInvitation>>(
          '/contractor/company/staff/invitations',
          { params: { page: 1, pageSize: 100 } },
        )
        .pipe(
          map((env) => env.items ?? []),
          catchError(() => of([] as readonly BackendStaffInvitation[])),
        ),
      projects: this.api
        .get<BackendListEnvelope<BackendContractorProjectSummary>>('/contractor/projects', {
          params: { page: 1, pageSize: 100 },
        })
        .pipe(
          map((env) => env.items ?? []),
          catchError(() => of([] as readonly BackendContractorProjectSummary[])),
        ),
    }).pipe(
      switchMap(({ staff, invitations, projects }) => {
        const assignmentRequests =
          projects.length > 0
            ? forkJoin(
                projects.map((p) =>
                  this.api
                    .get<readonly BackendProjectStaffAssignment[]>(
                      `/contractor/projects/${p.id}/staff-assignments`,
                    )
                    .pipe(catchError(() => of([] as readonly BackendProjectStaffAssignment[]))),
                ),
              )
            : of([] as readonly (readonly BackendProjectStaffAssignment[])[]);

        return assignmentRequests.pipe(
          map((projectAssignmentLists) => {
            this.assignmentCache.clear();
            const tokenVersionByUser = new Map<string, number>();
            for (const member of staff) {
              tokenVersionByUser.set(member.userId, member.tokenVersion);
            }

            const assignments: ManagedStaffMember[] = [];
            const assignedUserIds = new Set<string>();

            for (const list of projectAssignmentLists) {
              for (const raw of list) {
                const base = mapProjectStaffAssignment(raw);
                const role: AssignableStaffRole =
                  raw.role === 'ContractorPM'
                    ? 'ContractorPM'
                    : raw.role === 'SiteEngineer'
                      ? 'SiteEngineer'
                      : 'SiteSupervisor';

                const member: ManagedStaffMember = {
                  ...base,
                  role,
                  tokenVersion: tokenVersionByUser.get(raw.userId) ?? 1,
                };
                assignments.push(member);
                assignedUserIds.add(raw.userId);
                this.assignmentCache.set(member.id, member);
              }
            }

            // Include company staff without project assignments so PM can manage/deactivate them.
            for (const member of staff) {
              if (assignedUserIds.has(member.userId)) {
                continue;
              }
              const role: AssignableStaffRole =
                member.role === 'ContractorPM'
                  ? 'ContractorPM'
                  : member.role === 'SiteEngineer'
                    ? 'SiteEngineer'
                    : 'SiteSupervisor';

              const placeholder: ManagedStaffMember = {
                id: `staff_${member.userId}`,
                orgId,
                userId: member.userId,
                userName: member.fullName,
                userEmail: member.email,
                role,
                projectId: '',
                projectTitle: role === 'ContractorPM' ? 'Organisation-Wide (PM)' : 'Unassigned',
                packageScope: 'Company Directory',
                canAttestReceipt: true,
                canSubmitDailyReport: true,
                status: member.accountState === 'Deactivated' ? 'Revoked' : 'Active',
                assignedAt: member.createdAt,
                tokenVersion: member.tokenVersion,
              };
              assignments.push(placeholder);
              this.assignmentCache.set(placeholder.id, placeholder);
            }

            const mappedInvites: ManagedStaffInvite[] = invitations.map((inv) => {
              const base = mapStaffInvitation(inv, orgName);
              const role: AssignableStaffRole =
                inv.role === 'ContractorPM'
                  ? 'ContractorPM'
                  : inv.role === 'SiteEngineer'
                    ? 'SiteEngineer'
                    : 'SiteSupervisor';
              return { ...base, role };
            });

            return {
              invitations: mappedInvites,
              assignments,
              availableProjects: projects.map((p) => ({
                id: p.id,
                title: p.title,
                district: p.district,
                status: mapProjectStatus(p.status),
              })),
            };
          }),
        );
      }),
      catchError((err: unknown) => {
        const status = (err as { status?: number } | null)?.status;
        if (status === 403 || status === 404) {
          return of<StaffDirectorySnapshot>({
            invitations: [],
            assignments: [],
            availableProjects: [],
          });
        }
        return throwError(() => err);
      }),
    );
  }

  override inviteStaff(payload: InviteStaffPayload): Observable<ManagedStaffInvite> {
    const orgName =
      this.session.currentOrg()?.tradingName ??
      this.session.currentOrg()?.legalName ??
      'Contracting Firm';

    return this.api
      .post<BackendStaffInvitationReceipt>('/contractor/company/staff/invitations', {
        fullName: payload.inviteeName.trim(),
        email: payload.inviteeEmail.trim(),
        phone: payload.inviteePhone.trim() || null,
        role: payload.role,
        expiresInDays: 7,
      })
      .pipe(
        map((res) => ({
          id: res.id,
          orgId: res.orgId,
          orgName,
          inviteeName: res.fullName,
          inviteeEmail: res.email,
          inviteePhone: payload.inviteePhone.trim(),
          role: payload.role,
          assignedProjectIds: payload.assignedProjectIds,
          packageScope: payload.packageScope,
          canAttestReceipt: payload.canAttestReceipt,
          status: 'PendingInvite',
          invitedByPmName: this.session.currentUser()?.fullName ?? 'Project Manager',
          invitedAt: res.createdAt,
          expiresAt: res.expiresAt,
        })),
      );
  }

  override resendInvitation(_inviteId: string): Observable<CommandReceipt> {
    return throwError(
      () =>
        new ApiError(
          'To re-dispatch an invitation token, revoke the pending invite and create a fresh invitation.',
          501,
          {
            title: 'Resend Not Supported',
            status: 501,
          },
        ),
    );
  }

  override cancelInvitation(inviteId: string): Observable<CommandReceipt> {
    return this.api
      .post<BackendCommandReceipt>(
        `/contractor/company/staff/invitations/${inviteId}/revoke`,
        { reason: 'Revoked by Contractor PM' },
      )
      .pipe(map(mapCommandReceipt));
  }

  override assignProjectStaff(
    projectId: string,
    payload: AssignProjectStaffPayload,
  ): Observable<ManagedStaffMember> {
    return this.api
      .post<BackendProjectStaffAssignment>(
        `/contractor/projects/${projectId}/staff-assignments`,
        {
          userId: payload.userId,
          role: payload.role,
          packageScope: payload.packageScope,
          canAttestReceipt: payload.canAttestReceipt ?? true,
          canSubmitDailyReport: payload.canSubmitDailyReport ?? true,
        },
      )
      .pipe(
        map((res) => {
          const base = mapProjectStaffAssignment(res);
          const role: AssignableStaffRole =
            res.role === 'ContractorPM'
              ? 'ContractorPM'
              : res.role === 'SiteEngineer'
                ? 'SiteEngineer'
                : 'SiteSupervisor';
          const member: ManagedStaffMember = {
            ...base,
            role,
            tokenVersion: 1,
          };
          this.assignmentCache.set(member.id, member);
          return member;
        }),
      );
  }

  override deactivateStaffMember(staffId: string): Observable<CommandReceipt> {
    return this.api
      .delete<BackendCommandReceipt>(`/contractor/company/staff/${staffId}`)
      .pipe(map(mapCommandReceipt));
  }

  override updateStaffRole(payload: UpdateStaffRolePayload): Observable<ManagedStaffMember> {
    const cached = this.assignmentCache.get(payload.assignmentId);
    if (!cached || !cached.projectId) {
      return throwError(
        () =>
          new ApiError(
            'Role updates require an active project-level staff assignment.',
            400,
            {
              title: 'Project Assignment Required',
              status: 400,
            },
          ),
      );
    }

    return this.api
      .post<BackendCommandReceipt>(
        `/contractor/projects/${cached.projectId}/staff-assignments/${cached.id}/revoke`,
        { reason: `Role updated to ${payload.role}` },
      )
      .pipe(
        switchMap(() =>
          this.assignProjectStaff(cached.projectId, {
            userId: cached.userId,
            role: payload.role,
            packageScope: payload.packageScope,
            canAttestReceipt: payload.canAttestReceipt,
            canSubmitDailyReport: payload.canSubmitDailyReport,
          }),
        ),
      );
  }

  override revokeStaffAccess(payload: RevokeStaffPayload): Observable<ManagedStaffMember> {
    const cached = this.assignmentCache.get(payload.assignmentId);
    if (!cached) {
      return throwError(
        () =>
          new ApiError('Staff assignment not found. Refresh the directory and retry.', 404, {
            title: 'Not Found',
            status: 404,
          }),
      );
    }

    if (!cached.projectId) {
      return this.deactivateStaffMember(cached.userId).pipe(
        map(() => ({
          ...cached,
          status: 'Revoked' as const,
          tokenVersion: cached.tokenVersion + 1,
          revokedAt: new Date().toISOString(),
          revokedReason: payload.reason,
        })),
      );
    }

    return this.api
      .post<BackendCommandReceipt>(
        `/contractor/projects/${cached.projectId}/staff-assignments/${cached.id}/revoke`,
        { reason: payload.reason },
      )
      .pipe(
        map(() => {
          const updated: ManagedStaffMember = {
            ...cached,
            status: 'Revoked',
            tokenVersion: cached.tokenVersion + 1,
            revokedAt: new Date().toISOString(),
            revokedReason: payload.reason,
          };
          this.assignmentCache.set(updated.id, updated);
          return updated;
        }),
      );
  }
}
