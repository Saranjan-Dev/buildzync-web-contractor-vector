import {
  HttpClient,
  HttpErrorResponse,
  HttpInterceptorFn,
  HttpRequest,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, finalize, shareReplay, switchMap, throwError } from 'rxjs';
import type { AuthResult } from '../../data/models';
import { API_BASE_URL, SKIP_AUTH_CONTEXT } from '../config/api.config';
import { AuthSessionService } from '../services/auth-session.service';
import { ToastService } from '../services/toast.service';

const PUBLIC_AUTH_PATHS = [
  '/v1/auth/sign-in',
  '/v1/auth/session/refresh',
  '/v1/auth/recovery/start',
  '/v1/auth/recovery/complete',
  '/v1/auth/supervisor-invitations/accept',
  '/v1/auth/google/exchange',
];

let activeRefresh$: Observable<AuthResult> | null = null;

function isPublicAuthUrl(url: string): boolean {
  return PUBLIC_AUTH_PATHS.some((path) => url.includes(path));
}

function attachRequestHeaders(
  req: HttpRequest<unknown>,
  token: string | null,
  locale: string,
  skipAuth: boolean,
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

  return req.clone({ setHeaders });
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const session = inject(AuthSessionService);
  const toast = inject(ToastService);
  const router = inject(Router);
  const http = inject(HttpClient);
  const apiBaseUrl = inject(API_BASE_URL);

  const skipAuth = req.context.get(SKIP_AUTH_CONTEXT) || isPublicAuthUrl(req.url);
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
        toast.error(
          'Access Denied',
          'You do not have permission to perform this action on the server.',
        );
        return throwError(() => error);
      }

      if (error.status === 401 && !skipAuth) {
        const refreshToken = session.getRefreshToken();
        if (!refreshToken) {
          session.clearSession();
          void router.navigate(['/auth'], { queryParams: { mode: 'signin' } });
          return throwError(() => error);
        }

        if (!activeRefresh$) {
          const refreshUrl = `${apiBaseUrl.replace(/\/+$/, '')}/v1/auth/session/refresh`;
          activeRefresh$ = http
            .post<AuthResult>(refreshUrl, { refreshToken })
            .pipe(
              shareReplay(1),
              finalize(() => {
                activeRefresh$ = null;
              }),
            );
        }

        return activeRefresh$.pipe(
          switchMap((result) => {
            session.setTokens({
              accessToken: result.accessToken,
              refreshToken: result.refreshToken,
              expiresAtUtc: result.expiresAtUtc,
            });
            session.setUser(result.user);
            const retried = attachRequestHeaders(
              req,
              result.accessToken,
              session.preferredLocale(),
              false,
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

      return throwError(() => error);
    }),
  );
};
