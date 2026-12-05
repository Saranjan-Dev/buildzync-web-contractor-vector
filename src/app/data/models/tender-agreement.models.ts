export type InvitationStatus =
  | 'PendingResponse'
  | 'Accepted'
  | 'Declined'
  | 'Expired'
  | 'Cancelled';

export interface TenderAddendumNote {
  version: number;
  note: string;
  issuedAt: string;
}

export interface TenderInvitation {
  id: string;
  projectId: string;
  projectTitle: string;
  projectDistrict: string;
  projectCategory: string;
  contractorOrgId: string;
  contractorName: string;
  isDirectRequest: boolean;
  scopeVersion: number;
  acknowledgedScopeVersion: number;
  submissionWindowDays: number;
  acceptanceValidityDays: number;
  sentAt: string;
  expiresAt: string;
  awardClosesAt: string;
  status: InvitationStatus;
  ownerBudgetDisclosedLkr: number | null;
  addendumNotes: readonly TenderAddendumNote[];
  declineReason?: string;
  cancelReason?: string;
}

export interface QuotationLineItem {
  id: string;
  title: string;
  description: string;
  /** Strictly null when unpriced; NEVER coerce unpriced items to 0. */
  amountLkr: number | null;
}

export interface QuotationClarification {
  id: string;
  senderRole: 'Owner' | 'ContractorPM';
  senderName: string;
  message: string;
  attachmentName?: string;
  scopeVersion: number;
  timestamp: string;
}

export type QuotationStatus =
  | 'Draft'
  | 'Submitted'
  | 'Revised'
  | 'Superseded'
  | 'Withdrawn'
  | 'Selected'
  | 'NotSelected'
  | 'Expired';

export interface Quotation {
  id: string;
  projectId: string;
  invitationId: string;
  contractorOrgId: string;
  contractorName: string;
  version: number;
  scopeVersion: number;
  totalAmountLkr: number;
  durationDays: number;
  validityDays: number;
  status: QuotationStatus;
  lineItems: readonly QuotationLineItem[];
  inclusions: readonly string[];
  exclusions: readonly string[];
  clarifications: readonly QuotationClarification[];
  submittedAt: string | null;
  updatedAt: string;
}

export type AgreementStatus =
  | 'Draft'
  | 'PendingContractorConfirmation'
  | 'PendingOwnerConfirmation'
  | 'ContractorConfirmed'
  | 'OwnerConfirmed'
  | 'DualConfirmed'
  | 'ReturnedForAmendment'
  | 'Superseded';

export interface Agreement {
  id: string;
  projectId: string;
  quotationId: string;
  version: number;
  originalAgreedContractLkr: number;
  durationDays: number;
  status: AgreementStatus;
  contractorConfirmedAt: string | null;
  ownerConfirmedAt: string | null;
  returnReason?: string | null;
  documentUrl?: string | null;
}
