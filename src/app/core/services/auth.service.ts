import { Observable } from 'rxjs';
import type {
  AuthResult,
  CommandReceipt,
  ContractorRegistrationRequest,
  ForcePasswordChangeRequest,
  GoogleAttemptReceipt,
  GoogleExchangeRequest,
  OtpVerifyRequest,
  PasswordRecoveryCompleteRequest,
  PasswordRecoveryStartRequest,
  RefreshSessionRequest,
  RegistrationReceipt,
  SignInRequest,
  StaffInviteValidationResult,
  SupervisorInviteAcceptRequest,
} from '../../data/models';

/**
 * Injectable authentication contract aligned to BuildZync API v2.4.
 *
 * Swap `AuthStubService` for the .NET JWT `AuthApiService` in `app.config.ts`
 * with a single provider line change.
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

  /** POST /v1/auth/password/change */
  abstract completeForcePasswordChange(
    request: ForcePasswordChangeRequest,
  ): Observable<CommandReceipt>;

  /** GET /v1/auth/staff-invites/{token} */
  abstract validateStaffInvite(token: string): Observable<StaffInviteValidationResult>;

  /** POST /v1/auth/staff-invites/accept */
  abstract acceptStaffInvite(request: SupervisorInviteAcceptRequest): Observable<AuthResult>;

  /** POST /v1/auth/refresh */
  abstract refreshSession(request: RefreshSessionRequest): Observable<AuthResult>;

  /** POST /v1/auth/logout */
  abstract signOut(): Observable<CommandReceipt>;
}
