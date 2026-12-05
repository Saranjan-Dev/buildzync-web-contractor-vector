export type MinorUnitsJson = string | number;

export interface BackendListEnvelope<T> {
  readonly items: readonly T[];
  readonly page: number;
  readonly pageSize: number;
  readonly totalCount: number;
  readonly hasMore: boolean;
}

export interface BackendCommandReceipt {
  readonly status: string;
  readonly resourceId?: string | null;
  readonly rowVersion?: number | null;
  readonly timestampUtc?: string | null;
}

export interface BackendFileUploadResponse {
  readonly fileId: string;
  readonly fileUrl: string;
  readonly fileName: string;
  readonly contentType: string;
  readonly sizeBytes: number;
  readonly category: string;
  readonly sha256Checksum: string;
  readonly uploadedAt: string;
}

/* ==========================================================================
   Auth DTOs (AuthController)
   ========================================================================== */

export interface BackendAuthUserSummary {
  readonly userId: string;
  readonly email: string;
  readonly fullName: string;
  readonly role: string;
  readonly userCategory: string;
  readonly accountState: string;
  readonly companyId: string | null;
  readonly companyVerificationState: string | null;
  readonly preferredLocale: string;
  readonly emailVerified: boolean;
  readonly mfaEnabled: boolean;
  readonly mfaVerified: boolean;
}

export interface BackendAuthResponse {
  readonly accessToken: string | null;
  readonly accessTokenExpiresAt: string | null;
  readonly refreshToken: string | null;
  readonly refreshTokenExpiresAt: string | null;
  readonly user: BackendAuthUserSummary;
  readonly tokenType: string;
  readonly mfaRequired: boolean;
  readonly mfaSetupRequired: boolean;
  readonly mfaChallengeToken?: string | null;
  readonly mfaSetupToken?: string | null;
  readonly mfaChallengeId?: string | null;
  readonly mfaChallengeExpiresAt?: string | null;
}

export interface BackendCompanySummary {
  readonly companyId: string;
  readonly legalName: string;
  readonly tradingName: string;
  readonly businessRegNo: string;
  readonly cidaGrade: string;
  readonly verificationState: string;
  readonly verifiedScopeLabel: string | null;
  readonly verificationExpiresAt: string | null;
}

export interface BackendLinkedIdentitySummary {
  readonly identityId: string;
  readonly providerCode: string;
  readonly linkStatus: string;
  readonly linkedAt: string;
}

export interface BackendCurrentUserResponse {
  readonly userId: string;
  readonly email: string;
  readonly fullName: string;
  readonly phone: string | null;
  readonly address: string | null;
  readonly nicNumber: string | null;
  readonly role: string;
  readonly userCategory: string;
  readonly accountState: string;
  readonly preferredLocale: string;
  readonly emailVerified: boolean;
  readonly mfaEnabled: boolean;
  readonly mfaVerified: boolean;
  readonly profilePhotoUrl: string | null;
  readonly lastLoginAt: string | null;
  readonly createdAt: string;
  readonly company: BackendCompanySummary | null;
  readonly linkedProviders: readonly BackendLinkedIdentitySummary[];
}

export interface BackendGoogleAttemptReceipt {
  readonly attemptId: string;
  readonly state: string;
  readonly nonce: string;
  readonly expiresAt: string;
  readonly authorizationUrl?: string | null;
}

export interface BackendGoogleExchangeResponse {
  readonly outcome: string;
  readonly session?: BackendAuthResponse | null;
  readonly onboardingTicket?: string | null;
  readonly expiresAt?: string | null;
  readonly message?: string | null;
}

/* ==========================================================================
   Company & Verification DTOs (CompanyVerificationController & ContractorsController)
   ========================================================================== */

export interface BackendCompanyVerificationSummary {
  readonly verificationId: string;
  readonly evidenceVersion: number;
  readonly status: string;
  readonly rejectionRationale: string | null;
  readonly appealStatement: string | null;
  readonly submittedAt: string;
  readonly reviewedAt: string | null;
}

export interface BackendCompanyVerificationDetail {
  readonly verificationId: string;
  readonly companyId: string;
  readonly evidenceVersion: number;
  readonly status: string;
  readonly companyVerificationState: string;
  readonly cidaCertificateFileUrl: string;
  readonly brnDocumentUrl: string;
  readonly taxClearanceUrl: string | null;
  readonly additionalDocumentUrls: readonly string[];
  readonly submissionNotes: string | null;
  readonly appealStatement: string | null;
  readonly verifiedScopeLabel: string | null;
  readonly verificationExpiresAt: string | null;
  readonly rejectionRationale: string | null;
  readonly submittedAt: string;
  readonly reviewedAt: string | null;
}

export interface BackendCompanyVerificationStatusResponse {
  readonly companyId: string;
  readonly legalName: string;
  readonly tradingName: string;
  readonly businessRegNo: string;
  readonly cidaGrade: string;
  readonly locationSummary: string;
  readonly headOfficeAddress: string;
  readonly verificationState: string;
  readonly verifiedScopeLabel: string | null;
  readonly verificationExpiresAt: string | null;
  readonly suspensionReason: string | null;
  readonly suspendedAt: string | null;
  readonly canSubmit: boolean;
  readonly canResubmit: boolean;
  readonly latestSubmission: BackendCompanyVerificationDetail | null;
  readonly submissionHistory: readonly BackendCompanyVerificationSummary[];
}

