import { Injectable, computed, signal } from '@angular/core';
import type {
  AuthResult,
  AuthSessionTokens,
  BusinessVerificationState,
  ContractorPortalRole,
  LocaleCode,
  Organisation,
  Project,
  UserProfile,
} from '../../data/models';

export type ProjectNavSummary = Pick<Project, 'id' | 'title' | 'status'>;

const ACCESS_TOKEN_KEY = 'bz_contractor_access_token';
const REFRESH_TOKEN_KEY = 'bz_contractor_refresh_token';
const LOCALE_KEY = 'bz_contractor_locale';

@Injectable({ providedIn: 'root' })
export class AuthSessionService {
  readonly currentUser = signal<UserProfile | null>(null);
  readonly currentOrg = signal<Organisation | null>(null);
  readonly assignedProjectIds = signal<readonly string[]>([]);
  readonly activeProjectsSummary = signal<readonly ProjectNavSummary[]>([]);
  readonly preferredLocale = signal<LocaleCode>(this.readStoredLocale());
  readonly unreadNotificationCount = signal<number>(0);

  private readonly accessTokenSignal = signal<string | null>(this.readStorage(ACCESS_TOKEN_KEY));
  private readonly refreshTokenSignal = signal<string | null>(this.readStorage(REFRESH_TOKEN_KEY));

  readonly isAuthenticated = computed(
    () => this.currentUser() !== null || this.accessTokenSignal() !== null,
  );

  readonly currentRole = computed<ContractorPortalRole | null>(
    () => this.currentUser()?.accountCategory ?? null,
  );

  readonly isPm = computed(() => this.currentRole() === 'ContractorPM');

  readonly isFieldStaff = computed(() => {
    const role = this.currentRole();
    return role === 'SiteSupervisor' || role === 'SiteEngineer';
  });

  readonly verificationState = computed<BusinessVerificationState>(
    () => this.currentOrg()?.verificationState ?? 'Unverified',
  );

  readonly isVerified = computed(() => this.verificationState() === 'Verified');

  readonly isPendingVerification = computed(() => {
    const state = this.verificationState();
    return state === 'UnderVerificationReview' || state === 'AppealSubmitted';
  });

  readonly isVerificationRejected = computed(() => {
    const state = this.verificationState();
    return state === 'Rejected' || state === 'MoreInfoRequested' || state === 'Expired';
  });

  readonly isOrgRestricted = computed(() => {
    const state = this.currentOrg()?.verificationState;
    const accountState = this.currentUser()?.accountState;
    return (
      accountState === 'Suspended' ||
      accountState === 'Locked' ||
      state === 'VerificationRevoked'
    );
  });

  applyAuthResult(result: AuthResult): void {
    this.setTokens({
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
      expiresAtUtc: result.expiresAtUtc,
    });
    this.setUser(result.user);
    if (result.organisation !== undefined) {
      this.setOrganisation(result.organisation);
    }
    if (result.assignedProjectIds) {
      this.setAssignedProjects(result.assignedProjectIds);
    }
  }

  getAccessToken(): string | null {
    return this.accessTokenSignal();
  }

  getRefreshToken(): string | null {
    return this.refreshTokenSignal();
  }

  setTokens(tokens: AuthSessionTokens): void {
    this.accessTokenSignal.set(tokens.accessToken);
    this.refreshTokenSignal.set(tokens.refreshToken);
    this.writeStorage(ACCESS_TOKEN_KEY, tokens.accessToken);
    this.writeStorage(REFRESH_TOKEN_KEY, tokens.refreshToken);
  }

  setUser(user: UserProfile | null): void {
    this.currentUser.set(user);
    if (user?.preferredLocale) {
      this.setLocale(user.preferredLocale);
    }
  }

  setOrganisation(org: Organisation | null): void {
    this.currentOrg.set(org);
  }

  setAssignedProjects(
    projectIds: readonly string[],
    summaries: readonly ProjectNavSummary[] = [],
  ): void {
    this.assignedProjectIds.set(projectIds);
    if (summaries.length > 0) {
      this.activeProjectsSummary.set(summaries);
    }
  }

  setActiveProjectsSummary(summaries: readonly ProjectNavSummary[]): void {
    this.activeProjectsSummary.set(summaries);
  }

  setLocale(locale: LocaleCode): void {
    this.preferredLocale.set(locale);
    this.writeStorage(LOCALE_KEY, locale);
  }

  setUnreadNotificationCount(count: number): void {
    this.unreadNotificationCount.set(Math.max(0, count));
  }

  canAccessProject(projectId: string): boolean {
    const user = this.currentUser();
    if (!user || !projectId) {
      return false;
    }
    if (user.accountCategory === 'ContractorPM') {
      return true;
    }
    return this.assignedProjectIds().includes(projectId);
  }

  clearSession(): void {
    this.currentUser.set(null);
    this.currentOrg.set(null);
    this.assignedProjectIds.set([]);
    this.activeProjectsSummary.set([]);
    this.unreadNotificationCount.set(0);
    this.accessTokenSignal.set(null);
    this.refreshTokenSignal.set(null);
    this.removeStorage(ACCESS_TOKEN_KEY);
    this.removeStorage(REFRESH_TOKEN_KEY);
  }

  private readStoredLocale(): LocaleCode {
    const raw = this.readStorage(LOCALE_KEY);
    if (raw === 'en' || raw === 'ta' || raw === 'si') {
      return raw;
    }
    return 'en';
  }

  private readStorage(key: string): string | null {
    try {
      return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
    } catch {
      return null;
    }
  }

  private writeStorage(key: string, value: string): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(key, value);
      }
    } catch {
      // Ignore storage quota/privacy mode failures cleanly.
    }
  }

  private removeStorage(key: string): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(key);
      }
    } catch {
      // Ignore storage failures cleanly.
    }
  }
}
