import type { ChatSenderRole } from './auth-identity.models';

export type MaterialRequestStatus =
  | 'PendingPMReview'
  | 'Approved'
  | 'OptionsCurated'
  | 'Rejected'
  | 'Ordered';

export interface MaterialRequest {
  id: string;
  projectId: string;
  taskId?: string | null;
  itemName: string;
  quantity: number;
  unit: string;
  requiredByDate: string;
  requestedByName: string;
  status: MaterialRequestStatus;
  notes?: string;
  createdAt: string;
}

export type PurchaseOrderStatus =
  | 'Draft'
  | 'Issued'
  | 'PartiallyReceived'
  | 'Received'
  | 'Disputed';

export interface PurchaseOrderLine {
  id: string;
  description: string;
  orderedQty: number;
  unit: string;
  unitPriceLkr: number;
}

export interface ExternalPurchaseOrder {
  id: string;
  projectId: string;
  poNumber: string;
  vendorId: string;
  vendorName: string;
  status: PurchaseOrderStatus;
  totalAmountLkr: number;
  lines: readonly PurchaseOrderLine[];
  issuedAt: string | null;
}

export interface GoodsReceiptNote {
  id: string;
  projectId: string;
  poId: string;
  deliveryNoteNo: string;
  acceptedQty: number;
  rejectedQty: number;
  damagedQty: number;
  photoUrl: string;
  notes: string;
  attestedByUserId: string;
  attestedByName: string;
  attestedRole: 'SiteSupervisor' | 'ContractorPM';
  pmDisputed: boolean;
  disputeResolutionNotes?: string;
  isPaymentDisbursed?: boolean;
  expenseId?: string | null;
  receivedAt: string;
}

export interface ContractorCostPlanLine {
  category: string;
  internalEstimateLkr: number;
  actualSpentLkr: number;
  committedPoLkr: number;
}

export interface ContractorExpense {
  id: string;
  projectId: string;
  milestoneId?: string | null;
  category: 'Materials' | 'Labor' | 'Equipment' | 'Overhead' | 'VendorInvoice';
  description: string;
  poId: string | null;
  vendorInvoiceNo: string | null;
  equipmentVendor?: string;
  rentalDays?: number;
  dailyRateLkr?: number;
  amountLkr: number;
  paidStatus: 'Committed' | 'PartiallyPaid' | 'PaidExternal';
  paymentRef: string | null;
  receiptFileName: string | null;
  date: string;
  isManualEntryOnly: true;
}

export type ClaimStatus =
  | 'Draft'
  | 'Submitted'
  | 'Approved'
  | 'Rejected'
  | 'ClarificationRequested'
  | 'PaidByOwner'
  | 'PaymentVerified'
  | 'Disputed';

export interface MilestoneClaim {
  id: string;
  projectId: string;
  milestoneId: string;
  milestoneTitle: string;
  claimCategory?: 'MilestoneProgress' | 'LabourDraw' | 'MaterialAdvance' | 'MachineryExtra';
  linkedAttendanceIds?: readonly string[];
  claimAmountLkr: number;
  plannedBaseCostLkr: number;
  variationExtraCostLkr: number;
  unforeseenExtraCostLkr: number;
  extraCostReason: string | null;
  supportingEvidenceTitle: string;
  evidenceFiles: readonly string[];
  status: ClaimStatus;
  ownerDecisionNotes?: string;
  receiptNumber?: string | null;
  submittedAt: string;
}

export interface ExternalPaymentRecord {
  id: string;
  projectId: string;
  claimId: string;
  amountSentLkr: number;
  dateSent: string;
  paymentMethod: string;
  referenceNumber: string;
  amountAcknowledgedLkr: number | null;
  acknowledgedAt: string | null;
  contractorAcknowledged: boolean;
  isDiscrepancy: boolean;
  disputeNotes?: string;
}

export type DocumentCategory =
  | 'Architectural'
  | 'Structural'
  | 'QS / BOQ'
  | 'MEP'
  | 'Contracts'
  | 'Agreement';

export interface DocumentRevisionItem {
  id: string;
  revision: string;
  fileName: string;
  fileUrl: string;
  uploadedByName: string;
  uploadedAt: string;
  techReviewerName: string | null;
  techReviewDate: string | null;
  techReviewOutcome: string | null;
  isPublishedToOwner: boolean;
  isSuperseded: boolean;
  isWithdrawn: boolean;
  requiresAcknowledgement: boolean;
  isAcknowledgedByOwner: boolean;
  acknowledgedAt: string | null;
}

export interface ProjectDocumentComment {
  id: string;
  authorRole: string;
  authorName: string;
  text: string;
  timestamp: string;
}

export interface ProjectDocument {
  id: string;
  projectId: string;
  title: string;
  category: DocumentCategory;
  revisions: readonly DocumentRevisionItem[];
  comments: readonly ProjectDocumentComment[];
}

export type VariationStatus =
  | 'Draft'
  | 'Assessed'
  | 'PendingOwnerApproval'
  | 'Approved'
  | 'Rejected'
  | 'ClarificationRequested'
  | 'Withdrawn';

export interface VariationLineItem {
  id: string;
  description: string;
  costDeltaLkr: number;
}

export interface VariationRequest {
  id: string;
  projectId: string;
  title: string;
  reason: string;
  costImpactLkr: number;
  daysImpact: number;
  status: VariationStatus;
  appliedToContract: boolean;
  lineItems: readonly VariationLineItem[];
  submittedAt: string;
}

export interface QualityInspection {
  id: string;
  projectId: string;
  milestoneId?: string | null;
  title: string;
  outcome: 'Pass' | 'Conditional' | 'Fail';
  findings: string;
  inspectedAt: string;
}

export type HandoverStatus = 'Draft' | 'Submitted' | 'ReturnedForCompletion' | 'Acknowledged';

export interface DigitalHandover {
  id: string;
  projectId: string;
  version: string;
  status: HandoverStatus;
  submissionDate: string | null;
  acknowledgedAt: string | null;
  returnReason: string | null;
  checklistItems: readonly string[];
  completedChecklist: readonly string[];
  warrantyDocuments: readonly string[];
  manualDocuments: readonly string[];
  asBuiltDocuments: readonly string[];
  outstandingDefects: readonly string[];
}

export type ChatChannel = 'OwnerContractor' | 'InternalTeam';

export interface ChatMessage {
  id: string;
  projectId: string;
  channel: ChatChannel;
  senderName: string;
  senderRole: ChatSenderRole;
  text: string;
  attachmentName?: string;
  linkedRecordType?: 'Quotation' | 'Document' | 'Progress' | 'Claim' | 'Variation' | 'Issue';
  linkedRecordId?: string;
  timestamp: string;
}

export interface AiVaultDocument {
  id: string;
  orgId: string;
  title: string;
  category: string;
  fileName: string;
  uploadedAt: string;
  indexStatus: 'Pending' | 'Indexed' | 'Failed';
}
