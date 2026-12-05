import type {
  Agreement,
  AgreementStatus,
  AiFeatureSwitchItem,
  AiVaultCitation,
  AiVaultDocument,
  AiVaultQueryResponse,
  AiVaultStatusSummary,
  AttendanceRecord,
  AttendanceStatus,
  BusinessVerificationState,
  ChatMessage,
  ChatSenderRole,
  ClaimStatus,
  CommandReceipt,
  ContractorPortalRole,
  DailyReportStatus,
  DailySiteReport,
  DigitalHandover,
  DocumentCategory,
  ExternalPaymentRecord,
  GoodsReceiptNote,
  HandoverStatus,
  InvitationStatus,
  LocaleCode,
  Milestone,
  MilestoneClaim,
  MilestoneStatus,
  NotificationItem,
  Organisation,
  Project,
  ProjectDocument,
  ProjectStatus,
  ProjectStatusHistoryItem,
  ProjectTask,
  Quotation,
  QuotationLineItem,
  QuotationStatus,
  StaffAssignment,
  StaffInvitation,
  StaffInviteStatus,
  TaskDefectEvent,
  TaskStatus,
  TenderAddendumNote,
  TenderInvitation,
  UserAccountState,
  UserProfile,
  VariationLineItem,
  VariationRequest,
  VariationStatus,
} from '../../data/models';
import type {
  BackendAgreementDetail,
  BackendAgreementSummary,
  BackendAiVaultDocumentDetail,
  BackendAiVaultDocumentSummary,
  BackendAiVaultQueryResponse,
  BackendAiVaultSearchResponse,
  BackendAiVaultStatus,
  BackendAttendanceLog,
  BackendAuthUserSummary,
  BackendChatMessage,
  BackendClaimDetail,
  BackendCommandReceipt,
  BackendCompanySummary,
  BackendContractorAiFeatureConfig,
  BackendContractorCompanyProfileResponse,
  BackendContractorProjectDetail,
  BackendContractorProjectSummary,
  BackendContractorTenderPackage,
  BackendContractorTenderSummary,
  BackendCurrentUserResponse,
  BackendDailyReport,
  BackendDocumentDetail,
  BackendExternalPaymentEvent,
  BackendGateReceipt,
  BackendHandoverDetail,
  BackendMilestoneDetail,
  BackendNotificationItem,
  BackendProjectStaffAssignment,
  BackendProjectStatusHistoryItem,
  BackendProjectTask,
  BackendQuotationDetail,
  BackendStaffInvitation,
  BackendTeamMessage,
  BackendVariationDetail,
  MinorUnitsJson,
} from './backend-dtos';

/* ==========================================================================
   Minor-Unit Money Helpers (100 minor units = 1.00 LKR)
   ========================================================================== */

export function minorUnitsToLkr(raw: MinorUnitsJson | null | undefined): number {
  if (raw === null || raw === undefined || raw === '') {
    return 0;
  }
  const num = typeof raw === 'number' ? raw : Number(raw);
  return Number.isFinite(num) ? Math.round(num) / 100 : 0;
}

export function nullableMinorUnitsToLkr(
  raw: MinorUnitsJson | null | undefined,
): number | null {
  if (raw === null || raw === undefined || raw === '') {
    return null;
  }
  const num = typeof raw === 'number' ? raw : Number(raw);
  return Number.isFinite(num) ? Math.round(num) / 100 : null;
}

export function lkrToMinorUnits(lkr: number | null | undefined): string {
  const safe = typeof lkr === 'number' && Number.isFinite(lkr) ? lkr : 0;
  return String(Math.round(safe * 100));
}

export function nullableLkrToMinorUnits(lkr: number | null | undefined): string | null {
  if (lkr === null || lkr === undefined || !Number.isFinite(lkr)) {
    return null;
  }
  return String(Math.round(lkr * 100));
}

/* ==========================================================================
   Enum Mappers (Backend -> Angular & Angular -> Backend)
   ========================================================================== */

export function mapLocale(locale: string | null | undefined): LocaleCode {
  if (locale === 'ta' || locale === 'si') {
    return locale;
  }
  return 'en';
}

export function mapPortalRole(role: string | null | undefined): ContractorPortalRole {
  if (role === 'SiteSupervisor' || role === 'SiteEngineer') {
    return role;
  }
  return 'ContractorPM';
}

export function isContractorPortalRole(role: string | null | undefined): boolean {
  return role === 'ContractorPM' || role === 'SiteSupervisor' || role === 'SiteEngineer';
}

export function mapChatSenderRole(role: string | null | undefined): ChatSenderRole {
  if (role === 'ProjectOwner' || role === 'Owner') {
    return 'Owner';
  }
  if (role === 'SiteSupervisor' || role === 'SiteEngineer') {
    return role;
  }
  return 'ContractorPM';
}

export function mapAccountState(state: string | null | undefined): UserAccountState {
  switch (state) {
    case 'Pending':
      return 'PendingEmailVerification';
    case 'Suspended':
      return 'Suspended';
    case 'Deactivated':
      return 'Locked';
    default:
      return 'Active';
  }
}

export function mapVerificationState(
  state: string | null | undefined,
): BusinessVerificationState {
  switch (state) {
    case 'PendingReview':
    case 'Submitted':
    case 'UnderReview':
      return 'UnderVerificationReview';
    case 'NeedsInformation':
      return 'MoreInfoRequested';
    case 'Verified':
      return 'Verified';
    case 'Rejected':
      return 'Rejected';
    case 'Suspended':
    case 'Revoked':
      return 'VerificationRevoked';
    case 'Appealed':
      return 'AppealSubmitted';
    case 'Expired':
      return 'Expired';
    default:
      return 'Unverified';
  }
}

