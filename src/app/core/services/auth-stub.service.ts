import { Injectable, inject } from '@angular/core';
import { Observable, delay, of, throwError } from 'rxjs';
import type {
  AuthResult,
  CommandReceipt,
  ContractorRegistrationRequest,
  ForcePasswordChangeRequest,
  GoogleAttemptReceipt,
  GoogleExchangeRequest,
  Organisation,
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
import { ApiError } from '../http/api-error';
import { AuthSessionService } from './auth-session.service';
import { AuthService } from './auth.service';

const STUB_DELAY_MS = 280;

/**
 * Temporary swappable stub implementation of `AuthService`.
 * Aligned to BuildZync API v2.4 DTOs for frontend development prior to
 * connecting the .NET JWT backend.
 */
@Injectable()
export class AuthStubService extends AuthService {
  private readonly session = inject(AuthSessionService);
  private pendingRegistration: ContractorRegistrationRequest | null = null;

  override signIn(request: SignInRequest): Observable<AuthResult> {
    const email = request.email.trim().toLowerCase();
    if (!email || !request.password) {
      return throwError(
        () =>
          new ApiError('Work email and password are required.', 400, {
            title: 'Invalid Credentials',
            status: 400,
            detail: 'Work email and password are required.',
          }),
      );
    }

    const nowIso = new Date().toISOString();
    const isSupervisor = email.includes('supervisor') || email.includes('site.');
    const role = isSupervisor ? 'SiteSupervisor' : 'ContractorPM';
    const userId = `usr_${Date.now()}`;
    const orgId = `org_${Date.now()}`;

    const user: UserProfile = {
      id: userId,
      email,
      fullName: this.deriveDisplayName(email),
      accountCategory: role,
      accountState: 'Active',
      organisationId: orgId,
      organisationName: this.pendingRegistration?.tradingName || 'BuildZync Contracting Firm',
      registeredAt: nowIso,
      lastLoginAt: nowIso,
      mfaEnabled: false,
      tokenVersion: 1,
      preferredLocale: this.session.preferredLocale(),
      avatarUrl: null,
      activeSessionCount: 1,
      titleLabel: role === 'ContractorPM' ? 'Project Manager' : 'Site Supervisor',
      mustChangePassword: false,
    };

    const organisation: Organisation = {
      id: orgId,
      legalName: this.pendingRegistration?.legalName || 'BuildZync Contracting (Pvt) Ltd',
      tradingName: this.pendingRegistration?.tradingName || 'BuildZync Contracting Firm',
      businessRegNo: this.pendingRegistration?.businessRegNo || '',
      cidaGrade: this.pendingRegistration?.cidaGrade || 'C4',
      ownerPmUserId: userId,
      locationSummary: 'Colombo, Sri Lanka',
      headOfficeAddress: '',
      serviceCategories: ['Residential', 'Commercial'],
      serviceDistricts: ['Colombo'],
      experienceYears: 5,
      onTimeRatePct: 0,
      ratingAvg: 0,
      reviewCount: 0,
      bio: '',
      portfolio: [],
      verificationState: 'Verified',
      verifiedScopeLabel: 'Business Registration & CIDA Grade Documented',
      verificationExpiresAt: null,
    };

    const result: AuthResult = {
      accessToken: `stub_jwt_access_${userId}`,
      refreshToken: `stub_jwt_refresh_${userId}`,
      expiresAtUtc: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      user,
      organisation,
      assignedProjectIds: isSupervisor ? ['prj_kandy_villa_01', 'prj_colombo_hub_02'] : [],
    };

    this.session.applyAuthResult(result);
    return of(result).pipe(delay(STUB_DELAY_MS));
  }

  override registerContractor(
    request: ContractorRegistrationRequest,
  ): Observable<RegistrationReceipt> {
    if (!request.email.trim() || !request.legalName.trim() || !request.password) {
      return throwError(
        () =>
          new ApiError('Legal firm name, work email, and password are required.', 400, {
            title: 'Validation Error',
            status: 400,
            detail: 'Legal firm name, work email, and password are required.',
          }),
      );
    }

    this.pendingRegistration = { ...request };

    const receipt: RegistrationReceipt = {
      userId: `usr_reg_${Date.now()}`,
      email: request.email.trim().toLowerCase(),
      verificationRequired: true,
      otpExpiresInSeconds: 300,
    };

    return of(receipt).pipe(delay(STUB_DELAY_MS));
  }

  override verifyEmailOtp(request: OtpVerifyRequest): Observable<AuthResult> {
    if (!/^\d{6}$/.test(request.code.trim())) {
      return throwError(
        () =>
          new ApiError('Enter a valid 6-digit verification code sent to your email.', 400, {
            title: 'Invalid Verification Code',
            status: 400,
            detail: 'Enter a valid 6-digit verification code sent to your email.',
          }),
      );
    }

    const reg = this.pendingRegistration;
    const nowIso = new Date().toISOString();
    const userId = `usr_${Date.now()}`;
    const orgId = `org_${Date.now()}`;
    const email = (reg?.email || request.email).trim().toLowerCase();

    const user: UserProfile = {
      id: userId,
      email,
      fullName: reg?.fullName || this.deriveDisplayName(email),
      phone: reg?.phone,
      accountCategory: 'ContractorPM',
      accountState: 'Active',
      organisationId: orgId,
      organisationName: reg?.tradingName || reg?.legalName || 'New Contracting Firm',
      registeredAt: nowIso,
      lastLoginAt: nowIso,
      mfaEnabled: false,
      tokenVersion: 1,
      preferredLocale: this.session.preferredLocale(),
      avatarUrl: null,
      activeSessionCount: 1,
      titleLabel: 'Project Manager',
      mustChangePassword: false,
    };

    // Per AUTH-02: Fresh contractor registration starts as Unverified until documents are reviewed.
    const organisation: Organisation = {
      id: orgId,
      legalName: reg?.legalName || 'New Contracting Firm (Pvt) Ltd',
      tradingName: reg?.tradingName || reg?.legalName || 'New Contracting Firm',
      businessRegNo: reg?.businessRegNo || '',
      cidaGrade: reg?.cidaGrade || 'C5',
      ownerPmUserId: userId,
      locationSummary: '',
      headOfficeAddress: '',
      serviceCategories: [],
      serviceDistricts: [],
      experienceYears: 0,
      onTimeRatePct: 0,
      ratingAvg: 0,
      reviewCount: 0,
      bio: '',
      portfolio: [],
      verificationState: 'Unverified',
      verifiedScopeLabel: 'Pending Document Submission',
      verificationExpiresAt: null,
    };

    const result: AuthResult = {
      accessToken: `stub_jwt_access_${userId}`,
      refreshToken: `stub_jwt_refresh_${userId}`,
      expiresAtUtc: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      user,
      organisation,
      assignedProjectIds: [],
    };

    this.session.applyAuthResult(result);
    return of(result).pipe(delay(STUB_DELAY_MS));
  }

  override resendEmailOtp(email: string): Observable<CommandReceipt> {
    return of<CommandReceipt>({
      status: 'Sent',
      message: `Verification code resent to ${email.trim().toLowerCase()}.`,
      timestampUtc: new Date().toISOString(),
    }).pipe(delay(STUB_DELAY_MS));
  }

  override startGoogleSignIn(_returnRoute?: string): Observable<GoogleAttemptReceipt> {
    return throwError(
      () =>
        new ApiError(
          'Google Sign-In requires the .NET OIDC backend (/v1/auth/google/attempts). Use email sign-in while running against the stub service.',
          501,
          {
            title: 'Google OIDC Backend Required',
            status: 501,
            detail:
              'Google Sign-In requires the .NET OIDC backend (/v1/auth/google/attempts). Use email sign-in while running against the stub service.',
          },
        ),
    );
  }

  override completeGoogleSignIn(_request: GoogleExchangeRequest): Observable<AuthResult> {
    return throwError(
      () =>
        new ApiError(
          'Google OIDC exchange requires the .NET backend (/v1/auth/google/exchange).',
          501,
          {
            title: 'Google OIDC Backend Required',
            status: 501,
            detail: 'Google OIDC exchange requires the .NET backend (/v1/auth/google/exchange).',
          },
        ),
    );
  }

  override startPasswordRecovery(
    request: PasswordRecoveryStartRequest,
  ): Observable<CommandReceipt> {
    return of<CommandReceipt>({
      status: 'Accepted',
      message: `If an account exists for ${request.email.trim().toLowerCase()}, password recovery instructions have been dispatched.`,
      timestampUtc: new Date().toISOString(),
    }).pipe(delay(STUB_DELAY_MS));
  }

  override completePasswordRecovery(
    _request: PasswordRecoveryCompleteRequest,
  ): Observable<CommandReceipt> {
    return of<CommandReceipt>({
      status: 'Success',
      message: 'Your password has been updated. You may now sign in.',
      timestampUtc: new Date().toISOString(),
    }).pipe(delay(STUB_DELAY_MS));
  }

  override completeForcePasswordChange(
    request: ForcePasswordChangeRequest,
  ): Observable<CommandReceipt> {
    if (!request.currentPassword || request.newPassword.length < 8) {
      return throwError(
        () =>
          new ApiError('New password must be at least 8 characters.', 400, {
            title: 'Weak Password',
            status: 400,
            detail: 'New password must be at least 8 characters.',
          }),
      );
    }

    const current = this.session.currentUser();
    if (current) {
      this.session.setUser({
        ...current,
        mustChangePassword: false,
        tokenVersion: current.tokenVersion + 1,
      });
    }

    return of<CommandReceipt>({
      status: 'Success',
      message: 'Password updated successfully.',
      timestampUtc: new Date().toISOString(),
    }).pipe(delay(STUB_DELAY_MS));
  }

  override validateStaffInvite(token: string): Observable<StaffInviteValidationResult> {
    const trimmed = token.trim();
    if (!trimmed || trimmed.length < 6 || trimmed.toLowerCase().includes('invalid')) {
      return of<StaffInviteValidationResult>({
        token: trimmed,
        valid: false,
        status: 'Invalid',
        errorMessage: 'This staff invitation link is invalid or could not be found.',
      }).pipe(delay(STUB_DELAY_MS));
    }

    if (trimmed.toLowerCase().includes('expired')) {
      return of<StaffInviteValidationResult>({
        token: trimmed,
        valid: false,
        status: 'Expired',
        errorMessage: 'This invitation link has expired. Ask your Project Manager for a new invite.',
      }).pipe(delay(STUB_DELAY_MS));
    }

    if (trimmed.toLowerCase().includes('used') || trimmed.toLowerCase().includes('accepted')) {
      return of<StaffInviteValidationResult>({
        token: trimmed,
        valid: false,
        status: 'Accepted',
        errorMessage: 'This invitation has already been activated. Sign in with your credentials.',
      }).pipe(delay(STUB_DELAY_MS));
    }

    return of<StaffInviteValidationResult>({
      token: trimmed,
      valid: true,
      status: 'PendingInvite',
      orgName: 'Invited Contracting Organisation',
      role: 'SiteSupervisor',
      inviteeEmail: 'supervisor@contractor-firm.lk',
      assignedProjectCount: 1,
      expiresAt: new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString(),
    }).pipe(delay(STUB_DELAY_MS));
  }

  override acceptStaffInvite(request: SupervisorInviteAcceptRequest): Observable<AuthResult> {
    if (!request.token.trim() || !request.fullName.trim() || request.password.length < 8) {
      return throwError(
        () =>
          new ApiError('Full name and a permanent password (8+ characters) are required.', 400, {
            title: 'Invalid Onboarding Details',
            status: 400,
            detail: 'Full name and a permanent password (8+ characters) are required.',
          }),
      );
    }

    const nowIso = new Date().toISOString();
    const userId = `usr_sup_${Date.now()}`;
    const orgId = `org_inv_${Date.now()}`;

    const user: UserProfile = {
      id: userId,
      email: 'supervisor@contractor-firm.lk',
      fullName: request.fullName.trim(),
      phone: request.phone?.trim(),
      accountCategory: 'SiteSupervisor',
      accountState: 'Active',
      organisationId: orgId,
      organisationName: 'Invited Contracting Organisation',
      registeredAt: nowIso,
      lastLoginAt: nowIso,
      mfaEnabled: false,
      tokenVersion: 1,
      preferredLocale: this.session.preferredLocale(),
      avatarUrl: null,
      activeSessionCount: 1,
      titleLabel: 'Site Supervisor',
      mustChangePassword: false,
    };

    const organisation: Organisation = {
      id: orgId,
      legalName: 'Invited Contracting Organisation (Pvt) Ltd',
      tradingName: 'Invited Contracting Organisation',
      businessRegNo: '',
      cidaGrade: 'C4',
      ownerPmUserId: 'pm_owner',
      locationSummary: 'Sri Lanka',
      serviceCategories: [],
      serviceDistricts: [],
      experienceYears: 0,
      onTimeRatePct: 0,
      ratingAvg: 0,
      reviewCount: 0,
      bio: '',
      portfolio: [],
      verificationState: 'Verified',
      verifiedScopeLabel: 'Verified Organisation',
      verificationExpiresAt: null,
    };

    const result: AuthResult = {
      accessToken: `stub_jwt_access_${userId}`,
      refreshToken: `stub_jwt_refresh_${userId}`,
      expiresAtUtc: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      user,
      organisation,
      assignedProjectIds: ['prj_kandy_villa_01', 'prj_colombo_hub_02'],
    };

    this.session.applyAuthResult(result);
    return of(result).pipe(delay(STUB_DELAY_MS));
  }

  override refreshSession(request: RefreshSessionRequest): Observable<AuthResult> {
    const user = this.session.currentUser();
    if (!request.refreshToken || !user) {
      return throwError(
        () =>
          new ApiError('Your session has expired. Please sign in again.', 401, {
            title: 'Session Expired',
            status: 401,
            detail: 'Your session has expired. Please sign in again.',
          }),
      );
    }

    const result: AuthResult = {
      accessToken: `stub_jwt_access_${Date.now()}`,
      refreshToken: `stub_jwt_refresh_${Date.now()}`,
      expiresAtUtc: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      user,
      organisation: this.session.currentOrg(),
      assignedProjectIds: this.session.assignedProjectIds(),
    };

    this.session.applyAuthResult(result);
    return of(result).pipe(delay(STUB_DELAY_MS));
  }

  override signOut(): Observable<CommandReceipt> {
    this.session.clearSession();
    return of<CommandReceipt>({
      status: 'SignedOut',
      message: 'Session terminated.',
      timestampUtc: new Date().toISOString(),
    }).pipe(delay(120));
  }

  private deriveDisplayName(email: string): string {
    const local = email.split('@')[0] ?? 'Contractor';
    return local
      .split(/[._-]+/)
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  }
}
