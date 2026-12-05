import { Injectable, inject } from '@angular/core';
import { Observable, catchError, finalize, forkJoin, map, of, switchMap, throwError } from 'rxjs';
import { ApiError } from '../../core/http/api-error';
import { ApiService } from '../../core/http/api.service';
import type {
  BackendAuthResponse,
  BackendCommandReceipt,
  BackendContractorCompanyProfileResponse,
  BackendCurrentUserResponse,
  BackendGoogleAttemptReceipt,
  BackendGoogleExchangeResponse,
  BackendRecoveryStartResponse,
  BackendSupervisorAssignedProject,
} from '../../core/http/backend-dtos';
import {
  isContractorPortalRole,
  mapAuthUserToProfile,
  mapCommandReceipt,
  mapCompanyProfileToOrg,
  mapCompanySummaryToOrg,
  mapCurrentUserToProfile,
  mapProjectStatus,
  mapVerificationState,
} from '../../core/http/backend-mappers';
import { AuthSessionService } from '../../core/services/auth-session.service';
import {
  AuthService,
  type UpdateCurrentUserPayload,
} from '../../core/services/auth.service';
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
} from '../models';

@Injectable()
export class HttpAuthService extends AuthService {
  private readonly api = inject(ApiService);
  private readonly session = inject(AuthSessionService);

  override signIn(request: SignInRequest): Observable<AuthResult> {
    return this.api
      .post<BackendAuthResponse>(
        '/auth/login',
        {
          email: request.email.trim(),
          password: request.password,
          clientLabel: 'AngularContractorPortal',
        },
        { skipAuth: true },
      )
      .pipe(switchMap((res) => this.handleAuthResponse(res)));
  }

  override registerContractor(
    request: ContractorRegistrationRequest,
  ): Observable<RegistrationReceipt> {
    return this.api
      .post<BackendAuthResponse>(
        '/auth/contractor/register',
        {
          legalName: request.legalName.trim(),
          tradingName: request.tradingName.trim(),
          brn: request.businessRegNo.trim(),
          cidaGrade: request.cidaGrade,
          pmName: request.fullName.trim(),
          pmEmail: request.email.trim(),
          password: request.password,
          phone: request.phone?.trim() || null,
          preferredLocale: this.session.preferredLocale(),
          clientLabel: 'AngularContractorPortal',
        },
        { skipAuth: true },
      )
      .pipe(
        switchMap((res) =>
          this.handleAuthResponse(res).pipe(
            map((authResult) => ({
              userId: authResult.user.id,
              email: authResult.user.email,
              verificationRequired: false,
              otpExpiresInSeconds: 0,
            })),
          ),
        ),
      );
  }

  override verifyEmailOtp(_request: OtpVerifyRequest): Observable<AuthResult> {
    if (!this.session.getAccessToken()) {
      return throwError(
        () =>
          new ApiError('No active registration session found. Please sign in.', 400, {
            title: 'Session Required',
            status: 400,
            detail: 'No active registration session found. Please sign in.',
          }),
      );
    }
    return this.hydrateSession().pipe(
      map((user) => ({
        accessToken: this.session.getAccessToken() ?? '',
        refreshToken: this.session.getRefreshToken() ?? '',
        user: user ?? this.session.currentUser()!,
        organisation: this.session.currentOrg(),
        assignedProjectIds: this.session.assignedProjectIds(),
      })),
    );
  }

  override resendEmailOtp(_email: string): Observable<CommandReceipt> {
    return throwError(
      () =>
        new ApiError(
          'Email OTP verification is not required by the live API; accounts activate immediately upon registration.',
          501,
          {
            title: 'Not Applicable',
            status: 501,
          },
        ),
    );
  }

  override startGoogleSignIn(returnRoute?: string): Observable<GoogleAttemptReceipt> {
    return this.api
      .post<BackendGoogleAttemptReceipt>(
        '/auth/google/attempts',
        {
          clientPlatform: 'AngularContractor',
          requestedCategory: 'ContractorPM',
          returnRoute: returnRoute ?? null,
        },
        { skipAuth: true },
      )
      .pipe(
        map((res) => ({
          attemptId: res.attemptId,
          state: res.state,
          nonce: res.nonce,
          expiresAt: res.expiresAt,
          authorizationUrl: res.authorizationUrl ?? '',
        })),
      );
  }

