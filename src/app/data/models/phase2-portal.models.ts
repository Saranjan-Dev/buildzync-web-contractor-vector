/* ==========================================================================
   Phase-2 Domain Models: Procurement, Internal Costing, Owner Finish Decisions,
   and Contractor Execution AI (BOQ Drafter & Voice-to-Daily-Log)
   ========================================================================== */

// ---------------- Procurement ----------------

export interface ProcurementVendor {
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

export interface CreateVendorPayload {
  readonly name: string;
  readonly phone: string;
  readonly category: string;
  readonly contactPerson?: string;
  readonly email?: string;
  readonly address?: string;
  readonly taxRegNo?: string;
  readonly notes?: string;
}

export interface UpdateVendorPayload {
  readonly name?: string;
  readonly contactPerson?: string;
  readonly phone?: string;
  readonly email?: string;
  readonly category?: string;
  readonly address?: string;
  readonly taxRegNo?: string;
  readonly notes?: string;
  readonly isActive?: boolean;
  readonly expectedRowVersion?: number;
}

export type LiveMaterialRequestStatus =
  | 'Pending'
  | 'Approved'
  | 'Rejected'
  | 'Ordered'
  | 'Cancelled';

export interface ProjectMaterialRequest {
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
  readonly status: LiveMaterialRequestStatus;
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

export interface CreateMaterialRequestPayload {
  readonly materialName: string;
  readonly quantity: number;
  readonly unit: string;
  readonly specification?: string;
  readonly needByDate?: string;
  readonly taskId?: string;
  readonly linkedDecisionId?: string;
  readonly notes?: string;
}

export interface ApproveMaterialRequestPayload {
  readonly reviewNotes?: string;
  readonly expectedRowVersion?: number;
}

export interface RejectMaterialRequestPayload {
  readonly rejectionReason: string;
  readonly expectedRowVersion?: number;
}

export type LivePurchaseOrderStatus =
  | 'Draft'
  | 'Issued'
  | 'PartiallyDelivered'
  | 'Delivered'
  | 'Cancelled';

export interface ProcurementPurchaseOrderLine {
  readonly id: string;
  readonly description: string;
  readonly unit: string;
  readonly quantity: number;
  readonly deliveredQuantity: number;
  readonly unitPriceLkr: number;
  readonly lineTotalLkr: number;
  readonly sortOrder: number;
}

export interface ProcurementPurchaseOrder {
  readonly id: string;
  readonly projectId: string;
  readonly organisationId: string;
  readonly vendorId: string;
  readonly vendorName: string;
  readonly materialRequestId: string | null;
  readonly poNumber: string;
  readonly status: LivePurchaseOrderStatus;
  readonly currency: string;
  readonly subtotalLkr: number;
  readonly taxLkr: number;
  readonly totalLkr: number;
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
  readonly lineItems: readonly ProcurementPurchaseOrderLine[];
}

export interface CreatePurchaseOrderLinePayload {
  readonly description: string;
  readonly unit: string;
  readonly quantity: number;
  readonly unitPriceLkr: number;
}

export interface CreatePurchaseOrderPayload {
  readonly vendorId: string;
  readonly materialRequestId?: string;
  readonly expectedDeliveryDate?: string;
  readonly deliveryAddress?: string;
  readonly notes?: string;
  readonly taxLkr: number;
  readonly lineItems: readonly CreatePurchaseOrderLinePayload[];
}

export interface UpdatePurchaseOrderStatusPayload {
  readonly status: LivePurchaseOrderStatus;
  readonly reason?: string;
  readonly expectedRowVersion?: number;
}

// ---------------- Internal Contractor Costing ----------------

export interface CostPlanItem {
  readonly id: string;
  readonly projectId: string;
  readonly organisationId: string;
  readonly milestoneId: string | null;
  readonly category: string;
  readonly subcategory: string;
  readonly currency: string;
  readonly plannedCostLkr: number;
  readonly committedCostLkr: number;
  readonly actualCostLkr: number;
  readonly varianceLkr: number;
  readonly notes: string | null;
  readonly createdByUserId: string;
  readonly rowVersion: number;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface CreateCostPlanItemPayload {
  readonly category: string;
  readonly subcategory: string;
  readonly milestoneId?: string;
  readonly plannedCostLkr: number;
  readonly committedCostLkr: number;
  readonly actualCostLkr: number;
  readonly notes?: string;
}

export interface UpdateCostPlanItemPayload {
  readonly category?: string;
  readonly subcategory?: string;
  readonly milestoneId?: string;
  readonly plannedCostLkr?: number;
  readonly committedCostLkr?: number;
  readonly actualCostLkr?: number;
  readonly notes?: string;
  readonly expectedRowVersion?: number;
}

export type ContractorExpensePaymentMode =
  | 'PettyCash'
  | 'CorporateCard'
  | 'DirectBankTransfer'
  | 'Cheque';

export interface InternalContractorExpense {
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
  readonly amountLkr: number;
  readonly paymentMode: ContractorExpensePaymentMode;
  readonly paidTo: string;
  readonly paymentReference: string | null;
  readonly fileUrl: string | null;
  readonly notes: string | null;
  readonly loggedByUserId: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface CreateExpensePayload {
  readonly category: string;
  readonly description: string;
  readonly amountLkr: number;
  readonly expenseDate?: string;
  readonly paymentMode: ContractorExpensePaymentMode;
  readonly vendorId?: string;
  readonly paidTo?: string;
  readonly paymentReference?: string;
  readonly fileUrl?: string;
  readonly milestoneId?: string;
  readonly costPlanLineId?: string;
  readonly notes?: string;
}

export type MachineryRateUnit = 'Daily' | 'Hourly';

export type MachineryRentalStatus =
  | 'Active'
  | 'Returned'
  | 'Demobilised'
  | 'MaintenanceStandstill'
  | 'Cancelled';

export interface MachineryRentalItem {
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
  readonly rateUnit: MachineryRateUnit;
  readonly dailyRateLkr: number;
  readonly hourlyRateLkr: number | null;
  readonly unitsUsed: number;
  readonly totalCostLkr: number;
  readonly operatorIncluded: boolean;
  readonly status: MachineryRentalStatus;
  readonly notes: string | null;
  readonly loggedByUserId: string;
  readonly rowVersion: number;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface CreateMachineryRentalPayload {
  readonly equipmentType: string;
  readonly equipmentCategory?: string;
  readonly vendorId?: string;
  readonly vendorName?: string;
  readonly milestoneId?: string;
  readonly rateUnit: MachineryRateUnit;
  readonly dailyRateLkr: number;
  readonly hourlyRateLkr?: number;
  readonly startDate: string;
  readonly endDate?: string;
  readonly unitsUsed?: number;
  readonly operatorIncluded: boolean;
  readonly status?: MachineryRentalStatus;
  readonly notes?: string;
}

export interface UpdateMachineryRentalPayload {
  readonly equipmentType?: string;
  readonly equipmentCategory?: string;
  readonly vendorId?: string;
  readonly vendorName?: string;
  readonly milestoneId?: string;
  readonly rateUnit?: MachineryRateUnit;
  readonly dailyRateLkr?: number;
  readonly hourlyRateLkr?: number;
  readonly startDate?: string;
  readonly endDate?: string;
  readonly unitsUsed?: number;
  readonly operatorIncluded?: boolean;
  readonly status?: MachineryRentalStatus;
  readonly notes?: string;
  readonly expectedRowVersion?: number;
}

export interface CostCategoryBreakdown {
  readonly category: string;
  readonly plannedCostLkr: number;
  readonly committedCostLkr: number;
  readonly actualCostLkr: number;
  readonly varianceLkr: number;
}

export interface ContractorCostingSummary {
  readonly projectId: string;
  readonly projectCode: string;
  readonly projectTitle: string;
  readonly organisationId: string;
  readonly currency: string;
  readonly baseContractValueLkr: number;
  readonly approvedVariationsLkr: number;
  readonly revisedContractValueLkr: number;
  readonly totalClaimedLkr: number;
  readonly ownerVerifiedPaidLkr: number;
  readonly totalPlannedCostLkr: number;
  readonly totalCommittedCostLkr: number;
  readonly totalCostPlanActualLkr: number;
  readonly totalIssuedPurchaseOrdersLkr: number;
  readonly totalInternalExpensesLkr: number;
  readonly totalMachineryRentalsLkr: number;
  readonly totalActualCostLkr: number;
  readonly plannedVarianceLkr: number;
  readonly projectedTotalCostLkr: number;
  readonly projectedMarginLkr: number;
  readonly projectedMarginPct: number;
  readonly currentNetPositionLkr: number;
  readonly costPlanLinesCount: number;
  readonly expensesCount: number;
  readonly machineryRentalsCount: number;
  readonly activeMachineryRentalsCount: number;
  readonly categoryBreakdown: readonly CostCategoryBreakdown[];
  readonly generatedAtUtc: string;
}

// ---------------- Owner Finish Decisions ----------------

export type OwnerFinishDecisionStatus =
  | 'PendingOwnerSelection'
  | 'Selected'
  | 'ClarificationRequested'
  | 'Rejected'
  | 'Cancelled';

export interface OwnerFinishDecisionOption {
  readonly id: string;
  readonly label: string;
  readonly brand: string | null;
  readonly specification: string | null;
  readonly imageUrl: string | null;
  readonly costDeltaLkr: number;
  readonly currency: string;
  readonly leadTimeDays: number;
  readonly isRecommended: boolean;
  readonly sortOrder: number;
}

export interface OwnerFinishDecision {
  readonly id: string;
  readonly projectId: string;
  readonly decisionCode: string;
  readonly title: string;
  readonly category: string;
  readonly description: string | null;
  readonly dueDate: string | null;
  readonly status: OwnerFinishDecisionStatus;
  readonly selectedOptionId: string | null;
  readonly selectedByOwnerUserId: string | null;
  readonly selectedAt: string | null;
  readonly ownerNotes: string | null;
  readonly createdByUserId: string;
  readonly rowVersion: number;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly options: readonly OwnerFinishDecisionOption[];
}

export interface CreateOwnerDecisionOptionPayload {
  readonly label: string;
  readonly brand?: string;
  readonly specification?: string;
  readonly imageUrl?: string;
  readonly costDeltaLkr: number;
  readonly leadTimeDays: number;
  readonly isRecommended: boolean;
}

export interface CreateOwnerFinishDecisionPayload {
  readonly title: string;
  readonly category: string;
  readonly description?: string;
  readonly dueDate?: string;
  readonly options: readonly CreateOwnerDecisionOptionPayload[];
}

// ---------------- Contractor Execution AI ----------------

export interface AiBoqDraftInput {
  readonly projectId?: string;
  readonly tenderId?: string;
  readonly projectTitle?: string;
  readonly projectType?: 'Residential' | 'Commercial' | 'Industrial' | 'Villa' | 'Renovation';
  readonly district?: string;
  readonly areaSqFt?: number;
  readonly scopeText?: string;
  readonly finishTier: string;
  readonly bidStrategy: string;
  readonly overheadPct: number;
  readonly targetMarginPct: number;
  readonly markUnclearFixturesUnpriced: boolean;
  readonly useCompanyAiVault: boolean;
}

export interface AiBoqDraftLine {
  readonly sortOrder: number;
  readonly itemCode: string;
  readonly stage: string;
  readonly description: string;
  readonly unit: string;
  readonly quantity: number;
  readonly rateLkr: number | null;
  readonly amountLkr: number | null;
  readonly isUnpriced: boolean;
  readonly isOptional: boolean;
  readonly sourceNote: string;
  readonly isAiProposed: boolean;
}

export interface AiVaultRateRef {
  readonly documentId: string;
  readonly documentTitle: string;
  readonly docType: string;
  readonly chunkId: string;
  readonly similarityScore: number;
  readonly excerpt: string;
}

export interface AiBoqDraftResult {
  readonly outputId: string;
  readonly featureCode: string;
  readonly orgId: string;
  readonly projectId: string | null;
  readonly tenderId: string | null;
  readonly currency: string;
  readonly bidStrategy: string;
  readonly recommendedDurationMonths: number;
  readonly estimatedDirectCostLkr: number;
  readonly overheadLkr: number;
  readonly projectedMarginLkr: number;
  readonly totalEstimatedBidLkr: number;
  readonly lineItems: readonly AiBoqDraftLine[];
  readonly inclusions: readonly string[];
  readonly exclusions: readonly string[];
  readonly assumptions: readonly string[];
  readonly missingInformation: readonly string[];
  readonly vaultReferences: readonly AiVaultRateRef[];
  readonly usedVaultFallbackEmbedding: boolean;
  readonly requiresPmReviewAndSubmission: boolean;
  readonly disclaimer: string;
  readonly totalTokens: number;
  readonly generatedAtUtc: string;
}

export interface AiVoiceToDailyLogInput {
  readonly transcriptText?: string;
  readonly audioFileUrl?: string;
  readonly audioDurationSeconds?: number;
  readonly localeHint?: string;
  readonly reportDate?: string;
  readonly voiceConsentGranted: boolean;
  readonly evidencePhotos?: readonly string[];
}

export interface AiVoiceToDailyLogDraft {
  readonly reportDate: string | null;
  readonly weatherSummary: string;
  readonly workSummary: string;
  readonly crewCount: number;
  readonly materialUsageNotes: string | null;
  readonly delayNotes: string | null;
  readonly safetyNotes: string | null;
  readonly evidencePhotos: readonly string[];
}

export interface AiVoiceToDailyLogResult {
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
  readonly draftDailyReport: AiVoiceToDailyLogDraft;
  readonly requiresHumanConfirmation: boolean;
  readonly disclaimer: string;
  readonly totalTokens: number;
  readonly generatedAtUtc: string;
}
