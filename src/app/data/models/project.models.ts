export type ProjectStatus =
  | 'DraftPrivate'
  | 'OwnerInvitationSent'
  | 'Tendering'
  | 'AwardPendingAgreement'
  | 'Active'
  | 'HandoverPending'
  | 'Completed'
  | 'OnHold'
  | 'Cancelled';

export type ProjectOriginType = 'OwnerOriginated' | 'ContractorOriginated';

export interface ProjectAttachment {
  id: string;
  name: string;
  type: 'image' | 'document';
  url: string;
  sizeLabel: string;
  isSharedWithContractors: boolean;
}

export interface ProjectStatusHistoryItem {
  id: string;
  projectId: string;
  oldStatus: ProjectStatus | 'New';
  newStatus: ProjectStatus;
  changedByRole: string;
  note: string;
  timestamp: string;
}

export interface Project {
  id: string;
  title: string;
  category: string;
  district: string;
  privateSiteAddress: string;
  unlockedSiteAddress?: string;
  sizeDescription: string;
  scopeSummary: string;
  ownerUserId: string | null;
  ownerName: string | null;
  awardedOrgId: string | null;
  awardedContractorName: string | null;
  originType: ProjectOriginType;
  ownerLinked: boolean;
  ownerBudgetLkr: number | null;
  isBudgetDisclosed: boolean;
  originalContractLkr: number | null;
  approvedContractLkr: number | null;
  requestedStartDate: string;
  targetCompletionDate: string;
  status: ProjectStatus;
  coverImageUrl: string;
  attachments: readonly ProjectAttachment[];
  scopeVersion: number;
  agreementVersion: number;
  reportedProgressPercent: number;
  acceptedProgressPercent: number;
  lastUpdatedAt: string;
  createdAt: string;
}

export interface PrivateOwnerInvite {
  id: string;
  projectId: string;
  projectTitle: string;
  orgId: string;
  orgName: string;
  invitedOwnerEmail: string;
  invitedOwnerName: string;
  sharedScopeNote: string;
  status: 'Pending' | 'Accepted' | 'Declined' | 'Expired' | 'Revoked';
  sentAt: string;
  expiresAt: string;
  respondedAt?: string;
}

export type ProjectWorkspaceTab =
  | 'planning'
  | 'siteops'
  | 'materials'
  | 'finance'
  | 'documents'
  | 'variations'
  | 'quality';

export type SupervisorWorkspaceTab =
  | 'tasks'
  | 'attendance'
  | 'reports'
  | 'receipts'
  | 'drawings'
  | 'chat';
