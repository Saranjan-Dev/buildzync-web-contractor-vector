import type { LocaleCode } from './common.models';
import type { Organisation, StaffInviteStatus } from './organisation.models';

export type ContractorPortalRole = 'ContractorPM' | 'SiteSupervisor' | 'SiteEngineer';

export type ChatSenderRole = 'Owner' | ContractorPortalRole;

export type UserAccountState =
  | 'Active'
  | 'PendingEmailVerification'
  | 'PendingInviteActivation'
  | 'Suspended'
  | 'Locked';

export type BusinessVerificationState =
  | 'Unverified'
  | 'UnderVerificationReview'
  | 'Verified'
  | 'MoreInfoRequested'
  | 'Rejected'
  | 'VerificationRevoked'
  | 'AppealSubmitted'
  | 'Expired';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
  accountCategory: ContractorPortalRole;
  accountState: UserAccountState;
  organisationId: string | null;
  organisationName: string | null;
  registeredAt: string;
  lastLoginAt: string | null;
  mfaEnabled: boolean;
  tokenVersion: number;
  preferredLocale: LocaleCode;
  avatarUrl: string | null;
  activeSessionCount: number;
  titleLabel: string;
  mustChangePassword?: boolean;
}

export interface AuthSessionTokens {
  accessToken: string;
  refreshToken: string;
  expiresAtUtc?: string;
}

export interface SignInRequest {
  email: string;
  password: string;
  rememberDevice?: boolean;
}

export interface ContractorRegistrationRequest {
  fullName: string;
  legalName: string;
  tradingName: string;
  businessRegNo: string;
  cidaGrade: string;
  email: string;
  phone?: string;
  password: string;
}

export interface RegistrationReceipt {
  userId: string;
  email: string;
  verificationRequired: boolean;
  otpExpiresInSeconds: number;
}

export interface OtpVerifyRequest {
  email: string;
  code: string;
}

export interface PasswordRecoveryStartRequest {
  email: string;
}

export interface PasswordRecoveryCompleteRequest {
  token: string;
  newPassword: string;
}

export interface ForcePasswordChangeRequest {
  currentPassword: string;
  newPassword: string;
}

export interface GoogleAttemptReceipt {
  attemptId: string;
  state: string;
  nonce: string;
  expiresAt: string;
  authorizationUrl: string;
}

export interface GoogleExchangeRequest {
  attemptId: string;
  state: string;
  clientPlatform: 'AngularContractor';
  proof: {
    proofType: 'AuthorizationCode';
    code: string;
    codeVerifier: string;
    redirectUri: string;
  };
}

export interface RefreshSessionRequest {
  refreshToken: string;
}

export interface StaffInviteValidationResult {
  token: string;
  valid: boolean;
  status: StaffInviteStatus | 'Invalid';
  orgName?: string;
  role?: 'SiteSupervisor' | 'SiteEngineer';
  inviteeEmail?: string;
  inviteeName?: string;
  assignedProjectCount?: number;
  expiresAt?: string;
  errorMessage?: string;
}

export interface SupervisorInviteAcceptRequest {
  token: string;
  fullName: string;
  phone?: string;
  password: string;
}

export interface AuthResult {
  accessToken: string;
  refreshToken: string;
  expiresAtUtc?: string;
  user: UserProfile;
  organisation?: Organisation | null;
  assignedProjectIds?: readonly string[];
}

export interface SessionInfo {
  id: string;
  device: string;
  ip: string;
  lastActiveAt: string;
  isCurrent: boolean;
}
