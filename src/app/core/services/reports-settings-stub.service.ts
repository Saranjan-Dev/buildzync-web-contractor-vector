import { Injectable, inject } from '@angular/core';
import { Observable, delay, of, throwError } from 'rxjs';
import type {
  AccountSettingsSnapshot,
  AiFeatureSwitchItem,
  AuditLogEvent,
  ChangePasswordPayload,
  CommandReceipt,
  NotificationItem,
  PortfolioReportSnapshot,
  UpdateAccountProfilePayload,
  UpdateCompanySettingsPayload,
} from '../../data/models';
import { ApiError } from '../http/api-error';
import { AuthSessionService } from './auth-session.service';
import { ReportsSettingsService } from './reports-settings.service';

const STUB_DELAY_MS = 180;

/**
 * Temporary swappable stub implementation of `ReportsSettingsService`.
 * Provides Portfolio Reports, Immutable Audit Log, Notifications, and Account/Company Settings.
 */
@Injectable()
export class ReportsSettingsStubService extends ReportsSettingsService {
  private readonly session = inject(AuthSessionService);

  private aiFeatures: AiFeatureSwitchItem[] = [
    {
      key: 'company_vault_rag',
      label: 'Company AI Pricing & Knowledge Vault (RAG)',
      description: 'Org-scoped semantic search across past winning BOQs, rate cards, and SOPs.',
      enabled: true,
      pmOnly: true,
    },
    {
      key: 'boq_quote_drafter',
      label: 'Smart BOQ Quotation Drafter',
      description: 'Pre-fill editable tender line items using historical firm pricing DNA.',
      enabled: true,
      pmOnly: true,
    },
    {
      key: 'voice_to_log_trilingual',
      label: 'Trilingual Site Voice-to-Log Bridge (EN / தமிழ் / සිංහල)',
      description: 'Allow Supervisors to structure spoken field updates into daily site reports.',
      enabled: true,
      pmOnly: false,
    },
    {
      key: 'visual_milestone_precheck',
      label: 'AI Visual Milestone Photo Pre-Check',
      description: 'Advisory readiness score on task evidence photos prior to Owner publication.',
      enabled: true,
      pmOnly: false,
    },
  ];

  private notifications: NotificationItem[] = [
    {
      id: 'ntf_01',
      category: 'Commercial',
      title: 'Owner Uploaded Bank Transfer Remittance Slip',
      message: 'Dr. Nalin Wickramasinghe uploaded slip #HNB-884120 (LKR 16,225,000) for Superstructure Claim.',
      timestamp: '2026-12-04T16:20:00Z',
      isRead: false,
      targetRoute: '/contractor/projects/prj_kandy_villa_01',
      queryParams: { tab: 'claims' },
      roleScope: 'ContractorPM',
    },
    {
      id: 'ntf_02',
      category: 'Execution',
      title: 'Daily Site Report Submitted for PM Review',
      message: 'Ruwan Jayawardena submitted the 2026-12-04 daily site report for Richmond Hill Courtyard Residence.',
      timestamp: '2026-12-04T17:16:00Z',
      isRead: false,
      targetRoute: '/contractor/projects/prj_kandy_villa_01',
      queryParams: { tab: 'overview' },
      roleScope: 'ContractorPM',
    },
    {
      id: 'ntf_03',
      category: 'Execution',
      title: 'Handover Package v1.0 Returned by Owner',
      message: 'Pelawatte Duplex Townhouses handover requires CEB earthing resistance sheet.',
      timestamp: '2026-12-02T11:05:00Z',
      isRead: true,
      targetRoute: '/contractor/projects/prj_battaramulla_05',
      queryParams: { tab: 'handover' },
      roleScope: 'ContractorPM',
    },
    {
      id: 'ntf_04',
      category: 'Execution',
      title: 'Scheduled Gate Delivery: PO-2026-0412',
      message: 'SikaTop Seal-107 Waterproofing Kits expected at Richmond Hill site gate today.',
      timestamp: '2026-12-05T07:30:00Z',
      isRead: false,
      targetRoute: '/supervisor/receipts',
      roleScope: 'FieldStaff',
    },
    {
      id: 'ntf_05',
      category: 'Verification',
      title: 'CIDA Grade C4 Verification Active',
      message: 'Your organisation verification standing is Verified with full tender & execution access.',
      timestamp: '2026-11-28T09:00:00Z',
      isRead: true,
      targetRoute: '/contractor/verification',
      roleScope: 'ContractorPM',
    },
  ];

