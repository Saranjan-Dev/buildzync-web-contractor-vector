import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import type { ContractorPortalRole } from '../../data/models';
import { AuthSessionService } from '../services/auth-session.service';

const SUSPENDED_ALLOWED_PATHS = [
  '/contractor/verification',
  '/contractor/settings',
  '/contractor/notifications',
  '/restricted/suspended',
];

export const authGuard: CanActivateFn = (_route, state) => {
  const session = inject(AuthSessionService);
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

  return true;
};

export const contractorShellGuard: CanActivateFn = (_route, state) => {
  const session = inject(AuthSessionService);
  const router = inject(Router);

  if (!session.isAuthenticated()) {
    return router.createUrlTree(['/auth'], {
      queryParams: { mode: 'signin', returnUrl: state.url },
    });
  }

  if (session.isOrgRestricted()) {
    const cleanUrl = state.url.split('?')[0];
    const allowed = SUSPENDED_ALLOWED_PATHS.some((path) => cleanUrl.startsWith(path));
    if (!allowed) {
      return router.createUrlTree(['/restricted/suspended']);
    }
  }

  return true;
};

export function contractorRoleGuard(
  allowedRoles: readonly ContractorPortalRole[],
): CanActivateFn {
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

export const projectScopeGuard: CanActivateFn = (route) => {
  const session = inject(AuthSessionService);
  const router = inject(Router);
  const projectId = route.paramMap.get('projectId') ?? '';

  if (!projectId || !session.canAccessProject(projectId)) {
    return router.createUrlTree(['/restricted/project', projectId || 'unknown']);
  }

  return true;
};