export function mapProjectStatus(status: string | null | undefined): ProjectStatus {
  switch (status) {
    case 'Draft':
    case 'TenderReady':
      return 'DraftPrivate';
    case 'Tendering':
      return 'Tendering';
    case 'AwardPending':
    case 'AgreementPending':
      return 'AwardPendingAgreement';
    case 'Active':
      return 'Active';
    case 'HandoverPending':
      return 'HandoverPending';
    case 'Completed':
    case 'HandedOver':
      return 'Completed';
    case 'OnHold':
    case 'Suspended':
      return 'OnHold';
    case 'Archived':
      return 'Cancelled';
    default:
      return 'Active';
  }
}

export function mapInvitationStatus(status: string | null | undefined): InvitationStatus {
  switch (status) {
    case 'Invited':
    case 'Viewed':
      return 'PendingResponse';
    case 'Accepted':
    case 'QuoteSubmitted':
    case 'Awarded':
    case 'Unsuccessful':
      return 'Accepted';
    case 'Declined':
      return 'Declined';
    case 'Expired':
      return 'Expired';
    case 'Withdrawn':
    case 'Cancelled':
      return 'Cancelled';
    default:
      return 'PendingResponse';
  }
}

export function mapQuotationStatus(status: string | null | undefined): QuotationStatus {
  switch (status) {
    case 'Draft':
      return 'Draft';
    case 'Submitted':
    case 'UnderReview':
    case 'Clarification':
    case 'RevisionRequested':
      return 'Submitted';
    case 'Revised':
      return 'Revised';
    case 'Superseded':
      return 'Superseded';
    case 'Withdrawn':
      return 'Withdrawn';
    case 'Selected':
      return 'Selected';
    case 'NotSelected':
    case 'Rejected':
      return 'NotSelected';
    case 'Expired':
      return 'Expired';
    default:
      return 'Draft';
  }
}

export function mapAgreementStatus(
  status: string | null | undefined,
  ownerSigned?: boolean,
  contractorSigned?: boolean,
): AgreementStatus {
  if (status === 'ActiveConfirmed' || (ownerSigned && contractorSigned)) {
    return 'DualConfirmed';
  }
  switch (status) {
    case 'PendingContractorSignature':
      return 'PendingContractorConfirmation';
    case 'PendingOwnerSignature':
      return 'PendingOwnerConfirmation';
    case 'ReturnedForAmendment':
      return 'ReturnedForAmendment';
    case 'Terminated':
      return 'Superseded';
    case 'Draft':
      if (ownerSigned && !contractorSigned) return 'PendingContractorConfirmation';
      if (!ownerSigned && contractorSigned) return 'PendingOwnerConfirmation';
      return 'Draft';
    default:
      return 'PendingContractorConfirmation';
  }
}

export function mapMilestoneStatus(status: string | null | undefined): MilestoneStatus {
  switch (status) {
    case 'NotStarted':
      return 'Planned';
    case 'InProgress':
    case 'Delayed':
      return 'InProgress';
    case 'UnderReview':
      return 'SubmittedForAcceptance';
    case 'CompletedAccepted':
      return 'Accepted';
    default:
      return 'Planned';
  }
}

export function mapTaskStatus(status: string | null | undefined): TaskStatus {
  switch (status) {
    case 'Planned':
      return 'NotStarted';
    case 'InProgress':
    case 'Rectifying':
      return 'InProgress';
    case 'Blocked':
      return 'Blocked';
    case 'SubmittedForPMReview':
      return 'SubmittedForPMReview';
    case 'PublishedToOwner':
      return 'PublishedToOwner';
    case 'OwnerAccepted':
      return 'OwnerAccepted';
    case 'DefectFlagged':
      return 'DefectFlagged';
    default:
      return 'NotStarted';
  }
}

export function mapDailyReportStatus(status: string | null | undefined): DailyReportStatus {
  switch (status) {
    case 'Draft':
      return 'Draft';
    case 'SubmittedForPMReview':
      return 'Submitted';
    case 'ReturnedToSupervisor':
      return 'Returned';
    case 'PublishedToOwner':
      return 'Published';
    default:
      return 'Submitted';
  }
}

export function mapClaimStatus(status: string | null | undefined): ClaimStatus {
  switch (status) {
    case 'Draft':
      return 'Draft';
    case 'Submitted':
    case 'OwnerReview':
      return 'Submitted';
    case 'ClarificationRequested':
      return 'ClarificationRequested';
    case 'Approved':
      return 'Approved';
    case 'Sent':
    case 'PartiallyPaid':
    case 'PartiallyReconciled':
      return 'PaidByOwner';
    case 'Reconciled':
      return 'PaymentVerified';
    case 'Disputed':
      return 'Disputed';
    case 'Rejected':
    case 'Cancelled':
      return 'Rejected';
    default:
      return 'Submitted';
  }
}

export function mapClaimCategoryToBackend(
  category: NonNullable<MilestoneClaim['claimCategory']>,
): string {
  switch (category) {
    case 'LabourDraw':
      return 'WorkforceSalary';
    case 'MaterialAdvance':
    case 'MachineryExtra':
      return 'MaterialAdvance';
    default:
      return 'MilestoneStage';
  }
}

export function mapClaimCategoryFromBackend(
  category: string | null | undefined,
): NonNullable<MilestoneClaim['claimCategory']> {
  switch (category) {
    case 'WorkforceSalary':
      return 'LabourDraw';
    case 'MaterialAdvance':
      return 'MaterialAdvance';
    default:
      return 'MilestoneProgress';
  }
}