  private readonly auditLogs: readonly AuditLogEvent[] = [
    {
      id: 'aud_01',
      timestamp: '2026-12-04T17:15:00Z',
      category: 'Execution',
      action: 'DAILY_REPORT_SUBMITTED',
      actorName: 'Ruwan Jayawardena',
      actorRole: 'SiteSupervisor',
      projectId: 'prj_kandy_villa_01',
      projectTitle: 'Richmond Hill Courtyard Residence',
      resourceVersion: 'report-2026-12-04',
      outcome: 'Success',
      detail: 'Submitted daily log with 2 site evidence photos for PM review.',
    },
    {
      id: 'aud_02',
      timestamp: '2026-12-03T18:10:00Z',
      category: 'Execution',
      action: 'DAILY_REPORT_PUBLISHED',
      actorName: 'Kasun Perera',
      actorRole: 'ContractorPM',
      projectId: 'prj_kandy_villa_01',
      projectTitle: 'Richmond Hill Courtyard Residence',
      resourceVersion: 'report-2026-12-03',
      outcome: 'Success',
      detail: 'PM verified pressure gauge evidence and published report to Owner Mobile App.',
    },
    {
      id: 'aud_03',
      timestamp: '2026-12-03T10:25:00Z',
      category: 'Execution',
      action: 'GATE_RECEIPT_ATTESTED',
      actorName: 'Ruwan Jayawardena',
      actorRole: 'SiteSupervisor',
      projectId: 'prj_colombo_hub_02',
      projectTitle: 'Nawala Boutique Office Annex',
      resourceVersion: 'GRN-KS-9924',
      outcome: 'Success',
      detail: 'Attested 120 rebar bars accepted, 2 damaged on delivery note DN-KS-9924.',
    },
    {
      id: 'aud_04',
      timestamp: '2026-12-01T15:00:00Z',
      category: 'Commercial',
      action: 'VARIATION_SUBMITTED_TO_OWNER',
      actorName: 'Kasun Perera',
      actorRole: 'ContractorPM',
      projectId: 'prj_kandy_villa_01',
      projectTitle: 'Richmond Hill Courtyard Residence',
      resourceVersion: 'VO-02',
      outcome: 'Success',
      detail: 'Submitted VO-02 Smart Hybrid Solar Inverter Upgrade (+LKR 465,000, +4 days).',
    },
    {
      id: 'aud_05',
      timestamp: '2026-11-29T11:05:00Z',
      category: 'AI',
      action: 'VAULT_DOC_INDEXED',
      actorName: 'Kasun Perera',
      actorRole: 'ContractorPM',
      resourceVersion: 'vdoc_03',
      outcome: 'Success',
      detail: 'Indexed CIDA Grade C4 Safety SOP into org-isolated pgvector namespace.',
    },
    {
      id: 'aud_06',
      timestamp: '2026-11-20T09:40:00Z',
      category: 'Staff',
      action: 'SUPERVISOR_SCOPE_ASSIGNED',
      actorName: 'Kasun Perera',
      actorRole: 'ContractorPM',
      projectId: 'prj_colombo_hub_02',
      projectTitle: 'Nawala Boutique Office Annex',
      resourceVersion: 'assign_v2',
      outcome: 'Success',
      detail: 'Assigned SiteSupervisor Ruwan Jayawardena with GRN & Daily Report permissions.',
    },
  ];