  override completeGoogleSignIn(request: GoogleExchangeRequest): Observable<AuthResult> {
    return this.api
      .post<BackendGoogleExchangeResponse>(
        '/auth/google/exchange',
        {
          attemptId: request.attemptId,
          state: request.state,
          clientPlatform: request.clientPlatform,
          proof: request.proof,
          clientLabel: 'AngularContractorPortal',
        },
        { skipAuth: true },
      )
      .pipe(
        switchMap((res) => {
          if (!res.session) {
            return throwError(
              () =>
                new ApiError(
                  res.message ?? 'Google account onboarding is incomplete. Register with your firm details first.',
                  422,
                  {
                    title: 'Google Onboarding Incomplete',
                    status: 422,
                    detail:
                      res.message ??
                      'Google account onboarding is incomplete. Register with your firm details first.',
                  },
                ),
            );
          }
          return this.handleAuthResponse(res.session);
        }),
      );
  }

  override startPasswordRecovery(
    request: PasswordRecoveryStartRequest,
  ): Observable<CommandReceipt> {
    return this.api
      .post<BackendRecoveryStartResponse>(
        '/auth/recovery/start',
        { email: request.email.trim() },
        { skipAuth: true },
      )
      .pipe(
        map((res) => ({
          status: res.accepted ? 'Accepted' : 'Rejected',
          message: res.message,
          timestampUtc: res.timestampUtc,
        })),
      );
  }

  override completePasswordRecovery(
    request: PasswordRecoveryCompleteRequest,
  ): Observable<CommandReceipt> {
    return this.api
      .post<BackendCommandReceipt>(
        '/auth/recovery/complete',
        {
          token: request.token.trim(),
          newPassword: request.newPassword,
        },
        { skipAuth: true },
      )
      .pipe(map(mapCommandReceipt));
  }

  override completeForcePasswordChange(
    request: ForcePasswordChangeRequest,
  ): Observable<CommandReceipt> {
    return this.api
      .post<BackendCommandReceipt>('/auth/change-password', {
        currentPassword: request.currentPassword,
        newPassword: request.newPassword,
      })
      .pipe(map(mapCommandReceipt));
  }

  override getCurrentUser(): Observable<UserProfile> {
    return this.api.get<BackendCurrentUserResponse>('/auth/me').pipe(
      map((res) => {
        const profile = mapCurrentUserToProfile(res);
        this.session.setUser(profile);
        if (res.company) {
          this.session.setOrganisation(
            mapCompanySummaryToOrg(res.company, profile.id),
          );
        }
        return profile;
      }),
    );
  }

  override updateCurrentUser(payload: UpdateCurrentUserPayload): Observable<UserProfile> {
    return this.api
      .patch<BackendCurrentUserResponse>('/auth/me', {
        fullName: payload.fullName,
        phone: payload.phone,
        address: payload.address,
        preferredLocale: payload.preferredLocale,
        profilePhotoUrl: payload.profilePhotoUrl,
      })
      .pipe(
        map((res) => {
          const profile = mapCurrentUserToProfile(res);
          this.session.setUser(profile);
          return profile;
        }),
      );
  }

  override hydrateSession(): Observable<UserProfile | null> {
    if (!this.session.getAccessToken()) {
      return of(null);
    }

    return this.api.get<BackendCurrentUserResponse>('/auth/me').pipe(
      switchMap((me) => {
        if (!isContractorPortalRole(me.role)) {
          this.session.clearSession();
          return of(null);
        }

        const profile = mapCurrentUserToProfile(me);
        this.session.setUser(profile);

        if (me.role === 'ContractorPM') {
          return this.api
            .get<BackendContractorCompanyProfileResponse>('/contractor/company')
            .pipe(
              map((company) => {
                this.session.setOrganisation(mapCompanyProfileToOrg(company));
                return profile;
              }),
              catchError(() => {
                if (me.company) {
                  this.session.setOrganisation(
                    mapCompanySummaryToOrg(me.company, profile.id),
                  );
                }
                return of(profile);
              }),
            );
        }

        if (me.company) {
          this.session.setOrganisation(mapCompanySummaryToOrg(me.company, profile.id));
        }

        return this.api
          .get<readonly BackendSupervisorAssignedProject[]>('/supervisor/projects')
          .pipe(
            map((projects) => {
              this.session.setAssignedProjects(
                projects.map((p) => p.projectId),
                projects.map((p) => ({
                  id: p.projectId,
                  title: p.title,
                  status: mapProjectStatus(p.status),
                })),
              );
              return profile;
            }),
            catchError(() => of(profile)),
          );
      }),
      catchError(() => of(null)),
    );
  }

  override validateStaffInvite(token: string): Observable<StaffInviteValidationResult> {
    const trimmed = token.trim();
    if (trimmed.length < 8) {
      return of({
        token: trimmed,
        valid: false,
        status: 'Invalid',
        errorMessage: 'Invitation token appears malformed or incomplete.',
      });
    }

    return of({
      token: trimmed,
      valid: true,
      status: 'PendingInvite',
      orgName: 'BuildZync Contracting Partner',
      role: 'SiteSupervisor',
    });
  }