export function mapVariationStatus(
  status: string | null | undefined,
  ownerApprovalStatus?: string,
  contractorApprovalStatus?: string,
): VariationStatus {
  switch (status) {
    case 'Draft':
      return 'Draft';
    case 'PendingReview':
      if (contractorApprovalStatus === 'Approved' && ownerApprovalStatus === 'Pending') {
        return 'PendingOwnerApproval';
      }
      return 'Assessed';
    case 'ClarificationRequested':
      return 'ClarificationRequested';
    case 'Approved':
      return 'Approved';
    case 'Rejected':
      return 'Rejected';
    case 'Cancelled':
      return 'Withdrawn';
    default:
      return 'Assessed';
  }
}

export function mapDocCategoryFromBackend(category: string | null | undefined): DocumentCategory {
  switch (category) {
    case 'ArchitecturalDrawing':
      return 'Architectural';
    case 'StructuralCalculation':
      return 'Structural';
    case 'MEPPlan':
      return 'MEP';
    case 'QsBoq':
      return 'QS / BOQ';
    case 'ContractAgreement':
      return 'Agreement';
    default:
      return 'Contracts';
  }
}

export function mapDocCategoryToBackend(category: DocumentCategory): string {
  switch (category) {
    case 'Architectural':
      return 'ArchitecturalDrawing';
    case 'Structural':
      return 'StructuralCalculation';
    case 'MEP':
      return 'MEPPlan';
    case 'QS / BOQ':
      return 'QsBoq';
    case 'Agreement':
    case 'Contracts':
      return 'ContractAgreement';
  }
}

export function mapHandoverStatus(status: string | null | undefined): HandoverStatus {
  switch (status) {
    case 'Draft':
      return 'Draft';
    case 'PublishedPendingOwner':
      return 'Submitted';
    case 'ReturnedForRectification':
      return 'ReturnedForCompletion';
    case 'AcknowledgedCompleted':
      return 'Acknowledged';
    default:
      return 'Draft';
  }
}

export function mapAttendanceStatus(shiftType: string | null | undefined): AttendanceStatus {
  if (shiftType === 'HalfDay') {
    return 'HalfDay';
  }
  return 'Present';
}

export function mapNotificationCategory(
  category: string | null | undefined,
): NotificationItem['category'] {
  switch (category) {
    case 'Claim':
    case 'Payment':
    case 'Variation':
      return 'Commercial';
    case 'Milestone':
    case 'Document':
    case 'Handover':
    case 'Task':
    case 'Message':
      return 'Execution';
    case 'Governance':
    case 'Dispute':
      return 'Verification';
    default:
      return 'System';
  }
}

export function mapAiIndexStatus(
  status: string | null | undefined,
): AiVaultDocument['indexStatus'] {
  switch (status) {
    case 'Pending':
      return 'Pending';
    case 'Failed':
      return 'Failed';
    default:
      return 'Indexed';
  }
}

/* ==========================================================================
   DTO Mappers
   ========================================================================== */

export function mapCommandReceipt(dto: BackendCommandReceipt): CommandReceipt {
  return {
    status: dto.status,
    resourceId: dto.resourceId ?? undefined,
    resourceVersion: dto.rowVersion ?? undefined,
    timestampUtc: dto.timestampUtc ?? new Date().toISOString(),
  };
}

export function mapAuthUserToProfile(
  dto: BackendAuthUserSummary,
  existing?: UserProfile | null,
  companyName?: string | null,
): UserProfile {
  const role = mapPortalRole(dto.role);
  return {
    id: dto.userId,
    email: dto.email,
    fullName: dto.fullName,
    phone: existing?.phone,
    accountCategory: role,
    accountState: mapAccountState(dto.accountState),
    organisationId: dto.companyId,
    organisationName: companyName ?? existing?.organisationName ?? null,
    registeredAt: existing?.registeredAt ?? new Date().toISOString(),
    lastLoginAt: existing?.lastLoginAt ?? new Date().toISOString(),
    mfaEnabled: dto.mfaEnabled,
    tokenVersion: existing?.tokenVersion ?? 1,
    preferredLocale: mapLocale(dto.preferredLocale),
    avatarUrl: existing?.avatarUrl ?? null,
    activeSessionCount: existing?.activeSessionCount ?? 1,
    titleLabel:
      existing?.titleLabel ??
      (role === 'ContractorPM'
        ? 'Project Manager'
        : role === 'SiteEngineer'
          ? 'Site Engineer'
          : 'Site Supervisor'),
    mustChangePassword: false,
  };
}

export function mapCurrentUserToProfile(dto: BackendCurrentUserResponse): UserProfile {
  const role = mapPortalRole(dto.role);
  return {
    id: dto.userId,
    email: dto.email,
    fullName: dto.fullName,
    phone: dto.phone ?? undefined,
    accountCategory: role,
    accountState: mapAccountState(dto.accountState),
    organisationId: dto.company?.companyId ?? null,
    organisationName: dto.company?.tradingName ?? dto.company?.legalName ?? null,
    registeredAt: dto.createdAt,
    lastLoginAt: dto.lastLoginAt,
    mfaEnabled: dto.mfaEnabled,
    tokenVersion: 1,
    preferredLocale: mapLocale(dto.preferredLocale),
    avatarUrl: dto.profilePhotoUrl,
    activeSessionCount: 1,
    titleLabel:
      role === 'ContractorPM'
        ? 'Project Manager'
        : role === 'SiteEngineer'
          ? 'Site Engineer'
          : 'Site Supervisor',
    mustChangePassword: false,
  };
}

