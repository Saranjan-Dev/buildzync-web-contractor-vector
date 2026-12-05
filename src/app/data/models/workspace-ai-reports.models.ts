import type {
  Agreement,
  BusinessVerificationState,
  ChatMessage,
  ContractorCostPlanLine,
  ContractorPortalRole,
  DailySiteReport,
  DigitalHandover,
  DocumentCategory,
  ExternalPaymentRecord,
  LocaleCode,
  Milestone,
  MilestoneClaim,
  Project,
  ProjectDocument,
  ProjectTask,
  TaskStatus,
  VariationRequest,
} from './index';

/* ==========================================================================
   Project Workspace Commercial & Execution DTOs (CON-SCR-017..024)
   ========================================================================== */

export type WorkspaceTabKey =
  | 'overview'
  | 'milestones'
  | 'procurement'
  | 'costing'
  | 'decisions'
  | 'claims'
  | 'variations'
  | 'documents'
  | 'handover';

export interface ProjectWorkspaceBundle {
  readonly project: Project;
  readonly agreement: Agreement | null;
  readonly milestones: readonly Milestone[];
  readonly tasks: readonly ProjectTask[];
  readonly dailyReports: readonly DailySiteReport[];
  readonly claims: readonly MilestoneClaim[];
  readonly externalPayments: readonly ExternalPaymentRecord[];
  readonly variations: readonly VariationRequest[];
  readonly documents: readonly ProjectDocument[];
  readonly handover: DigitalHandover | null;
  readonly chatMessages: readonly ChatMessage[];
  readonly costPlanLines: readonly ContractorCostPlanLine[];
}

export interface CreateTaskPayload {
  readonly milestoneId: string;
  readonly title: string;
  readonly assignedStaffName: string;
  readonly priority: ProjectTask['priority'];
  readonly dueDate: string;
}

export interface ReviewDailyReportPayload {
  readonly decision: 'Publish' | 'Return';
  readonly pmReviewNote: string;
}

export interface CreateClaimPayload {
  readonly milestoneId: string;
  readonly claimCategory: NonNullable<MilestoneClaim['claimCategory']>;
  readonly plannedBaseCostLkr: number;
  readonly variationExtraCostLkr: number;
  readonly unforeseenExtraCostLkr: number;
  readonly extraCostReason: string | null;
  readonly supportingEvidenceTitle: string;
}

export interface VerifyExternalPaymentPayload {
  readonly amountAcknowledgedLkr: number;
  readonly receiptNumber: string;
  readonly isDiscrepancy: boolean;
  readonly disputeNotes?: string;
}

export interface ProposeVariationPayload {
  readonly title: string;
  readonly reason: string;
  readonly costImpactLkr: number;
  readonly daysImpact: number;
  readonly lineItems: readonly { description: string; costDeltaLkr: number }[];
}

export interface UploadDocumentRevisionPayload {
  readonly existingDocumentId?: string | null;
  readonly title: string;
  readonly category: DocumentCategory;
  readonly fileName: string;
  readonly revision: string;
  readonly requiresAcknowledgement: boolean;
}

export interface AddDocumentCommentPayload {
  readonly text: string;
}

export interface PostProjectChatPayload {
  readonly channel: 'OwnerContractor' | 'InternalTeam';
  readonly text: string;
  readonly attachmentName?: string;
}

export interface PublishHandoverPayload {
  readonly version: string;
  readonly notes?: string;
}

/* ==========================================================================
   Site Supervisor DTOs — Strictly Price-Redacted (CON-SCR-025..030)
   Zero LKR, margin, contract sum, claim, or supplier price fields allowed.
   ========================================================================== */

export type SupervisorTabKey =
  | 'tasks'
  | 'attendance'
  | 'reports'
  | 'materials'
  | 'receipts'
  | 'drawings'
  | 'chat';

export interface SupervisorSiteSummary {
  readonly projectId: string;
  readonly title: string;
  readonly district: string;
  readonly category: string;
  readonly siteAddress: string;
  readonly status: Project['status'];
  readonly reportedProgressPercent: number;
  readonly openTasksCount: number;
  readonly pendingReportsCount: number;
  readonly assignedRoleLabel: string;
}

export interface SupervisorDashboardSnapshot {
  readonly assignedSites: readonly SupervisorSiteSummary[];
  readonly tasksDueTodayCount: number;
  readonly attendanceLoggedToday: number;
  readonly pendingReportsCount: number;
  readonly openDeliveriesCount: number;
  readonly recentAlerts: readonly string[];
}

export interface SupervisorPurchaseOrderItem {
  readonly poId: string;
  readonly poNumber: string;
  readonly projectId: string;
  readonly projectTitle: string;
  readonly vendorName: string;
  readonly status: 'Issued' | 'PartiallyReceived' | 'Received' | 'Disputed';
  readonly itemsSummary: string;
  readonly orderedQty: number;
  readonly receivedQty: number;
  readonly unit: string;
  readonly expectedDate: string;
}

export interface SupervisorDrawingItem {
  readonly documentId: string;
  readonly projectId: string;
  readonly projectTitle: string;
  readonly title: string;
  readonly category: DocumentCategory;
  readonly latestRevision: string;
  readonly fileName: string;
  readonly publishedAt: string;
  readonly techReviewedBy: string | null;
}

export interface SupervisorWorkforceItem {
  readonly id: string;
  readonly fullName: string;
  readonly trade: string;
  readonly phone: string;
  readonly isActive: boolean;
}

export interface SupervisorTaskUpdatePayload {
  readonly status: Extract<TaskStatus, 'InProgress' | 'Blocked' | 'SubmittedForPMReview'>;
  readonly completionNotes: string;
  readonly evidencePhotoName?: string;
}

