import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import type { ContractorPortalRole } from '../../data/models';
import { AuthSessionService } from '../services/auth-session.service';
import { AuthService } from '../services/auth.service';

const RESTRICTED_ALLOWED_PATHS = [
  '/contractor/dashboard',
  '/contractor/verification',
  '/contractor/settings',
  '/contractor/notifications',
  '/restricted',
];

/**
 * Ensures the caller holds an active authenticated session and has cleared any
 * mandatory temporary-password reset requirement. Hydrates the user profile if
 * only a stored access token is present (e.g., on cold reload).
 */
export const authGuard: CanActivateFn = (_route, state) => {
  const session = inject(AuthSessionService);
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!session.isAuthenticated()) {
    return router.createUrlTree(['/auth'], {
      queryParams: { mode: 'signin', returnUrl: state.url },
    });
  }

  if (session.currentUser()?.mustChangePassword) {
    return router.createUrlTree(['/auth'], {
      queryParams: { mode: 'forcePasswordChange' },
    });
  }

  if (!session.currentUser() && session.getAccessToken()) {
    return authService.hydrateSession().pipe(
      map((user) => {
        if (!user) {
          return router.createUrlTree(['/auth'], {
            queryParams: { mode: 'signin', returnUrl: state.url },
          });
        }
        if (user.mustChangePassword) {
          return router.createUrlTree(['/auth'], {
            queryParams: { mode: 'forcePasswordChange' },
          });
        }
        return true;
      }),
      catchError(() =>
        of(
          router.createUrlTree(['/auth'], {
            queryParams: { mode: 'signin', returnUrl: state.url },
          }),
        ),
      ),
    );
  }

  return true;
};

/**
 * Enforces allowed Contractor Portal roles (`ContractorPM`, `SiteSupervisor`, `SiteEngineer`).
 * Unauthorized role attempts are redirected to `/restricted/access-denied`.
 */
export function roleGuard(allowedRoles: readonly ContractorPortalRole[]): CanActivateFn {
  return () => {
    const session = inject(AuthSessionService);
    const router = inject(Router);
    const role = session.currentRole();

    if (!role || !allowedRoles.includes(role)) {
      return router.createUrlTree(['/restricted/access-denied']);
    }

    return true;
  };
}

/** Alias retained for backward compatibility with CM-0 route imports. */
export const contractorRoleGuard = roleGuard;

/**
 * Enforces organisation verification and account-standing gates across Contractor
 * and Site Supervisor routes.
 *
 * - Suspended / Locked / VerificationRevoked -> `/restricted/suspended`
 * - Unverified ContractorPM -> `/contractor/verification`
 * - UnderVerificationReview / AppealSubmitted -> `/restricted/pending-verification`
 * - Rejected / MoreInfoRequested / Expired -> `/restricted/verification-rejected`
 * - Verified -> allowed into full ContractorShell workspace
 *
 * Always permits `/contractor/verification`, `/contractor/settings`, and `/contractor/notifications`
 * so Contractor PMs can submit evidence, respond to corrections, or file formal appeals.
 */
export const verificationGuard: CanActivateFn = (_route, state) => {
  const session = inject(AuthSessionService);
  const router = inject(Router);

  if (!session.isAuthenticated()) {
    return router.createUrlTree(['/auth'], {
      queryParams: { mode: 'signin', returnUrl: state.url },
    });
  }

  const cleanUrl = state.url.split('?')[0];
  const isAllowedUtilityRoute = RESTRICTED_ALLOWED_PATHS.some((path) =>
    cleanUrl.startsWith(path),
  );

  if (session.isOrgRestricted()) {
    return isAllowedUtilityRoute ? true : router.createUrlTree(['/restricted/suspended']);
  }

  const verificationState = session.verificationState();
  if (verificationState === 'Verified') {
    return true;
  }

  if (isAllowedUtilityRoute) {
    return true;
  }

  if (verificationState === 'Unverified') {
    return session.isPm()
      ? router.createUrlTree(['/contractor/verification'])
      : router.createUrlTree(['/restricted/pending-verification']);
  }

  if (
    verificationState === 'UnderVerificationReview' ||
    verificationState === 'AppealSubmitted'
  ) {
    return router.createUrlTree(['/restricted/pending-verification']);
  }

  if (
    verificationState === 'Rejected' ||
    verificationState === 'MoreInfoRequested' ||
    verificationState === 'Expired'
  ) {
    return router.createUrlTree(['/restricted/verification-rejected']);
  }

  return true;
};

/** Alias retained for CM-0 shell guard references; delegates to `verificationGuard`. */
export const contractorShellGuard: CanActivateFn = verificationGuard;

/**
 * Enforces explicit project assignment scope for Site Supervisors and Site Engineers.
 */
export const projectScopeGuard: CanActivateFn = (route) => {
  const session = inject(AuthSessionService);
  const router = inject(Router);
  const projectId = route.paramMap.get('projectId') ?? '';

  if (!projectId || !session.canAccessProject(projectId)) {
    return router.createUrlTree(['/restricted/project', projectId || 'unknown']);
  }

  return true;
};