export function mapCompanySummaryToOrg(
  dto: BackendCompanySummary,
  ownerPmUserId = '',
): Organisation {
  return {
    id: dto.companyId,
    legalName: dto.legalName,
    tradingName: dto.tradingName,
    businessRegNo: dto.businessRegNo,
    cidaGrade: dto.cidaGrade,
    ownerPmUserId,
    locationSummary: '',
    headOfficeAddress: '',
    serviceCategories: [],
    serviceDistricts: [],
    experienceYears: 0,
    onTimeRatePct: 0,
    ratingAvg: 0,
    reviewCount: 0,
    bio: '',
    portfolio: [],
    verificationState: mapVerificationState(dto.verificationState),
    verifiedScopeLabel: dto.verifiedScopeLabel ?? 'Pending Verification',
    verificationExpiresAt: dto.verificationExpiresAt,
  };
}

export function mapCompanyProfileToOrg(
  dto: BackendContractorCompanyProfileResponse,
): Organisation {
  return {
    id: dto.id,
    legalName: dto.legalName ?? '',
    tradingName: dto.tradingName ?? '',
    businessRegNo: dto.businessRegNo ?? '',
    cidaGrade: dto.cidaGrade ?? '',
    ownerPmUserId: dto.ownerPmUserId ?? '',
    locationSummary: dto.locationSummary ?? '',
    headOfficeAddress: dto.headOfficeAddress ?? '',
    serviceCategories: dto.serviceCategories ?? [],
    serviceDistricts: dto.serviceDistricts ?? [],
    experienceYears: dto.experienceYears ?? 0,
    onTimeRatePct: dto.onTimeRatePct ?? 0,
    ratingAvg: dto.ratingAvg ?? 0,
    reviewCount: dto.reviewCount ?? 0,
    completedBuildsCount: dto.completedBuildsCount ?? 0,
    bio: dto.bio ?? '',
    coverImageUrl: dto.coverImageUrl ?? undefined,
    portfolio: [],
    verificationState: mapVerificationState(dto.verificationState),
    verifiedScopeLabel: dto.verifiedScopeLabel ?? 'Pending Verification',
    verificationExpiresAt: dto.verificationExpiresAt ?? null,
  };
}

export function mapContractorProjectSummary(
  dto: BackendContractorProjectSummary,
  orgId: string | null = null,
  orgName: string | null = null,
): Project {
  const disclosedBudget = nullableMinorUnitsToLkr(dto.disclosedBudgetMinorUnits);
  const approvedContract = minorUnitsToLkr(dto.approvedContractMinorUnits);
  return {
    id: dto.id,
    title: dto.title ?? '',
    category: dto.projectType ?? 'Residential',
    district: dto.district ?? '',
    privateSiteAddress: dto.location ?? '',
    unlockedSiteAddress: dto.location ?? '',
    sizeDescription: dto.projectCode ?? '',
    scopeSummary: `${dto.currentPhase ?? 'Active'} (${dto.relationshipType ?? 'Contracted'})`,
    ownerUserId: null,
    ownerName: null,
    awardedOrgId: orgId,
    awardedContractorName: orgName,
    originType: 'OwnerOriginated',
    ownerLinked: true,
    ownerBudgetLkr: disclosedBudget,
    isBudgetDisclosed: disclosedBudget !== null,
    originalContractLkr: approvedContract > 0 ? approvedContract : disclosedBudget,
    approvedContractLkr: approvedContract > 0 ? approvedContract : null,
    requestedStartDate: '',
    targetCompletionDate: '',
    status: mapProjectStatus(dto.status),
    coverImageUrl: '',
    attachments: [],
    scopeVersion: 1,
    agreementVersion: 1,
    reportedProgressPercent: 0,
    acceptedProgressPercent: 0,
    lastUpdatedAt: dto.updatedAt ?? new Date().toISOString(),
    createdAt: dto.updatedAt ?? new Date().toISOString(),
  };
}

export function mapContractorProjectDetail(
  dto: BackendContractorProjectDetail,
  orgName: string | null = null,
): Project {
  const disclosedBudget = nullableMinorUnitsToLkr(dto.disclosedBudgetMinorUnits);
  const approvedContract = minorUnitsToLkr(dto.approvedContractMinorUnits);
  return {
    id: dto.id,
    title: dto.title,
    category: dto.projectType,
    district: dto.district,
    privateSiteAddress: dto.location,
    unlockedSiteAddress: dto.location,
    sizeDescription: dto.sizeDescription ?? dto.projectCode,
    scopeSummary: dto.scopeSummary ?? dto.currentPhase,
    ownerUserId: dto.ownerUserId,
    ownerName: dto.ownerName,
    awardedOrgId: dto.awardedContractorOrgId,
    awardedContractorName: orgName,
    originType: 'OwnerOriginated',
    ownerLinked: dto.ownerUserId !== null,
    ownerBudgetLkr: disclosedBudget,
    isBudgetDisclosed: disclosedBudget !== null,
    originalContractLkr: approvedContract > 0 ? approvedContract : disclosedBudget,
    approvedContractLkr: approvedContract > 0 ? approvedContract : null,
    requestedStartDate: dto.startDate ?? '',
    targetCompletionDate: dto.expectedCompletionDate ?? '',
    status: mapProjectStatus(dto.status),
    coverImageUrl: '',
    attachments: [],
    scopeVersion: dto.scopeVersion,
    agreementVersion: dto.activeAgreementId ? 1 : 0,
    reportedProgressPercent: 0,
    acceptedProgressPercent: 0,
    lastUpdatedAt: dto.updatedAt,
    createdAt: dto.createdAt,
  };
}

