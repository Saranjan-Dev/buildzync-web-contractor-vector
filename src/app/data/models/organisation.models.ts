import type { BusinessVerificationState, UserAccountState } from './auth-identity.models';

export interface PortfolioBuildItem {
  id: string;
  title: string;
  category: string;
  year: string;
  size: string;
  imageUrl: string;
  description: string;
}

export interface VerifiedOwnerReview {
  id: string;
  author: string;
  project: string;
  rating: number;
  date: string;
  comment: string;
  isVerifiedOwner: boolean;
}

export interface Organisation {
  id: string;
  legalName: string;
  tradingName: string;
  businessRegNo: string;
  cidaGrade: string;
  ownerPmUserId: string;
  locationSummary: string;
  headOfficeAddress?: string;
  serviceCategories: readonly string[];
  serviceDistricts: readonly string[];
  experienceYears: number;
  onTimeRatePct: number;
  ratingAvg: number;
  reviewCount: number;
  bio: string;
  coverImageUrl?: string;
  completedBuildsCount?: number;
  portfolio: readonly PortfolioBuildItem[];
  verifiedReviews?: readonly VerifiedOwnerReview[];
  verificationState: BusinessVerificationState;
  verifiedScopeLabel: string;
  verificationExpiresAt: string | null;
}

export interface VerificationEvidenceFile {
  docType: string;
  fileName: string;
  sizeLabel: string;
}

export interface VerificationEvidenceVersion {
  version: number;
  uploadedAt: string;
  files: readonly VerificationEvidenceFile[];
}

export interface VerificationChecklistItem {
  code: string;
  label: string;
  checked: boolean;
  notes: string;
}

export interface VerificationDecisionRecord {
  id: string;
  evidenceVersion: number;
  decision: BusinessVerificationState;
  verifiedScope: string;
  expiresAt: string | null;
  reason: string;
  decidedByLabel: string;
  timestamp: string;
}

export interface VerificationSubmission {
  id: string;
  orgId: string;
  companyName: string;
  applicantName: string;
  applicantEmail: string;
  businessRegNo: string;
  cidaGrade: string;
  accountStateSnapshot: UserAccountState;
  verificationState: BusinessVerificationState;
  currentEvidenceVersion: number;
  evidenceHistory: readonly VerificationEvidenceVersion[];
  checklist: readonly VerificationChecklistItem[];
  decisionHistory: readonly VerificationDecisionRecord[];
  appealStatement?: string;
  submittedAt: string;
}

export type StaffInviteStatus = 'PendingInvite' | 'Accepted' | 'Revoked' | 'Expired';

export interface StaffInvitation {
  id: string;
  orgId: string;
  orgName: string;
  inviteeName: string;
  inviteeEmail: string;
  inviteePhone: string;
  role: 'SiteEngineer' | 'SiteSupervisor';
  assignedProjectIds: readonly string[];
  packageScope: string;
  canAttestReceipt: boolean;
  status: StaffInviteStatus;
  invitedByPmName: string;
  invitedAt: string;
  expiresAt: string;
}

export interface StaffAssignment {
  id: string;
  orgId: string;
  userId: string;
  userName: string;
  userEmail: string;
  role: 'SiteEngineer' | 'SiteSupervisor';
  projectId: string;
  projectTitle: string;
  packageScope: string;
  canAttestReceipt: boolean;
  canSubmitDailyReport: boolean;
  status: 'Active' | 'Revoked';
  assignedAt: string;
  revokedAt?: string;
  revokedReason?: string;
}

export interface ServiceCategory {
  id: string;
  slug: string;
  nameEn: string;
  nameTa: string;
  nameSi: string;
  status: 'Active' | 'Inactive';
}
