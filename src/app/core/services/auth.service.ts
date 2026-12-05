import { Observable } from 'rxjs';
import type {
  AuthResult,
  CommandReceipt,
  ContractorRegistrationRequest,
  ForcePasswordChangeRequest,
  GoogleAttemptReceipt,
  GoogleExchangeRequest,
  LocaleCode,
  OtpVerifyRequest,
  PasswordRecoveryCompleteRequest,
  PasswordRecoveryStartRequest,
  RefreshSessionRequest,
  RegistrationReceipt,
  SignInRequest,
  StaffInviteValidationResult,
  SupervisorInviteAcceptRequest,
  UserProfile,
} from '../../data/models';

export interface UpdateCurrentUserPayload {
  readonly fullName?: string;
  readonly phone?: string;
  readonly address?: string;
  readonly preferredLocale?: LocaleCode;
  readonly profilePhotoUrl?: string;
}

/**
 * Injectable authentication contract aligned to BuildZync API v2.4.
 */
export abstract class AuthService {
  /** POST /v1/auth/login */
  abstract signIn(request: SignInRequest): Observable<AuthResult>;

  /** POST /v1/auth/contractor/register */
  abstract registerContractor(
    request: ContractorRegistrationRequest,
  ): Observable<RegistrationReceipt>;

  /** POST /v1/auth/otp/verify */
  abstract verifyEmailOtp(request: OtpVerifyRequest): Observable<AuthResult>;

  /** POST /v1/auth/otp/resend */
  abstract resendEmailOtp(email: string): Observable<CommandReceipt>;

  /** POST /v1/auth/google/attempts */
  abstract startGoogleSignIn(returnRoute?: string): Observable<GoogleAttemptReceipt>;

  /** POST /v1/auth/google/exchange */
  abstract completeGoogleSignIn(request: GoogleExchangeRequest): Observable<AuthResult>;

  /** POST /v1/auth/recovery/start */
  abstract startPasswordRecovery(
    request: PasswordRecoveryStartRequest,
  ): Observable<CommandReceipt>;

  /** POST /v1/auth/recovery/complete */
  abstract completePasswordRecovery(
    request: PasswordRecoveryCompleteRequest,
  ): Observable<CommandReceipt>;

  /** POST /v1/auth/change-password */
  abstract completeForcePasswordChange(
    request: ForcePasswordChangeRequest,
  ): Observable<CommandReceipt>;

  /** GET /v1/auth/me */
  abstract getCurrentUser(): Observable<UserProfile>;

  /** PATCH /v1/auth/me */
  abstract updateCurrentUser(payload: UpdateCurrentUserPayload): Observable<UserProfile>;

  /** Hydrate session state from stored token on app startup. */
  abstract hydrateSession(): Observable<UserProfile | null>;

  /** Validate staff invite token before acceptance. */
  abstract validateStaffInvite(token: string): Observable<StaffInviteValidationResult>;

  /** POST /v1/auth/supervisor-invitations/accept */
  abstract acceptStaffInvite(request: SupervisorInviteAcceptRequest): Observable<AuthResult>;

  /** POST /v1/auth/refresh */
  abstract refreshSession(request: RefreshSessionRequest): Observable<AuthResult>;

  /** POST /v1/auth/logout */
  abstract signOut(): Observable<CommandReceipt>;
}