export function mapProjectStatusHistory(
  dto: BackendProjectStatusHistoryItem,
): ProjectStatusHistoryItem {
  return {
    id: dto.id,
    projectId: dto.projectId,
    oldStatus: dto.fromStatus ? mapProjectStatus(dto.fromStatus) : 'New',
    newStatus: mapProjectStatus(dto.toStatus),
    changedByRole: dto.changedByRole,
    note: dto.note ?? '',
    timestamp: dto.occurredAt,
  };
}

export function mapTenderPackageToInvitation(
  pkg: BackendContractorTenderPackage,
  orgId: string,
  orgName: string,
): TenderInvitation {
  const addenda: TenderAddendumNote[] = (pkg.addenda ?? []).map((a) => ({
    version: a.versionNo,
    note: a.noteText ?? '',
    issuedAt: a.createdAt ?? '',
  }));

  return {
    id: pkg.tenderRoundId,
    projectId: pkg.projectId,
    projectTitle: pkg.projectTitle ?? '',
    projectDistrict: pkg.district ?? '',
    projectCategory: pkg.projectType ?? 'Residential',
    contractorOrgId: orgId,
    contractorName: orgName,
    isDirectRequest: pkg.kind === 'DirectQuotation',
    scopeVersion: Math.max(pkg.scopeVersion ?? 1, pkg.latestAddendumVersion ?? 1, 1),
    acknowledgedScopeVersion: pkg.acknowledgedAddendumVersion ?? 0,
    submissionWindowDays: 14,
    acceptanceValidityDays: 30,
    sentAt: pkg.invitedAt ?? '',
    expiresAt: pkg.submissionDeadline ?? '',
    awardClosesAt: pkg.submissionDeadline ?? '',
    status: mapInvitationStatus(pkg.invitationStatus),
    ownerBudgetDisclosedLkr: pkg.targetBudgetDisclosed
      ? nullableMinorUnitsToLkr(pkg.disclosedBudgetMinorUnits)
      : null,
    addendumNotes: addenda,
  };
}

export function mapTenderSummaryToInvitation(
  sum: BackendContractorTenderSummary,
  orgId: string,
  orgName: string,
): TenderInvitation {
  return {
    id: sum.tenderRoundId,
    projectId: sum.projectId,
    projectTitle: sum.projectTitle ?? '',
    projectDistrict: sum.district ?? '',
    projectCategory: sum.projectType ?? 'Residential',
    contractorOrgId: orgId,
    contractorName: orgName,
    isDirectRequest: sum.kind === 'DirectQuotation',
    scopeVersion: Math.max(sum.latestAddendumVersion ?? 1, 1),
    acknowledgedScopeVersion: sum.acknowledgedAddendumVersion ?? 0,
    submissionWindowDays: 14,
    acceptanceValidityDays: 30,
    sentAt: sum.invitedAt ?? '',
    expiresAt: sum.submissionDeadline ?? '',
    awardClosesAt: sum.submissionDeadline ?? '',
    status: mapInvitationStatus(sum.invitationStatus),
    ownerBudgetDisclosedLkr: sum.targetBudgetDisclosed
      ? nullableMinorUnitsToLkr(sum.disclosedBudgetMinorUnits)
      : null,
    addendumNotes: [],
  };
}

export function mapQuotationDetail(dto: BackendQuotationDetail): Quotation {
  const lineItems: QuotationLineItem[] = (dto.boqLines ?? []).map((line) => ({
    id: line.id,
    title: line.itemCode ? `${line.itemCode} — ${line.description}` : line.description,
    description: `${line.quantity} ${line.unit}${line.isOptional ? ' (Optional)' : ''}`,
    amountLkr: line.isUnpriced ? null : nullableMinorUnitsToLkr(line.amountMinorUnits),
  }));

  return {
    id: dto.id,
    projectId: dto.projectId,
    invitationId: dto.tenderRoundId,
    contractorOrgId: dto.orgId,
    contractorName: dto.contractorTradingName,
    version: dto.versionNo,
    scopeVersion: dto.scopeVersion,
    totalAmountLkr: minorUnitsToLkr(dto.totalBidMinorUnits),
    durationDays: Math.max(1, dto.proposedDurationMonths * 30),
    validityDays: dto.validityDays,
    status: mapQuotationStatus(dto.status),
    lineItems,
    inclusions: dto.inclusions ?? [],
    exclusions: dto.exclusions ?? [],
    clarifications: [],
    submittedAt: dto.submittedAt,
    updatedAt: dto.updatedAt,
  };
}

export function mapAgreementSummary(dto: BackendAgreementSummary): Agreement {
  return {
    id: dto.id,
    projectId: dto.projectId,
    quotationId: dto.quotationId,
    version: dto.versionNo,
    originalAgreedContractLkr: minorUnitsToLkr(dto.agreedContractSumMinorUnits),
    durationDays: 180,
    status: mapAgreementStatus(dto.status, dto.ownerSigned, dto.contractorSigned),
    contractorConfirmedAt: dto.contractorSigned ? dto.updatedAt : null,
    ownerConfirmedAt: dto.ownerSigned ? dto.updatedAt : null,
    returnReason: null,
    documentUrl: null,
  };
}

export function mapAgreementDetail(dto: BackendAgreementDetail): Agreement {
  return {
    id: dto.id,
    projectId: dto.projectId,
    quotationId: dto.quotationId,
    version: dto.versionNo,
    originalAgreedContractLkr: minorUnitsToLkr(dto.agreedContractSumMinorUnits),
    durationDays: 180,
    status: mapAgreementStatus(dto.status, dto.ownerSigned, dto.contractorSigned),
    contractorConfirmedAt: dto.contractorSignedAt,
    ownerConfirmedAt: dto.ownerSignedAt,
    returnReason: dto.amendmentReason,
    documentUrl: dto.contractDocumentUrl,
  };
}