export interface BackendContractorCompanyProfileResponse {
  readonly id: string;
  readonly ownerPmUserId: string;
  readonly legalName: string;
  readonly tradingName: string;
  readonly businessRegNo: string;
  readonly cidaGrade: string;
  readonly locationSummary: string;
  readonly headOfficeAddress: string;
  readonly serviceCategories: readonly string[];
  readonly serviceDistricts: readonly string[];
  readonly experienceYears: number;
  readonly onTimeRatePct: number | null;
  readonly ratingAvg: number | null;
  readonly reviewCount: number;
  readonly completedBuildsCount: number;
  readonly bio: string | null;
  readonly thumbnailUrl: string | null;
  readonly coverImageUrl: string | null;
  readonly verificationState: string;
  readonly verifiedScopeLabel: string | null;
  readonly verificationExpiresAt: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

/* ==========================================================================
   Staff Management DTOs (ContractorsController)
   ========================================================================== */

export interface BackendStaffMemberItem {
  readonly userId: string;
  readonly fullName: string;
  readonly email: string;
  readonly phone: string | null;
  readonly role: string;
  readonly accountState: string;
  readonly tokenVersion: number;
  readonly lastLoginAt: string | null;
  readonly createdAt: string;
}

export interface BackendStaffInvitation {
  readonly id: string;
  readonly orgId: string;
  readonly fullName: string;
  readonly email: string;
  readonly phone: string | null;
  readonly role: string;
  readonly status: string;
  readonly invitedByUserId: string;
  readonly acceptedUserId: string | null;
  readonly expiresAt: string;
  readonly acceptedAt: string | null;
  readonly revokedAt: string | null;
  readonly revokedReason: string | null;
  readonly createdAt: string;
}

export interface BackendStaffInvitationReceipt {
  readonly id: string;
  readonly orgId: string;
  readonly fullName: string;
  readonly email: string;
  readonly role: string;
  readonly status: string;
  readonly inviteToken: string;
  readonly expiresAt: string;
  readonly createdAt: string;
}

export interface BackendProjectStaffAssignment {
  readonly id: string;
  readonly projectId: string;
  readonly projectTitle: string;
  readonly orgId: string;
  readonly userId: string;
  readonly userName: string;
  readonly userEmail: string;
  readonly role: string;
  readonly packageScope: string | null;
  readonly canAttestReceipt: boolean;
  readonly canSubmitDailyReport: boolean;
  readonly status: string;
  readonly assignedByUserId: string;
  readonly assignedAt: string;
  readonly revokedAt: string | null;
  readonly revokedReason: string | null;
}

/* ==========================================================================
   Projects DTOs (ProjectsController)
   ========================================================================== */

export interface BackendContractorProjectSummary {
  readonly id: string;
  readonly projectCode: string;
  readonly title: string;
  readonly projectType: string;
  readonly location: string;
  readonly district: string;
  readonly status: string;
  readonly currentPhase: string;
  readonly relationshipType: string;
  readonly disclosedBudgetMinorUnits: MinorUnitsJson | null;
  readonly approvedContractMinorUnits: MinorUnitsJson;
  readonly currency: string;
  readonly requestedHandoverMonths: number;
  readonly updatedAt: string;
  readonly currencyCode?: string;
}

export interface BackendContractorProjectDetail {
  readonly id: string;
  readonly projectCode: string;
  readonly title: string;
  readonly projectType: string;
  readonly location: string;
  readonly district: string;
  readonly sizeDescription: string | null;
  readonly scopeSummary: string | null;
  readonly status: string;
  readonly currentPhase: string;
  readonly relationshipType: string;
  readonly ownerUserId: string | null;
  readonly ownerName: string | null;
  readonly startDate: string | null;
  readonly expectedCompletionDate: string | null;
  readonly requestedHandoverMonths: number;
  readonly disclosedBudgetMinorUnits: MinorUnitsJson | null;
  readonly approvedContractMinorUnits: MinorUnitsJson;
  readonly totalPaidMinorUnits: MinorUnitsJson;
  readonly currency: string;
  readonly scopeVersion: number;
  readonly rowVersion: number;
  readonly awardedContractorOrgId: string | null;
  readonly activeTenderId: string | null;
  readonly activeAgreementId: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface BackendProjectStatusHistoryItem {
  readonly id: string;
  readonly projectId: string;
  readonly fromStatus: string | null;
  readonly toStatus: string;
  readonly changedByUserId: string;
  readonly changedByRole: string;
  readonly note: string | null;
  readonly occurredAt: string;
}

/* ==========================================================================
   Tenders, Quotations & Agreements DTOs
   ========================================================================== */

export interface BackendTenderAddendum {
  readonly id: string;
  readonly tenderRoundId: string;
  readonly projectId: string;
  readonly versionNo: number;
  readonly noteText: string;
  readonly attachmentUrl: string | null;
  readonly authorUserId: string;
  readonly createdAt: string;
}

export interface BackendContractorTenderSummary {
  readonly tenderRoundId: string;
  readonly invitationId: string;
  readonly projectId: string;
  readonly projectCode: string;
  readonly projectTitle: string;
  readonly projectType: string;
  readonly district: string;
  readonly tenderRefNo: string;
  readonly tenderTitle: string;
  readonly kind: string;
  readonly tenderStatus: string;
  readonly invitationStatus: string;
  readonly submissionDeadline: string;
  readonly targetBudgetDisclosed: boolean;
  readonly disclosedBudgetMinorUnits: MinorUnitsJson | null;
  readonly currency: string;
  readonly latestAddendumVersion: number;
  readonly acknowledgedAddendumVersion: number;
  readonly submittedQuotationId: string | null;
  readonly invitedAt: string;
}

export interface BackendContractorTenderPackage {
  readonly tenderRoundId: string;
  readonly invitationId: string;
  readonly projectId: string;
  readonly projectCode: string;
  readonly projectTitle: string;
  readonly projectType: string;
  readonly location: string;
  readonly district: string;
  readonly sizeDescription: string | null;
  readonly scopeSummary: string | null;
  readonly requestedHandoverMonths: number;
  readonly tenderRefNo: string;
  readonly tenderTitle: string;
  readonly kind: string;
  readonly tenderStatus: string;
  readonly invitationStatus: string;
  readonly submissionDeadline: string;
  readonly targetBudgetDisclosed: boolean;
  readonly disclosedBudgetMinorUnits: MinorUnitsJson | null;
  readonly currency: string;
  readonly scopeVersion: number;
  readonly sharedAttachmentIds: readonly string[];
  readonly latestAddendumVersion: number;
  readonly acknowledgedAddendumVersion: number;
  readonly addenda: readonly BackendTenderAddendum[];
  readonly submittedQuotationId: string | null;
  readonly viewedAt: string | null;
  readonly acceptedAt: string | null;
  readonly invitedAt: string;
}

export interface BackendQuotationLineItem {
  readonly id: string;
  readonly itemCode: string;
  readonly description: string;
  readonly unit: string;
  readonly quantity: number;
  readonly rateMinorUnits: MinorUnitsJson | null;
  readonly amountMinorUnits: MinorUnitsJson | null;
  readonly isUnpriced: boolean;
  readonly isOptional: boolean;
  readonly sortOrder: number;
}

export interface BackendQuotationDetail {
  readonly id: string;
  readonly tenderRoundId: string;
  readonly tenderInvitationId: string | null;
  readonly projectId: string;
  readonly orgId: string;
  readonly contractorTradingName: string;
  readonly quotationRefNo: string;
  readonly versionNo: number;
  readonly scopeVersion: number;
  readonly supersedesQuotationId: string | null;
  readonly status: string;
  readonly totalBidMinorUnits: MinorUnitsJson;
  readonly optionalTotalMinorUnits: MinorUnitsJson;
  readonly currency: string;
  readonly unpricedLineCount: number;
  readonly proposedDurationMonths: number;
  readonly proposedStartDate: string | null;
  readonly proposedEndDate: string | null;
  readonly paymentTermsText: string;
  readonly validityDays: number;
  readonly inclusions: readonly string[];
  readonly exclusions: readonly string[];
  readonly revisionReason: string | null;
  readonly rejectionReason: string | null;
  readonly rowVersion: number;
  readonly submittedAt: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly boqLines: readonly BackendQuotationLineItem[];
}

export interface BackendAgreementSignatureItem {
  readonly id: string;
  readonly signerUserId: string;
  readonly signerRole: string;
  readonly signatoryName: string;
  readonly action: string;
  readonly agreementVersion: number;
  readonly documentSha256: string;
  readonly reason: string | null;
  readonly signedAt: string;
}

export interface BackendInitialMilestoneItem {
  readonly id: string;
  readonly title: string;
  readonly sequenceOrder: number;
  readonly weightPercentage: number;
  readonly targetDate: string;
  readonly status: string;
  readonly plannedAmountMinorUnits: MinorUnitsJson;
  readonly totalClaimableAmountMinorUnits: MinorUnitsJson;
}

export interface BackendAgreementSummary {
  readonly id: string;
  readonly projectId: string;
  readonly quotationId: string;
  readonly orgId: string;
  readonly contractorTradingName: string;
  readonly contractRefNo: string;
  readonly versionNo: number;
  readonly agreedContractSumMinorUnits: MinorUnitsJson;
  readonly currency: string;
  readonly retentionPct: number;
  readonly defectLiabilityMonths: number;
  readonly ownerSigned: boolean;
  readonly contractorSigned: boolean;
  readonly status: string;
  readonly activatedAt: string | null;
  readonly updatedAt: string;
}

export interface BackendAgreementDetail {
  readonly id: string;
  readonly projectId: string;
  readonly projectCode: string;
  readonly projectTitle: string;
  readonly projectStatus: string;
  readonly quotationId: string;
  readonly quotationRefNo: string;
  readonly orgId: string;
  readonly contractorTradingName: string;
  readonly ownerUserId: string;
  readonly ownerFullName: string;
  readonly contractRefNo: string;
  readonly versionNo: number;
  readonly agreedContractSumMinorUnits: MinorUnitsJson;
  readonly currency: string;
  readonly retentionPct: number;
  readonly defectLiabilityMonths: number;
  readonly ownerSigned: boolean;
  readonly ownerSignedAt: string | null;
  readonly contractorSigned: boolean;
  readonly contractorSignedAt: string | null;
  readonly contractDocumentUrl: string;
  readonly termsSummary: string;
  readonly documentSha256: string;
  readonly amendmentReason: string | null;
  readonly status: string;
  readonly activatedAt: string | null;
  readonly rowVersion: number;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly signatures: readonly BackendAgreementSignatureItem[];
  readonly initialMilestones: readonly BackendInitialMilestoneItem[];
}

export interface BackendAgreementSigningReceipt {
  readonly agreementId: string;
  readonly projectId: string;
  readonly contractRefNo: string;
  readonly versionNo: number;
  readonly agreementStatus: string;
  readonly projectStatus: string;
  readonly ownerSigned: boolean;
  readonly ownerSignedAt: string | null;
  readonly contractorSigned: boolean;
  readonly contractorSignedAt: string | null;
  readonly isActivated: boolean;
  readonly activatedAt: string | null;
  readonly initialMilestonesCount: number;
  readonly documentSha256: string;
  readonly rowVersion: number;
}

/* ==========================================================================
   Execution DTOs (Milestones, Tasks, Claims, Variations, Documents, Handover)
   ========================================================================== */

export interface BackendMilestoneDetail {
  readonly id: string;
  readonly projectId: string;
  readonly title: string;
  readonly description: string | null;
  readonly sequenceOrder: number;
  readonly weightPercentage: number;
  readonly targetDate: string;
  readonly revisedTargetDate: string | null;
  readonly status: string;
  readonly progressPercentage: number;
  readonly progressNotes: string | null;
  readonly rejectionReason: string | null;
  readonly plannedAmountMinorUnits: MinorUnitsJson | null;
  readonly totalClaimableAmountMinorUnits: MinorUnitsJson | null;
  readonly currency: string | null;
  readonly isLocked: boolean;
  readonly submittedForInspectionAt: string | null;
  readonly approvedByOwnerAt: string | null;
  readonly rowVersion: number;
  readonly taskCount: number;
  readonly ownerAcceptedTaskCount: number;
  readonly flaggedDefectCount: number;
  readonly updatedAt: string;
}

export interface BackendProjectTask {
  readonly id: string;
  readonly projectId: string;
  readonly milestoneId: string;
  readonly title: string;
  readonly description: string | null;
  readonly assignedToUserId: string | null;
  readonly plannedStartDate: string | null;
  readonly plannedEndDate: string | null;
  readonly progressPercentage: number;
  readonly status: string;
  readonly evidencePhotos: readonly string[];
  readonly defectNote: string | null;
  readonly defectPhotoUrl: string | null;
  readonly rectificationNotes: string | null;
  readonly isPublishedToOwner: boolean;
  readonly publishedAt: string | null;
  readonly ownerAccepted: boolean;
  readonly ownerAcceptedAt: string | null;
  readonly rowVersion: number;
  readonly updatedAt: string;
}

export interface BackendExternalPaymentEvent {
  readonly paymentEventId: string;
  readonly projectId: string;
  readonly milestoneClaimId: string;
  readonly amountMinorUnits: MinorUnitsJson;
  readonly verifiedAmountMinorUnits: MinorUnitsJson | null;
  readonly currency: string;
  readonly paymentMethod: string;
  readonly paymentReference: string;
  readonly bankName: string | null;
  readonly slipFileAssetId: string | null;
  readonly slipFileUrl: string | null;
  readonly transferredAt: string;
  readonly status: string;
  readonly verifiedByContractorUserId: string | null;
  readonly verifiedAt: string | null;
  readonly disputeReason: string | null;
  readonly rowVersion: number;
}

export interface BackendClaimDetail {
  readonly claimId: string;
  readonly projectId: string;
  readonly milestoneId: string | null;
  readonly milestoneTitle: string | null;
  readonly claimNumber: string;
  readonly claimCategory: string;
  readonly status: string;
  readonly baseAmountMinorUnits: MinorUnitsJson;
  readonly variationAmountMinorUnits: MinorUnitsJson;
  readonly unforeseenAmountMinorUnits: MinorUnitsJson;
  readonly totalAmountMinorUnits: MinorUnitsJson;
  readonly paidAmountMinorUnits: MinorUnitsJson;
  readonly currency: string;
  readonly sourceIds: readonly string[];
  readonly supportingEvidenceTitle: string | null;
  readonly rejectionReason: string | null;
  readonly submittedAt: string;
  readonly approvedAt: string | null;
  readonly approvedByOwnerUserId: string | null;
  readonly rowVersion: number;
  readonly paymentEvents: readonly BackendExternalPaymentEvent[];
}

export interface BackendProjectFinanceSummary {
  readonly projectId: string;
  readonly projectCode: string;
  readonly baselineAgreementMinorUnits: MinorUnitsJson;
  readonly approvedVariationsNetMinorUnits: MinorUnitsJson;
  readonly approvedContractMinorUnits: MinorUnitsJson;
  readonly totalApprovedClaimsMinorUnits: MinorUnitsJson;
  readonly totalVerifiedPaidMinorUnits: MinorUnitsJson;
  readonly remainingContractBalanceMinorUnits: MinorUnitsJson;
  readonly currency: string;
  readonly pendingClaimsCount: number;
  readonly pendingRemittanceVerificationsCount: number;
}

export interface BackendVariationDetail {
  readonly id: string;
  readonly projectId: string;
  readonly requestCode: string;
  readonly title: string;
  readonly description: string;
  readonly costImpactMinorUnits: MinorUnitsJson;
  readonly currency: string;
  readonly timeImpactDays: number;
  readonly initiatorRole: string;
  readonly initiatorUserId: string;
  readonly status: string;
  readonly ownerApprovalStatus: string;
  readonly contractorApprovalStatus: string;
  readonly rejectionReason: string | null;
  readonly breakdownJson: string | null;
  readonly appliedToContract: boolean;
  readonly approvedAt: string | null;
  readonly implementedAt: string | null;
  readonly rowVersion: number;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface BackendDocumentRevision {
  readonly id: string;
  readonly revisionLabel: string;
  readonly fileName: string;
  readonly fileUrl: string | null;
  readonly fileAssetId: string | null;
  readonly changeSummary: string | null;
  readonly uploadedByUserId: string;
  readonly isPublishedToOwner: boolean;
  readonly isSuperseded: boolean;
  readonly createdAt: string;
}

export interface BackendDocumentComment {
  readonly id: string;
  readonly authorUserId: string;
  readonly authorRole: string;
  readonly commentText: string;
  readonly createdAt: string;
}

export interface BackendDocumentDetail {
  readonly id: string;
  readonly projectId: string;
  readonly category: string;
  readonly title: string;
  readonly docCode: string;
  readonly currentRevision: string;
  readonly fileUrl: string | null;
  readonly fileAssetId: string | null;
  readonly status: string;
  readonly isPublishedToOwner: boolean;
  readonly publishedToOwnerAt: string | null;
  readonly requiresOwnerAcknowledgement: boolean;
  readonly acknowledgedByOwnerAt: string | null;
  readonly acknowledgedByOwnerUserId: string | null;
  readonly rowVersion: number;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly revisions: readonly BackendDocumentRevision[];
  readonly comments: readonly BackendDocumentComment[];
}

export interface BackendHandoverChecklistItem {
  readonly id: string;
  readonly category: string;
  readonly title: string;
  readonly description: string | null;
  readonly isResolved: boolean;
  readonly ownerVerified: boolean;
  readonly notes: string | null;
  readonly sortOrder: number;
  readonly updatedAt: string;
}

export interface BackendHandoverDetail {
  readonly id: string;
  readonly projectId: string;
  readonly versionNo: number;
  readonly status: string;
  readonly completionCertificateUrl: string | null;
  readonly warrantyPackUrl: string | null;
  readonly asBuiltDocuments: readonly string[];
  readonly keysHandoverDate: string | null;
  readonly submissionNotes: string | null;
  readonly preparedByUserId: string;
  readonly publishedAt: string | null;
  readonly ownerResponseNotes: string | null;
  readonly returnReason: string | null;
  readonly acknowledgedByOwnerUserId: string | null;
  readonly acknowledgedAt: string | null;
  readonly rowVersion: number;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly checklistItems: readonly BackendHandoverChecklistItem[];
}

/* ==========================================================================
   Site Supervisor & Communication DTOs
   ========================================================================== */

export interface BackendSupervisorAssignedProject {
  readonly projectId: string;
  readonly projectCode: string;
  readonly title: string;
  readonly projectType: string;
  readonly location: string;
  readonly district: string;
  readonly currentPhase: string;
  readonly status: string;
  readonly startDate: string | null;
  readonly expectedCompletionDate: string | null;
}

export interface BackendDailyReport {
  readonly id: string;
  readonly projectId: string;
  readonly reportDate: string;
  readonly weatherSummary: string;
  readonly workSummary: string;
  readonly crewCount: number;
  readonly materialUsageNotes: string | null;
  readonly delayNotes: string | null;
  readonly safetyNotes: string | null;
  readonly evidencePhotos: readonly string[];
  readonly submittedByUserId: string;
  readonly status: string;
  readonly reviewedByPmUserId: string | null;
  readonly pmReviewNotes: string | null;
  readonly publishedAt: string | null;
  readonly rowVersion: number;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface BackendAttendanceLog {
  readonly id: string;
  readonly projectId: string;
  readonly workDate: string;
  readonly workerName: string;
  readonly workerTrade: string;
  readonly shiftType: string;
  readonly hoursWorked: number;
  readonly headcount: number;
  readonly musterPhotoFileAssetId: string | null;
  readonly latitude: number | null;
  readonly longitude: number | null;
  readonly locationConsent: boolean;
  readonly loggedByUserId: string;
  readonly isVerifiedByPm: boolean;
  readonly verifiedByPmUserId: string | null;
  readonly verifiedAt: string | null;
  readonly notes: string | null;
  readonly createdAt: string;
}

export interface BackendGateReceipt {
  readonly id: string;
  readonly projectId: string;
  readonly purchaseOrderRef: string | null;
  readonly supplierName: string;
  readonly deliveryNoteRef: string;
  readonly itemDescription: string;
  readonly unit: string;
  readonly expectedQuantity: number;
  readonly receivedQuantity: number;
  readonly condition: string;
  readonly photoFileAssetId: string | null;
  readonly photoUrl: string | null;
  readonly notes: string | null;
  readonly receivedByUserId: string;
  readonly receivedAt: string;
  readonly pmExceptionReviewed: boolean;
  readonly pmExceptionNotes: string | null;
  readonly createdAt: string;
}

export interface BackendTeamMessage {
  readonly id: string;
  readonly threadId: string;
  readonly projectId: string;
  readonly senderUserId: string;
  readonly senderName: string;
  readonly senderRole: string;
  readonly messageText: string;
  readonly attachmentFileAssetId: string | null;
  readonly attachmentUrl: string | null;
  readonly sentAt: string;
}

export interface BackendChatMessage {
  readonly id: string;
  readonly threadId: string;
  readonly projectId: string;
  readonly senderUserId: string;
  readonly senderName: string;
  readonly senderRole: string;
  readonly text: string;
  readonly attachmentFileAssetId: string | null;
  readonly attachmentUrl: string | null;
  readonly sentAt: string;
}

export interface BackendNotificationItem {
  readonly id: string;
  readonly projectId: string | null;
  readonly category: string;
  readonly title: string;
  readonly body: string;
  readonly targetRoute: string | null;
  readonly isRead: boolean;
  readonly readAt: string | null;
  readonly createdAt: string;
}

export interface BackendNotificationListResponse {
  readonly items: readonly BackendNotificationItem[];
  readonly unreadCount: number;
  readonly page: number;
  readonly pageSize: number;
  readonly totalCount: number;
  readonly hasMore: boolean;
}

/* ==========================================================================
   Company AI Vault DTOs (CompanyAiVaultController)
   ========================================================================== */

export interface BackendAiVaultStatus {
  readonly orgId: string;
  readonly status: string;
  readonly storageMode: string;
  readonly embeddingModel: string;
  readonly embeddingDimensions: number;
  readonly totalDocuments: number;
  readonly totalChunks: number;
  readonly indexedChunks: number;
  readonly fallbackIndexedChunks: number;
  readonly monthlyTokenBudget: number;
  readonly consumedTokensThisMonth: number;
  readonly remainingTokensThisMonth: number;
  readonly lastIndexedAt: string | null;
}

export interface BackendContractorAiFeatureConfig {
  readonly featureCode: string;
  readonly featureKey: string;
  readonly displayName: string;
  readonly isEnabled: boolean;
  readonly isConditionalGated: boolean;
  readonly monthlyTokenQuota: number | null;
  readonly safetyNotice: string;
}

export interface BackendAiVaultDocumentSummary {
  readonly documentId: string;
  readonly documentTitle: string;
  readonly docType: string;
  readonly fileUrl: string | null;
  readonly locale: string;
  readonly chunkCount: number;
  readonly totalTokens: number;
  readonly embeddingModel: string;
  readonly embeddingDimensions: number;
  readonly embeddingStorageMode: string;
  readonly indexStatus: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface BackendAiVaultDocumentDetail {
  readonly documentId: string;
  readonly documentTitle: string;
  readonly docType: string;
  readonly fileUrl: string | null;
  readonly locale: string;
  readonly chunkCount: number;
  readonly totalTokens: number;
  readonly embeddingModel: string;
  readonly embeddingDimensions: number;
  readonly embeddingStorageMode: string;
  readonly usedFallbackEmbedding: boolean;
  readonly chunkIds: readonly string[];
  readonly createdAt: string;
}

export interface BackendAiVaultSearchHit {
  readonly chunkId: string;
  readonly documentId: string;
  readonly documentTitle: string;
  readonly docType: string;
  readonly chunkIndex: number;
  readonly similarityScore: number;
  readonly excerpt: string;
  readonly tokenCount: number;
  readonly embeddingStorageMode: string;
}

export interface BackendAiVaultSearchResponse {
  readonly orgId: string;
  readonly query: string;
  readonly embeddingModel: string;
  readonly storageMode: string;
  readonly usedFallbackEmbedding: boolean;
  readonly candidateChunksScanned: number;
  readonly hits: readonly BackendAiVaultSearchHit[];
  readonly tokensUsed: number;
  readonly executedAt: string;
}

export interface BackendAiVaultCitation {
  readonly sourceDocumentId: string;
  readonly documentTitle: string;
  readonly docType: string;
  readonly chunkId: string;
  readonly chunkIndex: number;
  readonly similarityScore: number;
  readonly excerpt: string;
}

export interface BackendAiVaultQueryResponse {
  readonly outputId: string;
  readonly orgId: string;
  readonly question: string;
  readonly answer: string;
  readonly groundedInVault: boolean;
  readonly usedFallbackEmbedding: boolean;
  readonly citations: readonly BackendAiVaultCitation[];
  readonly safetyNotice: string;
  readonly tokensUsed: number;
  readonly generatedAt: string;
}

/* ==========================================================================
   Phase-2 DTOs: Auth Recovery, Procurement, Costing, Decisions, Execution AI
   ========================================================================== */

export interface BackendRecoveryStartResponse {
  readonly accepted: boolean;
  readonly message: string;
  readonly timestampUtc: string;
}

export interface BackendVendorResponse {
  readonly id: string;
  readonly organisationId: string;
  readonly name: string;
  readonly contactPerson: string | null;
  readonly phone: string;
  readonly email: string | null;
  readonly category: string;
  readonly address: string | null;
  readonly taxRegNo: string | null;
  readonly notes: string | null;
  readonly isActive: boolean;
  readonly rowVersion: number;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface BackendMaterialRequestResponse {
  readonly id: string;
  readonly projectId: string;
  readonly requestCode: string;
  readonly materialName: string;
  readonly specification: string | null;
  readonly quantity: number;
  readonly unit: string;
  readonly needByDate: string | null;
  readonly taskId: string | null;
  readonly linkedDecisionId: string | null;
  readonly status: string;
  readonly notes: string | null;
  readonly requestedByUserId: string;
  readonly reviewedByPmUserId: string | null;
  readonly reviewedAt: string | null;
  readonly reviewNotes: string | null;
  readonly rejectionReason: string | null;
  readonly rowVersion: number;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface BackendPurchaseOrderLineResponse {
  readonly id: string;
  readonly description: string;
  readonly unit: string;
  readonly quantity: number;
  readonly deliveredQuantity: number;
  readonly unitPriceMinorUnits: MinorUnitsJson;
  readonly lineTotalMinorUnits: MinorUnitsJson;
  readonly sortOrder: number;
}

export interface BackendPurchaseOrderDetailResponse {
  readonly id: string;
  readonly projectId: string;
  readonly organisationId: string;
  readonly vendorId: string;
  readonly vendorName: string;
  readonly materialRequestId: string | null;
  readonly poNumber: string;
  readonly status: string;
  readonly currency: string;
  readonly subtotalMinorUnits: MinorUnitsJson;
  readonly taxMinorUnits: MinorUnitsJson;
  readonly totalMinorUnits: MinorUnitsJson;
  readonly expectedDeliveryDate: string | null;
  readonly deliveryAddress: string | null;
  readonly notes: string | null;
  readonly issuedByUserId: string;
  readonly issuedAt: string | null;
  readonly deliveredAt: string | null;
  readonly cancelledAt: string | null;
  readonly cancellationReason: string | null;
  readonly rowVersion: number;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly lineItems: readonly BackendPurchaseOrderLineResponse[];
}

export interface BackendCostPlanLineResponse {
  readonly id: string;
  readonly projectId: string;
  readonly organisationId: string;
  readonly milestoneId: string | null;
  readonly category: string;
  readonly subcategory: string;
  readonly currency: string;
  readonly plannedCostMinorUnits: MinorUnitsJson;
  readonly committedCostMinorUnits: MinorUnitsJson;
  readonly actualCostMinorUnits: MinorUnitsJson;
  readonly varianceMinorUnits: MinorUnitsJson;
  readonly notes: string | null;
  readonly createdByUserId: string;
  readonly rowVersion: number;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface BackendContractorExpenseResponse {
  readonly id: string;
  readonly projectId: string;
  readonly organisationId: string;
  readonly vendorId: string | null;
  readonly vendorName: string | null;
  readonly milestoneId: string | null;
  readonly costPlanLineId: string | null;
  readonly expenseDate: string;
  readonly category: string;
  readonly description: string;
  readonly currency: string;
  readonly amountMinorUnits: MinorUnitsJson;
  readonly paymentMode: string;
  readonly paidTo: string;
  readonly paymentReference: string | null;
  readonly fileUrl: string | null;
  readonly notes: string | null;
  readonly loggedByUserId: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface BackendMachineryRentalResponse {
  readonly id: string;
  readonly projectId: string;
  readonly organisationId: string;
  readonly vendorId: string | null;
  readonly vendorName: string | null;
  readonly milestoneId: string | null;
  readonly equipmentType: string;
  readonly equipmentCategory: string | null;
  readonly startDate: string;
  readonly endDate: string | null;
  readonly currency: string;
  readonly rateUnit: string;
  readonly dailyRateMinorUnits: MinorUnitsJson;
  readonly hourlyRateMinorUnits: MinorUnitsJson | null;
  readonly unitsUsed: number;
  readonly totalCostMinorUnits: MinorUnitsJson;
  readonly operatorIncluded: boolean;
  readonly status: string;
  readonly notes: string | null;
  readonly loggedByUserId: string;
  readonly rowVersion: number;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface BackendCostCategoryBreakdownItem {
  readonly category: string;
  readonly plannedCostMinorUnits: MinorUnitsJson;
  readonly committedCostMinorUnits: MinorUnitsJson;
  readonly actualCostMinorUnits: MinorUnitsJson;
  readonly varianceMinorUnits: MinorUnitsJson;
}

export interface BackendContractorCostingSummaryResponse {
  readonly projectId: string;
  readonly projectCode: string;
  readonly projectTitle: string;
  readonly organisationId: string;
  readonly currency: string;
  readonly baseContractValueMinorUnits: MinorUnitsJson;
  readonly approvedVariationsMinorUnits: MinorUnitsJson;
  readonly revisedContractValueMinorUnits: MinorUnitsJson;
  readonly totalClaimedMinorUnits: MinorUnitsJson;
  readonly ownerVerifiedPaidMinorUnits: MinorUnitsJson;
  readonly totalPlannedCostMinorUnits: MinorUnitsJson;
  readonly totalCommittedCostMinorUnits: MinorUnitsJson;
  readonly totalCostPlanActualMinorUnits: MinorUnitsJson;
  readonly totalIssuedPurchaseOrdersMinorUnits: MinorUnitsJson;
  readonly totalInternalExpensesMinorUnits: MinorUnitsJson;
  readonly totalMachineryRentalsMinorUnits: MinorUnitsJson;
  readonly totalActualCostMinorUnits: MinorUnitsJson;
  readonly plannedVarianceMinorUnits: MinorUnitsJson;
  readonly projectedTotalCostMinorUnits: MinorUnitsJson;
  readonly projectedMarginMinorUnits: MinorUnitsJson;
  readonly projectedMarginPct: number;
  readonly currentNetPositionMinorUnits: MinorUnitsJson;
  readonly costPlanLinesCount: number;
  readonly expensesCount: number;
  readonly machineryRentalsCount: number;
  readonly activeMachineryRentalsCount: number;
  readonly categoryBreakdown: readonly BackendCostCategoryBreakdownItem[];
  readonly generatedAtUtc: string;
}

export interface BackendDecisionOptionResponse {
  readonly id: string;
  readonly label: string;
  readonly brand: string | null;
  readonly specification: string | null;
  readonly imageUrl: string | null;
  readonly costDeltaMinorUnits: MinorUnitsJson;
  readonly currency: string;
  readonly leadTimeDays: number;
  readonly isRecommended: boolean;
  readonly sortOrder: number;
}

export interface BackendOwnerDecisionDetailResponse {
  readonly id: string;
  readonly projectId: string;
  readonly decisionCode: string;
  readonly title: string;
  readonly category: string;
  readonly description: string | null;
  readonly dueDate: string | null;
  readonly status: string;
  readonly selectedOptionId: string | null;
  readonly selectedByOwnerUserId: string | null;
  readonly selectedAt: string | null;
  readonly ownerNotes: string | null;
  readonly createdByUserId: string;
  readonly rowVersion: number;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly options: readonly BackendDecisionOptionResponse[];
}

export interface BackendAiBoqDraftLineItem {
  readonly sortOrder: number;
  readonly itemCode: string;
  readonly stage: string;
  readonly description: string;
  readonly unit: string;
  readonly quantity: number;
  readonly rateMinorUnits: MinorUnitsJson | null;
  readonly amountMinorUnits: MinorUnitsJson | null;
  readonly isUnpriced: boolean;
  readonly isOptional: boolean;
  readonly sourceNote: string;
  readonly isAiProposed: boolean;
}

export interface BackendAiVaultRateReference {
  readonly documentId: string;
  readonly documentTitle: string;
  readonly docType: string;
  readonly chunkId: string;
  readonly similarityScore: number;
  readonly excerpt: string;
}

export interface BackendAiBoqDraftResponse {
  readonly outputId: string;
  readonly featureCode: string;
  readonly orgId: string;
  readonly projectId: string | null;
  readonly tenderId: string | null;
  readonly currency: string;
  readonly bidStrategy: string;
  readonly recommendedDurationMonths: number;
  readonly estimatedDirectCostMinorUnits: MinorUnitsJson;
  readonly overheadMinorUnits: MinorUnitsJson;
  readonly projectedMarginMinorUnits: MinorUnitsJson;
  readonly totalEstimatedBidMinorUnits: MinorUnitsJson;
  readonly lineItems: readonly BackendAiBoqDraftLineItem[];
  readonly inclusions: readonly string[];
  readonly exclusions: readonly string[];
  readonly assumptions: readonly string[];
  readonly missingInformation: readonly string[];
  readonly vaultReferences: readonly BackendAiVaultRateReference[];
  readonly usedVaultFallbackEmbedding: boolean;
  readonly requiresPmReviewAndSubmission: boolean;
  readonly disclaimer: string;
  readonly totalTokens: number;
  readonly generatedAtUtc: string;
}

export interface BackendAiVoiceDraftDailyReport {
  readonly reportDate: string | null;
  readonly weatherSummary: string;
  readonly workSummary: string;
  readonly crewCount: number;
  readonly materialUsageNotes: string | null;
  readonly delayNotes: string | null;
  readonly safetyNotes: string | null;
  readonly evidencePhotos: readonly string[];
}

export interface BackendAiVoiceToDailyLogResponse {
  readonly outputId: string;
  readonly featureCode: string;
  readonly projectId: string;
  readonly detectedLocale: string;
  readonly originalTranscript: string;
  readonly weatherSummary: string;
  readonly manpowerSummary: string;
  readonly estimatedCrewCount: number;
  readonly workCompleted: string;
  readonly materialUsageNotes: string | null;
  readonly issuesAndBlockers: string | null;
  readonly safetyNotes: string | null;
  readonly monetaryValuesRedacted: boolean;
  readonly uncertainSpans: readonly string[];
  readonly draftDailyReport: BackendAiVoiceDraftDailyReport;
  readonly requiresHumanConfirmation: boolean;
  readonly disclaimer: string;
  readonly totalTokens: number;
  readonly generatedAtUtc: string;
}
