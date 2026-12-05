import {
  HttpClient,
  HttpContext,
  HttpErrorResponse,
  HttpInterceptorFn,
  HttpRequest,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, finalize, shareReplay, switchMap, throwError } from 'rxjs';
import { API_BASE_URL, RETRY_AFTER_REFRESH, SKIP_AUTH_CONTEXT } from '../config/api.config';
import { AuthSessionService } from '../services/auth-session.service';
import { ToastService } from '../services/toast.service';
import type { BackendAuthResponse } from './backend-dtos';
import { mapAuthUserToProfile, mapVerificationState } from './backend-mappers';

const PUBLIC_AUTH_PATHS = [
  '/auth/login',
  '/auth/contractor/register',
  '/auth/register',
  '/auth/refresh',
  '/auth/supervisor-invitations/accept',
  '/auth/google/attempts',
  '/auth/google/exchange',
  '/auth/google/onboarding',
  '/auth/mfa/verify',
];

let activeRefresh$: Observable<BackendAuthResponse> | null = null;

function isPublicAuthUrl(url: string): boolean {
  return PUBLIC_AUTH_PATHS.some((path) => url.includes(path));
}

function attachRequestHeaders(
  req: HttpRequest<unknown>,
  token: string | null,
  locale: string,
  skipAuth: boolean,
  isRetryAfterRefresh = false,
): HttpRequest<unknown> {
  const setHeaders: Record<string, string> = {
    'Accept-Language': locale,
  };

  if (!req.headers.has('X-Correlation-ID')) {
    setHeaders['X-Correlation-ID'] =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `bz-${Date.now()}`;
  }

  if (!skipAuth && token) {
    setHeaders['Authorization'] = `Bearer ${token}`;
  }

  const context = isRetryAfterRefresh
    ? req.context.set(RETRY_AFTER_REFRESH, true)
    : req.context;

  return req.clone({ setHeaders, context });
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const session = inject(AuthSessionService);
  const toast = inject(ToastService);
  const router = inject(Router);
  const http = inject(HttpClient);
  const apiBaseUrl = inject(API_BASE_URL);

  const skipAuth = req.context.get(SKIP_AUTH_CONTEXT) || isPublicAuthUrl(req.url);
  const alreadyRetried = req.context.get(RETRY_AFTER_REFRESH);
  const authedReq = attachRequestHeaders(
    req,
    session.getAccessToken(),
    session.preferredLocale(),
    skipAuth,
  );

  return next(authedReq).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse)) {
        return throwError(() => error);
      }

      if (error.status === 403) {
        const problem = error.error as { errorCode?: string } | null | undefined;
        const isUnverifiedBackgroundGet =
          req.method === 'GET' && problem?.errorCode === 'COMPANY_NOT_VERIFIED';

        if (!isUnverifiedBackgroundGet) {
          toast.error(
            'Access Denied',
            'You do not have permission to perform this action on the server.',
          );
        }
        return throwError(() => error);
      }

      if (error.status === 401 && !skipAuth && !alreadyRetried) {
        const refreshToken = session.getRefreshToken();
        if (!refreshToken) {
          session.clearSession();
          void router.navigate(['/auth'], { queryParams: { mode: 'signin' } });
          return throwError(() => error);
        }

        if (!activeRefresh$) {
          const refreshUrl = `${apiBaseUrl.replace(/\/+$/, '')}/auth/refresh`;
          const refreshContext = new HttpContext().set(SKIP_AUTH_CONTEXT, true);
          activeRefresh$ = http
            .post<BackendAuthResponse>(
              refreshUrl,
              { refreshToken, clientLabel: 'AngularContractorPortal' },
              { context: refreshContext },
            )
            .pipe(
              shareReplay(1),
              finalize(() => {
                activeRefresh$ = null;
              }),
            );
        }

        return activeRefresh$.pipe(
          switchMap((result) => {
            if (!result.accessToken || !result.refreshToken) {
              return throwError(() => error);
            }

            session.setTokens({
              accessToken: result.accessToken,
              refreshToken: result.refreshToken,
              expiresAtUtc: result.accessTokenExpiresAt ?? undefined,
            });
            session.setUser(mapAuthUserToProfile(result.user, session.currentUser()));

            const currentOrg = session.currentOrg();
            if (currentOrg && result.user.companyVerificationState) {
              session.setOrganisation({
                ...currentOrg,
                verificationState: mapVerificationState(result.user.companyVerificationState),
              });
            }

            const retried = attachRequestHeaders(
              req,
              result.accessToken,
              session.preferredLocale(),
              false,
              true,
            );
            return next(retried);
          }),
          catchError((refreshErr: unknown) => {
            session.clearSession();
            void router.navigate(['/auth'], { queryParams: { mode: 'signin' } });
            return throwError(() => refreshErr);
          }),
        );
      }

      if (error.status === 401 && !skipAuth && alreadyRetried) {
        session.clearSession();
        void router.navigate(['/auth'], { queryParams: { mode: 'signin' } });
      }

      return throwError(() => error);
    }),
  );
};