export function mapStaffInvitation(
  dto: BackendStaffInvitation,
  orgName: string,
): StaffInvitation {
  const role: 'SiteEngineer' | 'SiteSupervisor' =
    dto.role === 'SiteEngineer' ? 'SiteEngineer' : 'SiteSupervisor';
  return {
    id: dto.id,
    orgId: dto.orgId,
    orgName,
    inviteeName: dto.fullName,
    inviteeEmail: dto.email,
    inviteePhone: dto.phone ?? '',
    role,
    assignedProjectIds: [],
    packageScope: 'Assigned Site Execution',
    canAttestReceipt: true,
    status: (dto.status as StaffInviteStatus) || 'PendingInvite',
    invitedByPmName: 'Project Manager',
    invitedAt: dto.createdAt,
    expiresAt: dto.expiresAt,
  };
}

export function mapProjectStaffAssignment(
  dto: BackendProjectStaffAssignment,
): StaffAssignment {
  const role: 'SiteEngineer' | 'SiteSupervisor' =
    dto.role === 'SiteEngineer' ? 'SiteEngineer' : 'SiteSupervisor';
  return {
    id: dto.id,
    orgId: dto.orgId,
    userId: dto.userId,
    userName: dto.userName,
    userEmail: dto.userEmail,
    role,
    projectId: dto.projectId,
    projectTitle: dto.projectTitle,
    packageScope: dto.packageScope ?? 'General Site Operations',
    canAttestReceipt: dto.canAttestReceipt,
    canSubmitDailyReport: dto.canSubmitDailyReport,
    status: dto.status === 'Revoked' ? 'Revoked' : 'Active',
    assignedAt: dto.assignedAt,
    revokedAt: dto.revokedAt ?? undefined,
    revokedReason: dto.revokedReason ?? undefined,
  };
}

export function mapMilestoneDetail(dto: BackendMilestoneDetail): Milestone {
  return {
    id: dto.id,
    projectId: dto.projectId,
    workPackageId: null,
    sequenceNo: dto.sequenceOrder,
    title: dto.title,
    plannedStartDate: dto.targetDate,
    plannedEndDate: dto.revisedTargetDate ?? dto.targetDate,
    weightPercent: Number(dto.weightPercentage),
    reportedProgressPercent: dto.progressPercentage,
    acceptedProgressPercent:
      dto.status === 'CompletedAccepted' ? 100 : dto.progressPercentage,
    status: mapMilestoneStatus(dto.status),
    isPublishedToOwner:
      dto.status === 'UnderReview' || dto.status === 'CompletedAccepted',
  };
}

export function mapProjectTask(dto: BackendProjectTask): ProjectTask {
  const defects: TaskDefectEvent[] = dto.defectNote
    ? [
        {
          id: `def_${dto.id}`,
          description: dto.defectNote,
          severity: 'Major',
          status: dto.rectificationNotes ? 'Rectified' : 'Open',
          reportedAt: dto.updatedAt,
          fixPhotoUrl: dto.defectPhotoUrl ?? undefined,
        },
      ]
    : [];

  return {
    id: dto.id,
    projectId: dto.projectId,
    milestoneId: dto.milestoneId,
    title: dto.title,
    assignedStaffUserId: dto.assignedToUserId,
    assignedStaffName: dto.assignedToUserId ? 'Assigned Site Staff' : null,
    priority: dto.defectNote ? 'High' : 'Medium',
    dueDate: dto.plannedEndDate ?? dto.plannedStartDate ?? '',
    status: mapTaskStatus(dto.status),
    completionNotes: dto.rectificationNotes ?? dto.description ?? undefined,
    evidencePhotoUrls: dto.evidencePhotos ?? [],
    defects,
  };
}

export function mapDailyReport(dto: BackendDailyReport): DailySiteReport {
  return {
    id: dto.id,
    projectId: dto.projectId,
    reportDate: dto.reportDate,
    weatherSummary: dto.weatherSummary,
    workSummary: dto.workSummary,
    blockers: dto.delayNotes ?? undefined,
    photoUrls: dto.evidencePhotos ?? [],
    status: mapDailyReportStatus(dto.status),
    submittedByName: 'Site Supervisor',
    pmReviewNote: dto.pmReviewNotes,
    submittedAt: dto.createdAt,
    publishedAt: dto.publishedAt,
  };
}

export function mapExternalPaymentEvent(
  dto: BackendExternalPaymentEvent,
): ExternalPaymentRecord {
  const ack = nullableMinorUnitsToLkr(dto.verifiedAmountMinorUnits);
  return {
    id: dto.paymentEventId,
    projectId: dto.projectId,
    claimId: dto.milestoneClaimId,
    amountSentLkr: minorUnitsToLkr(dto.amountMinorUnits),
    dateSent: dto.transferredAt,
    paymentMethod: dto.paymentMethod,
    referenceNumber: dto.paymentReference,
    amountAcknowledgedLkr: ack,
    acknowledgedAt: dto.verifiedAt,
    contractorAcknowledged:
      dto.status === 'Verified' || dto.status === 'Reconciled',
    isDiscrepancy: dto.status === 'Disputed',
    disputeNotes: dto.disputeReason ?? undefined,
  };
}