  override getPortfolioReport(): Observable<PortfolioReportSnapshot> {
    const rows = [
      {
        projectId: 'prj_kandy_villa_01',
        title: 'Richmond Hill Courtyard Residence',
        district: 'Kandy',
        status: 'Active' as const,
        contractValueLkr: 43850000,
        verifiedCashLkr: 10625000,
        pendingClaimsLkr: 16225000,
        reportedProgressPercent: 68,
        acceptedProgressPercent: 61,
      },
      {
        projectId: 'prj_colombo_hub_02',
        title: 'Nawala Boutique Office Annex',
        district: 'Colombo',
        status: 'Active' as const,
        contractValueLkr: 76400000,
        verifiedCashLkr: 22920000,
        pendingClaimsLkr: 0,
        reportedProgressPercent: 44,
        acceptedProgressPercent: 40,
      },
      {
        projectId: 'prj_battaramulla_05',
        title: 'Pelawatte Duplex Townhouses',
        district: 'Colombo',
        status: 'HandoverPending' as const,
        contractValueLkr: 55100000,
        verifiedCashLkr: 49590000,
        pendingClaimsLkr: 5510000,
        reportedProgressPercent: 98,
        acceptedProgressPercent: 95,
      },
      {
        projectId: 'prj_negombo_res_04',
        title: 'Kochchikade Family Residence',
        district: 'Gampaha',
        status: 'Completed' as const,
        contractValueLkr: 30450000,
        verifiedCashLkr: 30450000,
        pendingClaimsLkr: 0,
        reportedProgressPercent: 100,
        acceptedProgressPercent: 100,
      },
    ];

    return of<PortfolioReportSnapshot>({
      totalContractValueLkr: rows.reduce((sum, r) => sum + r.contractValueLkr, 0),
      totalVerifiedCashLkr: rows.reduce((sum, r) => sum + r.verifiedCashLkr, 0),
      totalPendingClaimsLkr: rows.reduce((sum, r) => sum + r.pendingClaimsLkr, 0),
      averagePhysicalProgress: Math.round(
        rows.reduce((sum, r) => sum + r.reportedProgressPercent, 0) / rows.length,
      ),
      activeProjectsCount: rows.filter((r) => r.status === 'Active').length,
      completedProjectsCount: rows.filter((r) => r.status === 'Completed').length,
      rows,
    }).pipe(delay(STUB_DELAY_MS));
  }

  override getAuditLogs(): Observable<readonly AuditLogEvent[]> {
    return of(this.auditLogs).pipe(delay(STUB_DELAY_MS));
  }

  override getNotifications(): Observable<readonly NotificationItem[]> {
    const isPm = this.session.isPm();
    const scoped = this.notifications.filter((n) =>
      isPm ? n.roleScope !== 'FieldStaff' : n.roleScope !== 'ContractorPM',
    );
    this.session.setUnreadNotificationCount(scoped.filter((n) => !n.isRead).length);
    return of(scoped).pipe(delay(STUB_DELAY_MS));
  }

  override markNotificationRead(id: string): Observable<CommandReceipt> {
    this.notifications = this.notifications.map((n) =>
      n.id === id ? { ...n, isRead: true } : n,
    );
    this.syncUnreadCount();
    return of<CommandReceipt>({
      status: 'Updated',
      message: 'Notification marked as read.',
      timestampUtc: new Date().toISOString(),
    }).pipe(delay(100));
  }

  override markAllNotificationsRead(): Observable<CommandReceipt> {
    const isPm = this.session.isPm();
    this.notifications = this.notifications.map((n) => {
      const visible = isPm ? n.roleScope !== 'FieldStaff' : n.roleScope !== 'ContractorPM';
      return visible ? { ...n, isRead: true } : n;
    });
    this.syncUnreadCount();
    return of<CommandReceipt>({
      status: 'Updated',
      message: 'All notifications marked as read.',
      timestampUtc: new Date().toISOString(),
    }).pipe(delay(120));
  }