export interface SupervisorAttendanceEntryPayload {
  readonly workforceMemberId: string;
  readonly workerName: string;
  readonly trade: string;
  readonly status: 'Present' | 'HalfDay' | 'Absent';
  readonly hoursWorked: number;
  readonly auditReason?: string;
}

export interface SupervisorDailyReportPayload {
  readonly projectId: string;
  readonly reportDate: string;
  readonly weatherSummary: string;
  readonly workSummary: string;
  readonly blockers: string;
  readonly crewCount?: number;
  readonly materialUsageNotes?: string;
  readonly safetyNotes?: string;
  readonly photoFileName?: string;
}

export interface SupervisorGateReceiptPayload {
  readonly projectId: string;
  readonly poId: string;
  readonly deliveryNoteNo: string;
  readonly acceptedQty: number;
  readonly rejectedQty: number;
  readonly damagedQty: number;
  readonly photoFileName: string;
  readonly notes: string;
}

export interface SupervisorChatPayload {
  readonly projectId: string;
  readonly text: string;
  readonly attachmentName?: string;
}

/* ==========================================================================
   Company AI Vault DTOs (CON-SCR-031)
   ========================================================================== */

export type AiVaultCategory = 'Past Winning BOQ' | 'Rate Card' | 'Safety SOP' | 'Technical Spec';

export interface AiVaultStatusSummary {
  readonly vaultId: string;
  readonly orgId: string;
  readonly status: 'Active' | 'Indexing' | 'QuotaReached';
  readonly tokenBudget: number;
  readonly consumedTokens: number;
  readonly indexedDocCount: number;
  readonly pendingDocCount: number;
  readonly embeddingModel: string;
  readonly vectorDimension: number;
}

export interface AiVaultCitation {
  readonly docId: string;
  readonly docTitle: string;
  readonly revision: string;
  readonly pageOrSection: string;
  readonly excerpt: string;
}

export interface AiVaultChatMessage {
  readonly id: string;
  readonly role: 'user' | 'assistant';
  readonly content: string;
  readonly timestamp: string;
  readonly citations?: readonly AiVaultCitation[];
  readonly jobId?: string;
  readonly feedback?: 'accepted' | 'rejected' | null;
}

export interface AiVaultUploadPayload {
  readonly title: string;
  readonly category: AiVaultCategory;
  readonly fileName: string;
  readonly contentText?: string;
  readonly fileUrl?: string;
}

export interface AiVaultQueryRequest {
  readonly prompt: string;
}

export interface AiVaultQueryResponse {
  readonly jobId: string;
  readonly answer: string;
  readonly citations: readonly AiVaultCitation[];
  readonly tokensUsed: number;
}

export interface AiFeatureSwitchItem {
  readonly key: string;
  readonly label: string;
  readonly description: string;
  readonly enabled: boolean;
  readonly pmOnly: boolean;
}

/* ==========================================================================
   Reports, Audit Log, Notifications & Settings DTOs (CON-SCR-015, CON-SCR-016)
   ========================================================================== */

export interface ProjectReportRow {
  readonly projectId: string;
  readonly title: string;
  readonly district: string;
  readonly status: Project['status'];
  readonly contractValueLkr: number;
  readonly verifiedCashLkr: number;
  readonly pendingClaimsLkr: number;
  readonly reportedProgressPercent: number;
  readonly acceptedProgressPercent: number;
}

export interface PortfolioReportSnapshot {
  readonly totalContractValueLkr: number;
  readonly totalVerifiedCashLkr: number;
  readonly totalPendingClaimsLkr: number;
  readonly averagePhysicalProgress: number;
  readonly activeProjectsCount: number;
  readonly completedProjectsCount: number;
  readonly rows: readonly ProjectReportRow[];
}

export type AuditLogCategory =
  | 'Commercial'
  | 'Execution'
  | 'Staff'
  | 'Verification'
  | 'AI'
  | 'Security';

export interface AuditLogEvent {
  readonly id: string;
  readonly timestamp: string;
  readonly category: AuditLogCategory;
  readonly action: string;
  readonly actorName: string;
  readonly actorRole: ContractorPortalRole | 'Owner' | 'PlatformAdmin';
  readonly projectId?: string;
  readonly projectTitle?: string;
  readonly resourceVersion: string;
  readonly outcome: 'Success' | 'Rejected' | 'Flagged';
  readonly detail: string;
}

export interface NotificationItem {
  readonly id: string;
  readonly category: 'Commercial' | 'Execution' | 'Verification' | 'System';
  readonly title: string;
  readonly message: string;
  readonly timestamp: string;
  readonly isRead: boolean;
  readonly targetRoute: string;
  readonly queryParams?: Readonly<Record<string, string>>;
  readonly roleScope: 'All' | 'ContractorPM' | 'FieldStaff';
}

export interface AccountSettingsSnapshot {
  readonly fullName: string;
  readonly email: string;
  readonly phone: string;
  readonly titleLabel: string;
  readonly role: ContractorPortalRole;
  readonly preferredLocale: LocaleCode;
  readonly mfaEnabled: boolean;
  readonly activeSessionCount: number;
  readonly companyLegalName: string;
  readonly companyTradingName: string;
  readonly cidaGrade: string;
  readonly verificationState: BusinessVerificationState;
  readonly primaryDistrict: string;
  readonly aiFeatures: readonly AiFeatureSwitchItem[];
}

export interface UpdateAccountProfilePayload {
  readonly fullName: string;
  readonly phone: string;
  readonly titleLabel: string;
  readonly preferredLocale: LocaleCode;
}

export interface UpdateCompanySettingsPayload {
  readonly tradingName: string;
  readonly primaryDistrict: string;
}

export interface ChangePasswordPayload {
  readonly currentPassword: string;
  readonly newPassword: string;
}