export function mapClaimDetail(dto: BackendClaimDetail): MilestoneClaim {
  const firstVerified = dto.paymentEvents?.find(
    (e) => e.status === 'Verified' || e.status === 'Reconciled',
  );
  return {
    id: dto.claimId,
    projectId: dto.projectId,
    milestoneId: dto.milestoneId ?? '',
    milestoneTitle: dto.milestoneTitle ?? dto.claimNumber,
    claimCategory: mapClaimCategoryFromBackend(dto.claimCategory),
    linkedAttendanceIds: dto.sourceIds ?? [],
    claimAmountLkr: minorUnitsToLkr(dto.totalAmountMinorUnits),
    plannedBaseCostLkr: minorUnitsToLkr(dto.baseAmountMinorUnits),
    variationExtraCostLkr: minorUnitsToLkr(dto.variationAmountMinorUnits),
    unforeseenExtraCostLkr: minorUnitsToLkr(dto.unforeseenAmountMinorUnits),
    extraCostReason: dto.supportingEvidenceTitle,
    supportingEvidenceTitle: dto.supportingEvidenceTitle ?? dto.claimNumber,
    evidenceFiles: [],
    status: mapClaimStatus(dto.status),
    ownerDecisionNotes: dto.rejectionReason ?? undefined,
    receiptNumber: firstVerified?.paymentReference ?? null,
    submittedAt: dto.submittedAt,
  };
}

export function mapVariationDetail(dto: BackendVariationDetail): VariationRequest {
  let lineItems: VariationLineItem[] = [];
  if (dto.breakdownJson) {
    try {
      const parsed = JSON.parse(dto.breakdownJson) as Array<{
        id?: string;
        description?: string;
        costDeltaLkr?: number;
        costDeltaMinorUnits?: MinorUnitsJson;
      }>;
      if (Array.isArray(parsed)) {
        lineItems = parsed.map((item, idx) => ({
          id: item.id ?? `vl_${dto.id}_${idx}`,
          description: item.description ?? dto.title,
          costDeltaLkr:
            item.costDeltaMinorUnits !== undefined
              ? minorUnitsToLkr(item.costDeltaMinorUnits)
              : Number(item.costDeltaLkr ?? 0),
        }));
      }
    } catch {
      lineItems = [];
    }
  }

  return {
    id: dto.id,
    projectId: dto.projectId,
    title: dto.title,
    reason: dto.description,
    costImpactLkr: minorUnitsToLkr(dto.costImpactMinorUnits),
    daysImpact: dto.timeImpactDays,
    status: mapVariationStatus(
      dto.status,
      dto.ownerApprovalStatus,
      dto.contractorApprovalStatus,
    ),
    appliedToContract: dto.appliedToContract,
    lineItems,
    submittedAt: dto.createdAt,
  };
}

export function mapDocumentDetail(dto: BackendDocumentDetail): ProjectDocument {
  return {
    id: dto.id,
    projectId: dto.projectId,
    title: dto.title,
    category: mapDocCategoryFromBackend(dto.category),
    revisions: (dto.revisions ?? []).map((rev) => ({
      id: rev.id,
      revision: rev.revisionLabel,
      fileName: rev.fileName,
      fileUrl: rev.fileUrl ?? '',
      uploadedByName: 'Contractor PM',
      uploadedAt: rev.createdAt,
      techReviewerName: null,
      techReviewDate: null,
      techReviewOutcome: null,
      isPublishedToOwner: rev.isPublishedToOwner,
      isSuperseded: rev.isSuperseded,
      isWithdrawn: false,
      requiresAcknowledgement: dto.requiresOwnerAcknowledgement,
      isAcknowledgedByOwner: dto.acknowledgedByOwnerAt !== null,
      acknowledgedAt: dto.acknowledgedByOwnerAt,
    })),
    comments: (dto.comments ?? []).map((c) => ({
      id: c.id,
      authorRole: c.authorRole,
      authorName: c.authorRole,
      text: c.commentText,
      timestamp: c.createdAt,
    })),
  };
}

export function mapHandoverDetail(dto: BackendHandoverDetail): DigitalHandover {
  const items = dto.checklistItems ?? [];
  return {
    id: dto.id,
    projectId: dto.projectId,
    version: `v${dto.versionNo}`,
    status: mapHandoverStatus(dto.status),
    submissionDate: dto.publishedAt,
    acknowledgedAt: dto.acknowledgedAt,
    returnReason: dto.returnReason,
    checklistItems: items.map((i) => i.title),
    completedChecklist: items.filter((i) => i.isResolved).map((i) => i.title),
    warrantyDocuments: dto.warrantyPackUrl ? [dto.warrantyPackUrl] : [],
    manualDocuments: dto.completionCertificateUrl ? [dto.completionCertificateUrl] : [],
    asBuiltDocuments: dto.asBuiltDocuments ?? [],
    outstandingDefects: items
      .filter((i) => !i.isResolved)
      .map((i) => `${i.category}: ${i.title}`),
  };
}

export function mapAttendanceLog(dto: BackendAttendanceLog): AttendanceRecord {
  const workerName = dto.workerName ?? 'Worker';
  const workerTrade = dto.workerTrade ?? 'General';
  return {
    id: dto.id,
    projectId: dto.projectId,
    workforceMemberId: `${workerName.toLowerCase().replace(/\s+/g, '_')}_${workerTrade.toLowerCase().replace(/\s+/g, '_')}`,
    workerName,
    trade: workerTrade,
    date: dto.workDate,
    status: mapAttendanceStatus(dto.shiftType),
    hoursWorked: Number(dto.hoursWorked ?? 0),
    auditReason: dto.notes ?? undefined,
    recordedByName: dto.isVerifiedByPm ? 'PM Verified' : 'Site Supervisor',
  };
}

