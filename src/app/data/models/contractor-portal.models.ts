import type {
  Agreement,
  BusinessVerificationState,
  ContractorPortalRole,
  Project,
  Quotation,
  QuotationLineItem,
  StaffAssignment,
  StaffInvitation,
  TenderInvitation,
} from './index';

/* ==========================================================================
   CON-SCR-009 — Contractor Command Dashboard DTOs
   ========================================================================== */

export type ActionQueuePriority = 'high' | 'medium' | 'low';

export interface DashboardActionItem {
  readonly id: string;
  readonly category: 'Tender' | 'Agreement' | 'Finance' | 'SiteOps' | 'Verification';
  readonly title: string;
  readonly subtitle: string;
  readonly priority: ActionQueuePriority;
  readonly dueLabel: string;
  readonly targetRoute: string;
  readonly queryParams?: Readonly<Record<string, string>>;
}

export interface DashboardKpiSummary {
  readonly activeProjectsCount: number;
  readonly totalPortfolioValueLkr: number;
  readonly openInvitationsCount: number;
  readonly submittedQuotesCount: number;
  readonly pendingAgreementsCount: number;
  readonly activeStaffCount: number;
  readonly openSiteIssuesCount: number;
  readonly verifiedCashReceivedLkr: number;
}

export interface ContractorDashboardSnapshot {
  readonly verificationState: BusinessVerificationState;
  readonly kpis: DashboardKpiSummary;
  readonly activeProjects: readonly Project[];
  readonly actionQueue: readonly DashboardActionItem[];
  readonly lastSyncedUtc: string;
}

/* ==========================================================================
   CON-SCR-012 — Tenders, Quotations & Dual Agreements DTOs
   ========================================================================== */

export interface TenderWorkspaceBundle {
  readonly invitation: TenderInvitation;
  readonly quotations: readonly Quotation[];
  readonly agreement: Agreement | null;
}

export interface TenderDeclinePayload {
  readonly reasonCode:
    | 'CapacityFull'
    | 'OutOfDistrict'
    | 'ScopeMismatch'
    | 'TimelineUnfeasible'
    | 'Other';
  readonly explanation: string;
}

export interface QuotationUpsertPayload {
  readonly invitationId: string;
  readonly projectId: string;
  readonly durationDays: number;
  readonly validityDays: number;
  readonly lineItems: readonly QuotationLineItem[];
  readonly inclusions: readonly string[];
  readonly exclusions: readonly string[];
  readonly submitImmediately: boolean;
}

export interface ClarificationPostPayload {
  readonly quotationId: string;
  readonly message: string;
  readonly attachmentName?: string;
}

export interface AgreementReturnPayload {
  readonly agreementId: string;
  readonly reason: string;
}

/* ==========================================================================
   CON-SCR-011 — Projects Portfolio DTOs
   ========================================================================== */

export interface CreatePrivateProjectPayload {
  readonly title: string;
  readonly category: string;
  readonly district: string;
  readonly privateSiteAddress: string;
  readonly sizeDescription: string;
  readonly scopeSummary: string;
  readonly originalContractLkr: number | null;
  readonly requestedStartDate: string;
  readonly targetCompletionDate: string;
}

export interface SendOwnerInvitePayload {
  readonly projectId: string;
  readonly invitedOwnerName: string;
  readonly invitedOwnerEmail: string;
  readonly sharedScopeNote: string;
}

/* ==========================================================================
   CON-SCR-014 — Client Directory DTOs
   ========================================================================== */

export interface ClientLinkedProject {
  readonly projectId: string;
  readonly title: string;
  readonly category: string;
  readonly district: string;
  readonly status: Project['status'];
  readonly contractValueLkr: number;
  readonly verifiedCashReceivedLkr: number;
  readonly pendingClaimLkr: number;
  readonly reportedProgressPercent: number;
  readonly acceptedProgressPercent: number;
  readonly agreementVersion: number;
  readonly lastUpdatedAt: string;
}

export interface ClientDirectoryEntry {
  readonly id: string;
  readonly fullName: string;
  readonly email: string;
  readonly phone: string;
  readonly districts: readonly string[];
  readonly mobileAppSynced: boolean;
  readonly syncStatusLabel: 'Mobile App Verified' | 'Invitation Pending';
  readonly totalContractPortfolioLkr: number;
  readonly verifiedCashReceivedLkr: number;
  readonly pendingClaimValueLkr: number;
  readonly activeProjectsCount: number;
  readonly completedProjectsCount: number;
  readonly projects: readonly ClientLinkedProject[];
}

export interface ClientDirectorySnapshot {
  readonly verifiedClientsCount: number;
  readonly activeClientSitesCount: number;
  readonly completedHandedOverCount: number;
  readonly clients: readonly ClientDirectoryEntry[];
}

/* ==========================================================================
   CON-SCR-013 — Staff Management DTOs
   ========================================================================== */

export type AssignableStaffRole = Extract<
  ContractorPortalRole,
  'ContractorPM' | 'SiteEngineer' | 'SiteSupervisor'
>;

export interface ManagedStaffInvite extends Omit<StaffInvitation, 'role'> {
  readonly role: AssignableStaffRole;
}

export interface ManagedStaffMember extends Omit<StaffAssignment, 'role'> {
  readonly role: AssignableStaffRole;
  readonly tokenVersion: number;
}

export interface StaffDirectorySnapshot {
  readonly invitations: readonly ManagedStaffInvite[];
  readonly assignments: readonly ManagedStaffMember[];
  readonly availableProjects: readonly Pick<Project, 'id' | 'title' | 'district' | 'status'>[];
}

export interface InviteStaffPayload {
  readonly inviteeName: string;
  readonly inviteeEmail: string;
  readonly inviteePhone: string;
  readonly role: AssignableStaffRole;
  readonly assignedProjectIds: readonly string[];
  readonly packageScope: string;
  readonly canAttestReceipt: boolean;
  readonly canSubmitDailyReport: boolean;
}

export interface UpdateStaffRolePayload {
  readonly assignmentId: string;
  readonly role: AssignableStaffRole;
  readonly packageScope: string;
  readonly canAttestReceipt: boolean;
  readonly canSubmitDailyReport: boolean;
}

export interface RevokeStaffPayload {
  readonly assignmentId: string;
  readonly reason: string;
}