  override getSettingsSnapshot(): Observable<AccountSettingsSnapshot> {
    return of(this.buildSettingsSnapshot()).pipe(delay(STUB_DELAY_MS));
  }

  override updateAccountProfile(
    payload: UpdateAccountProfilePayload,
  ): Observable<AccountSettingsSnapshot> {
    const user = this.session.currentUser();
    if (user) {
      this.session.setUser({
        ...user,
        fullName: payload.fullName.trim() || user.fullName,
        phone: payload.phone.trim(),
        titleLabel: payload.titleLabel.trim() || user.titleLabel,
        preferredLocale: payload.preferredLocale,
      });
    } else {
      this.session.setLocale(payload.preferredLocale);
    }

    return of(this.buildSettingsSnapshot()).pipe(delay(STUB_DELAY_MS));
  }

  override updateCompanySettings(
    payload: UpdateCompanySettingsPayload,
  ): Observable<AccountSettingsSnapshot> {
    const org = this.session.currentOrg();
    if (org) {
      this.session.setOrganisation({
        ...org,
        tradingName: payload.tradingName.trim() || org.tradingName,
        locationSummary: payload.primaryDistrict.trim()
          ? `${payload.primaryDistrict.trim()}, Sri Lanka`
          : org.locationSummary,
      });
    }

    return of(this.buildSettingsSnapshot()).pipe(delay(STUB_DELAY_MS));
  }

  override toggleAiFeature(
    featureKey: string,
    enabled: boolean,
  ): Observable<AccountSettingsSnapshot> {
    this.aiFeatures = this.aiFeatures.map((item) =>
      item.key === featureKey ? { ...item, enabled } : item,
    );
    return of(this.buildSettingsSnapshot()).pipe(delay(140));
  }

  override changePassword(payload: ChangePasswordPayload): Observable<CommandReceipt> {
    if (!payload.currentPassword || payload.newPassword.length < 8) {
      return throwError(
        () =>
          new ApiError('Current password and a new password (8+ chars) are required.', 400, {
            title: 'Invalid Password Update',
            status: 400,
            detail: 'Current password and a new password (8+ chars) are required.',
          }),
      );
    }

    return of<CommandReceipt>({
      status: 'Updated',
      message: 'Account password updated successfully.',
      timestampUtc: new Date().toISOString(),
    }).pipe(delay(STUB_DELAY_MS));
  }

  private syncUnreadCount(): void {
    const isPm = this.session.isPm();
    const count = this.notifications.filter((n) => {
      const visible = isPm ? n.roleScope !== 'FieldStaff' : n.roleScope !== 'ContractorPM';
      return visible && !n.isRead;
    }).length;
    this.session.setUnreadNotificationCount(count);
  }

  private buildSettingsSnapshot(): AccountSettingsSnapshot {
    const user = this.session.currentUser();
    const org = this.session.currentOrg();
    const isPm = this.session.isPm();

    return {
      fullName: user?.fullName ?? 'Kasun Perera',
      email: user?.email ?? 'pm@buildzync.lk',
      phone: user?.phone ?? '+94 77 500 2140',
      titleLabel: user?.titleLabel ?? (isPm ? 'Project Manager' : 'Site Supervisor'),
      role: user?.accountCategory ?? 'ContractorPM',
      preferredLocale: this.session.preferredLocale(),
      mfaEnabled: user?.mfaEnabled ?? false,
      activeSessionCount: user?.activeSessionCount ?? 1,
      companyLegalName: org?.legalName ?? 'BuildZync Contracting (Pvt) Ltd',
      companyTradingName: org?.tradingName ?? 'BuildZync Contracting Firm',
      cidaGrade: org?.cidaGrade ?? 'C4',
      verificationState: org?.verificationState ?? 'Verified',
      primaryDistrict: org?.serviceDistricts[0] ?? 'Colombo',
      aiFeatures: isPm
        ? this.aiFeatures
        : this.aiFeatures.filter((item) => !item.pmOnly),
    };
  }
}
