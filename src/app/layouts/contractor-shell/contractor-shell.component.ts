import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  ActivatedRoute,
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { AuthSessionService } from '../../core/services/auth-session.service';
import { AuthService } from '../../core/services/auth.service';
import { ProjectPortfolioService } from '../../core/services/project-portfolio.service';
import { ReportsSettingsService } from '../../core/services/reports-settings.service';
import { SiteSupervisorService } from '../../core/services/site-supervisor.service';
import type { LocaleCode } from '../../data/models';
import {
  BzIconComponent,
  ConfirmModalComponent,
  EmptyStateComponent,
  StatusBadgeComponent,
} from '../../shared/components';

interface ShellNavItem {
  readonly label: string;
  readonly route: string;
  readonly icon: string;
}

@Component({
  selector: 'app-contractor-shell',
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    BzIconComponent,
    StatusBadgeComponent,
    ConfirmModalComponent,
    EmptyStateComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './contractor-shell.component.html',
  styleUrl: './contractor-shell.component.scss',
})
export class ContractorShellComponent implements OnInit {
  readonly session = inject(AuthSessionService);
  private readonly authService = inject(AuthService);
  private readonly portfolioService = inject(ProjectPortfolioService);
  private readonly supervisorService = inject(SiteSupervisorService);
  private readonly reportsService = inject(ReportsSettingsService);
  private readonly router = inject(Router);
  private readonly activatedRoute = inject(ActivatedRoute);

  ngOnInit(): void {
    if (this.session.activeProjectsSummary().length === 0) {
      if (this.session.isPm()) {
        this.portfolioService.getProjects().subscribe({
          error: () => {
            // Non-blocking sidebar hydration failure.
          },
        });
      } else if (this.session.isFieldStaff()) {
        this.supervisorService.getAssignedSites().subscribe({
          error: () => {
            // Non-blocking sidebar hydration failure.
          },
        });
      }
    }

    this.reportsService.getNotifications().subscribe({
      error: () => {
        // Non-blocking notification count hydration.
      },
    });
  }

  readonly mobileNavOpen = signal<boolean>(false);
  readonly notifDrawerOpen = signal<boolean>(false);
  readonly signOutModalOpen = signal<boolean>(false);
  readonly selectedProjectId = signal<string>('');

  readonly activePageTitle = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      startWith(null),
      map(() => this.resolveActiveRouteTitle(this.activatedRoute)),
    ),
    { initialValue: 'Company Workspace' },
  );

  readonly portalScopeLabel = computed(() =>
    this.session.isPm() ? 'Company Workspace' : 'Field Operations Portal',
  );

  readonly primaryNavGroupTitle = computed(() =>
    this.session.isPm() ? 'COMPANY WORKSPACE' : 'SITE OPERATIONS (ASSIGNED ONLY)',
  );

  readonly projectJumpGroupTitle = computed(() =>
    this.session.isPm() ? 'QUICK PROJECT JUMP' : 'ASSIGNED SITES',
  );

  readonly primaryNavItems = computed<readonly ShellNavItem[]>(() => {
    if (this.session.isPm()) {
      return [
        { label: 'Contractor Dashboard', route: '/contractor/dashboard', icon: 'grid' },
        { label: 'Projects Portfolio', route: '/contractor/projects', icon: 'building' },
        { label: 'Tenders & Direct Req', route: '/contractor/tenders', icon: 'clipboard' },
        { label: 'Company AI Vault', route: '/contractor/ai-vault', icon: 'sparkles' },
        { label: 'Staff Management', route: '/contractor/staff', icon: 'users' },
        { label: 'Clients', route: '/contractor/clients', icon: 'briefcase' },
        { label: 'Reports & Audit', route: '/contractor/reports', icon: 'file-text' },
      ];
    }

    return [
      { label: 'Field Dashboard', route: '/supervisor/dashboard', icon: 'grid' },
      { label: 'Assigned Sites', route: '/supervisor/sites', icon: 'building' },
      { label: 'Field Tasks', route: '/supervisor/tasks', icon: 'clipboard' },
      { label: 'Roll Call', route: '/supervisor/attendance', icon: 'user-check' },
      { label: 'Daily Reports', route: '/supervisor/reports', icon: 'file-text' },
      { label: 'Gate Receipts', route: '/supervisor/receipts', icon: 'truck' },
      { label: 'Drawings', route: '/supervisor/drawings', icon: 'layers' },
      { label: 'Team Chat', route: '/supervisor/chat', icon: 'message-square' },
    ];
  });

  readonly userInitials = computed(() => {
    const name = this.session.currentUser()?.fullName?.trim();
    if (!name) return 'BZ';
    return name
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('');
  });

  readonly verificationState = computed(
    () => this.session.currentOrg()?.verificationState ?? 'Unverified',
  );

  toggleMobileNav(): void {
    this.mobileNavOpen.update((open) => !open);
  }

  closeMobileNav(): void {
    this.mobileNavOpen.set(false);
  }

  openNotifDrawer(): void {
    this.notifDrawerOpen.set(true);
  }

  closeNotifDrawer(): void {
    this.notifDrawerOpen.set(false);
  }

  onProjectSwitch(event: Event): void {
    const projectId = (event.target as HTMLSelectElement).value;
    this.selectedProjectId.set(projectId);
    if (!projectId) return;

    const target = this.session.isPm()
      ? ['/contractor/projects', projectId]
      : ['/supervisor/sites', projectId];
    void this.router.navigate(target);
    this.closeMobileNav();
  }

  onLocaleChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    if (value === 'en' || value === 'ta' || value === 'si') {
      this.session.setLocale(value as LocaleCode);
    }
  }

  projectRouteFor(projectId: string): string[] {
    return this.session.isPm()
      ? ['/contractor/projects', projectId]
      : ['/supervisor/sites', projectId];
  }

  requestSignOut(): void {
    this.signOutModalOpen.set(true);
  }

  cancelSignOut(): void {
    this.signOutModalOpen.set(false);
  }

  confirmSignOut(): void {
    this.signOutModalOpen.set(false);
    this.authService.signOut().subscribe({
      next: () => {
        void this.router.navigate(['/auth'], { queryParams: { mode: 'signin' } });
      },
      error: () => {
        this.session.clearSession();
        void this.router.navigate(['/auth'], { queryParams: { mode: 'signin' } });
      },
    });
  }

  navigateToNotifications(): void {
    this.closeNotifDrawer();
    void this.router.navigate(['/contractor/notifications']);
  }

  private resolveActiveRouteTitle(route: ActivatedRoute | null | undefined): string {
    let cursor: ActivatedRoute | null | undefined = route;
    while (cursor?.firstChild) {
      cursor = cursor.firstChild;
    }
    const title = cursor?.snapshot?.data?.['title'];
    return typeof title === 'string' && title.length > 0 ? title : 'Company Workspace';
  }
}