export function mapGateReceipt(dto: BackendGateReceipt): GoodsReceiptNote {
  const damaged = dto.condition === 'Damaged' ? Number(dto.receivedQuantity) : 0;
  const rejected =
    dto.condition === 'Rejected'
      ? Number(dto.expectedQuantity)
      : Math.max(0, Number(dto.expectedQuantity) - Number(dto.receivedQuantity));
  const accepted = dto.condition === 'Rejected' ? 0 : Number(dto.receivedQuantity);

  return {
    id: dto.id,
    projectId: dto.projectId,
    poId: dto.purchaseOrderRef ?? '',
    deliveryNoteNo: dto.deliveryNoteRef,
    acceptedQty: accepted,
    rejectedQty: rejected,
    damagedQty: damaged,
    photoUrl: dto.photoUrl ?? '',
    notes: dto.notes ?? `${dto.supplierName} — ${dto.itemDescription}`,
    attestedByUserId: dto.receivedByUserId,
    attestedByName: 'Site Supervisor',
    attestedRole: 'SiteSupervisor',
    pmDisputed: dto.pmExceptionReviewed,
    disputeResolutionNotes: dto.pmExceptionNotes ?? undefined,
    receivedAt: dto.receivedAt,
  };
}

export function mapChatMessage(
  dto: BackendChatMessage,
  channel: 'OwnerContractor' | 'InternalTeam',
): ChatMessage {
  return {
    id: dto.id,
    projectId: dto.projectId,
    channel,
    senderName: dto.senderName,
    senderRole: mapChatSenderRole(dto.senderRole),
    text: dto.text,
    attachmentName: dto.attachmentUrl ?? undefined,
    timestamp: dto.sentAt,
  };
}

export function mapTeamMessage(dto: BackendTeamMessage): ChatMessage {
  return {
    id: dto.id,
    projectId: dto.projectId,
    channel: 'InternalTeam',
    senderName: dto.senderName,
    senderRole: mapChatSenderRole(dto.senderRole),
    text: dto.messageText,
    attachmentName: dto.attachmentUrl ?? undefined,
    timestamp: dto.sentAt,
  };
}

export function mapNotificationItem(dto: BackendNotificationItem): NotificationItem {
  const targetRoute = dto.targetRoute && dto.targetRoute.startsWith('/')
    ? dto.targetRoute
    : dto.projectId
      ? `/contractor/projects/${dto.projectId}`
      : '/contractor/notifications';

  return {
    id: dto.id,
    category: mapNotificationCategory(dto.category),
    title: dto.title,
    message: dto.body,
    timestamp: dto.createdAt,
    isRead: dto.isRead,
    targetRoute,
    roleScope: 'All',
  };
}

export function mapAiVaultStatus(dto: BackendAiVaultStatus): AiVaultStatusSummary {
  const status: AiVaultStatusSummary['status'] =
    dto.remainingTokensThisMonth <= 0
      ? 'QuotaReached'
      : dto.status === 'Indexing'
        ? 'Indexing'
        : 'Active';

  return {
    vaultId: `vault_${dto.orgId}`,
    orgId: dto.orgId,
    status,
    tokenBudget: dto.monthlyTokenBudget,
    consumedTokens: dto.consumedTokensThisMonth,
    indexedDocCount: dto.totalDocuments,
    pendingDocCount: Math.max(0, dto.totalChunks - dto.indexedChunks),
    embeddingModel: dto.embeddingModel,
    vectorDimension: dto.embeddingDimensions,
  };
}

export function mapAiVaultDocumentSummary(
  dto: BackendAiVaultDocumentSummary,
  orgId: string,
): AiVaultDocument {
  return {
    id: dto.documentId,
    orgId,
    title: dto.documentTitle,
    category: dto.docType,
    fileName: dto.fileUrl ?? dto.documentTitle,
    uploadedAt: dto.createdAt,
    indexStatus: mapAiIndexStatus(dto.indexStatus),
  };
}

export function mapAiVaultDocumentDetail(
  dto: BackendAiVaultDocumentDetail,
  orgId: string,
): AiVaultDocument {
  return {
    id: dto.documentId,
    orgId,
    title: dto.documentTitle,
    category: dto.docType,
    fileName: dto.fileUrl ?? dto.documentTitle,
    uploadedAt: dto.createdAt,
    indexStatus: 'Indexed',
  };
}

export function mapAiVaultQueryResponse(
  dto: BackendAiVaultQueryResponse,
): AiVaultQueryResponse {
  const citations: AiVaultCitation[] = (dto.citations ?? []).map((c) => ({
    docId: c.sourceDocumentId,
    docTitle: c.documentTitle,
    revision: c.docType,
    pageOrSection: `Chunk #${c.chunkIndex + 1} (${Math.round(c.similarityScore * 100)}% match)`,
    excerpt: c.excerpt,
  }));

  return {
    jobId: dto.outputId,
    answer: dto.answer,
    citations,
    tokensUsed: dto.tokensUsed,
  };
}

export function mapAiVaultSearchToCitations(
  dto: BackendAiVaultSearchResponse,
): AiVaultCitation[] {
  return (dto.hits ?? []).map((h) => ({
    docId: h.documentId,
    docTitle: h.documentTitle,
    revision: h.docType,
    pageOrSection: `Chunk #${h.chunkIndex + 1} (${Math.round(h.similarityScore * 100)}% match)`,
    excerpt: h.excerpt,
  }));
}

export function mapAiFeatureConfig(
  dto: BackendContractorAiFeatureConfig,
): AiFeatureSwitchItem {
  return {
    key: dto.featureKey || dto.featureCode,
    label: dto.displayName,
    description: dto.safetyNotice,
    enabled: dto.isEnabled,
    pmOnly: true,
  };
}
