import type { LocaleCode } from './common.models';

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

export interface SupervisorInviteAcceptRequest {
  token: string;
  password: string;
}

export interface AuthResult {
  accessToken: string;
  refreshToken: string;
  expiresAtUtc?: string;
  user: UserProfile;
  assignedProjectIds?: readonly string[];
}

export interface SessionInfo {
  id: string;
  device: string;
  ip: string;
  lastActiveAt: string;
  isCurrent: boolean;
}