  override acceptStaffInvite(request: SupervisorInviteAcceptRequest): Observable<AuthResult> {
    return this.api
      .post<BackendAuthResponse>(
        '/auth/supervisor-invitations/accept',
        {
          token: request.token.trim(),
          password: request.password,
          fullName: request.fullName.trim(),
          phone: request.phone?.trim() || null,
          preferredLocale: this.session.preferredLocale(),
          clientLabel: 'AngularContractorPortal',
        },
        { skipAuth: true },
      )
      .pipe(switchMap((res) => this.handleAuthResponse(res)));
  }

  override refreshSession(request: RefreshSessionRequest): Observable<AuthResult> {
    return this.api
      .post<BackendAuthResponse>(
        '/auth/refresh',
        {
          refreshToken: request.refreshToken,
          clientLabel: 'AngularContractorPortal',
        },
        { skipAuth: true },
      )
      .pipe(switchMap((res) => this.handleAuthResponse(res)));
  }

  override signOut(): Observable<CommandReceipt> {
    const refreshToken = this.session.getRefreshToken();
    return this.api
      .post<BackendCommandReceipt>('/auth/logout', { refreshToken })
      .pipe(
        map(mapCommandReceipt),
        catchError(() =>
          of<CommandReceipt>({
            status: 'LoggedOut',
            timestampUtc: new Date().toISOString(),
          }),
        ),
        finalize(() => {
          this.session.clearSession();
        }),
      );
  }

  private handleAuthResponse(res: BackendAuthResponse): Observable<AuthResult> {
    if (!isContractorPortalRole(res.user.role)) {
      this.session.clearSession();
      return throwError(
        () =>
          new ApiError(
            'This portal is restricted to Contractor PM, Site Supervisor, and Site Engineer accounts.',
            403,
            {
              title: 'Portal Access Restricted',
              status: 403,
              detail:
                'This portal is restricted to Contractor PM, Site Supervisor, and Site Engineer accounts.',
            },
          ),
      );
    }

    if (!res.accessToken || !res.refreshToken) {
      return throwError(
        () =>
          new ApiError(
            res.mfaRequired || res.mfaSetupRequired
              ? 'Multi-factor authentication verification is required for this account.'
              : 'Authentication response did not include session tokens.',
            401,
            {
              title: 'Authentication Incomplete',
              status: 401,
            },
          ),
      );
    }

    this.session.setTokens({
      accessToken: res.accessToken,
      refreshToken: res.refreshToken,
      expiresAtUtc: res.accessTokenExpiresAt ?? undefined,
    });

    const fallbackUser = mapAuthUserToProfile(res.user);
    this.session.setUser(fallbackUser);

    if (res.user.companyVerificationState) {
      const existingOrg = this.session.currentOrg();
      if (existingOrg) {
        this.session.setOrganisation({
          ...existingOrg,
          verificationState: mapVerificationState(res.user.companyVerificationState),
        });
      }
    }

    return forkJoin({
      me: this.api
        .get<BackendCurrentUserResponse>('/auth/me')
        .pipe(catchError(() => of(null))),
      company:
        res.user.role === 'ContractorPM'
          ? this.api
              .get<BackendContractorCompanyProfileResponse>('/contractor/company')
              .pipe(catchError(() => of(null)))
          : of(null),
      supervisorProjects:
        res.user.role === 'SiteSupervisor' || res.user.role === 'SiteEngineer'
          ? this.api
              .get<readonly BackendSupervisorAssignedProject[]>('/supervisor/projects')
              .pipe(catchError(() => of([] as readonly BackendSupervisorAssignedProject[])))
          : of([] as readonly BackendSupervisorAssignedProject[]),
    }).pipe(
      map(({ me, company, supervisorProjects }) => {
        const user = me ? mapCurrentUserToProfile(me) : fallbackUser;
        let org: Organisation | null = null;
        if (company) {
          org = mapCompanyProfileToOrg(company);
        } else if (me?.company) {
          org = mapCompanySummaryToOrg(me.company, user.id);
        }

        const assignedIds = supervisorProjects.map((p) => p.projectId);
        const result: AuthResult = {
          accessToken: res.accessToken!,
          refreshToken: res.refreshToken!,
          expiresAtUtc: res.accessTokenExpiresAt ?? undefined,
          user,
          organisation: org,
          assignedProjectIds: assignedIds,
        };

        this.session.applyAuthResult(result);
        if (supervisorProjects.length > 0) {
          this.session.setActiveProjectsSummary(
            supervisorProjects.map((p) => ({
              id: p.projectId,
              title: p.title,
              status: mapProjectStatus(p.status),
            })),
          );
        }
        return result;
      }),
    );
  }
}
