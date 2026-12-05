import { Routes } from '@angular/router';
import {
  authGuard,
  projectScopeGuard,
  roleGuard,
  verificationGuard,
} from './core/guards/auth.guards';
import { ContractorShellComponent } from './layouts/contractor-shell/contractor-shell.component';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    data: { title: 'BuildZync Contractor Portal' },
    loadComponent: () =>
      import('./features/landing/presentation/pages/landing-page.component').then(
        (m) => m.LandingPageComponent,
      ),
  },
  {
    path: 'auth',
    data: { title: 'Sign In & Registration' },
    loadComponent: () =>
      import('./features/auth/presentation/pages/auth-workspace.component').then(
        (m) => m.AuthWorkspaceComponent,
      ),
  },
  {
    path: 'staff-invite/:token',
    data: { title: 'Staff Invitation Onboarding' },
    loadComponent: () =>
      import('./features/auth/presentation/pages/auth-workspace.component').then(
        (m) => m.AuthWorkspaceComponent,
      ),
  },
  {
    path: 'restricted/pending-verification',
    canActivate: [authGuard],
    data: { title: 'Verification Under Review', restrictedType: 'pending' },
    loadComponent: () =>
      import('./features/auth/presentation/pages/restricted-states.component').then(
        (m) => m.RestrictedStatesComponent,
      ),
  },
  {
    path: 'restricted/verification-rejected',
    canActivate: [authGuard],
    data: { title: 'Verification Action Required', restrictedType: 'rejected' },
    loadComponent: () =>
      import('./features/auth/presentation/pages/restricted-states.component').then(
        (m) => m.RestrictedStatesComponent,
      ),
  },
  {
    path: 'restricted/suspended',
    canActivate: [authGuard],
    data: { title: 'Account Restricted', restrictedType: 'suspended' },
    loadComponent: () =>
      import('./features/auth/presentation/pages/restricted-states.component').then(
        (m) => m.RestrictedStatesComponent,
      ),
  },
  {
    path: 'restricted/access-denied',
    canActivate: [authGuard],
    data: { title: 'Access Denied', restrictedType: 'denied' },
    loadComponent: () =>
      import('./features/auth/presentation/pages/restricted-states.component').then(
        (m) => m.RestrictedStatesComponent,
      ),
  },
  {
    path: 'restricted/project/:projectId',
    canActivate: [authGuard],
    data: { title: 'Project Scope Restricted', restrictedType: 'project' },
    loadComponent: () =>
      import('./features/auth/presentation/pages/restricted-states.component').then(
        (m) => m.RestrictedStatesComponent,
      ),
  },

  /* ---------------- CONTRACTOR & SCOPED SITE STAFF SHELL ---------------- */
  {
    path: 'contractor',
    component: ContractorShellComponent,
    canActivate: [authGuard, verificationGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        data: { title: 'Contractor Dashboard' },
        canActivate: [roleGuard(['ContractorPM'])],
        loadComponent: () =>
          import(
            './features/contractor-dashboard/presentation/pages/contractor-dashboard.component'
          ).then((m) => m.ContractorDashboardComponent),
      },
      {
        path: 'verification',
        data: { title: 'Company Verification' },
        canActivate: [roleGuard(['ContractorPM'])],
        loadComponent: () =>
          import(
            './features/company-verification/presentation/pages/company-verification.component'
          ).then((m) => m.CompanyVerificationComponent),
      },
      {
        path: 'projects',
        data: { title: 'Projects Portfolio' },
        canActivate: [roleGuard(['ContractorPM'])],
        loadComponent: () =>
          import('./features/projects/presentation/pages/projects-portfolio.component').then(
            (m) => m.ProjectsPortfolioComponent,
          ),
      },
      {
        path: 'projects/:projectId',
        data: { title: 'Project Workspace' },
        canActivate: [
          roleGuard(['ContractorPM', 'SiteEngineer', 'SiteSupervisor']),
          projectScopeGuard,
        ],
        loadComponent: () =>
          import('./features/projects/presentation/pages/project-workspace.component').then(
            (m) => m.ProjectWorkspaceComponent,
          ),
      },
      {
        path: 'tenders',
        data: { title: 'Tenders & Direct Requests' },
        canActivate: [roleGuard(['ContractorPM'])],
        loadComponent: () =>
          import('./features/tenders/presentation/pages/tenders-quotations.component').then(
            (m) => m.TendersQuotationsComponent,
          ),
      },
      {
        path: 'ai-vault',
        data: { title: 'Company AI Vault' },
        canActivate: [roleGuard(['ContractorPM'])],
        loadComponent: () =>
          import('./features/ai-vault/presentation/pages/company-ai-vault.component').then(
            (m) => m.CompanyAiVaultComponent,
          ),
      },
      {
        path: 'staff',
        data: { title: 'Site Staff & Team Access' },
        canActivate: [roleGuard(['ContractorPM'])],
        loadComponent: () =>
          import('./features/staff/presentation/pages/staff-management.component').then(
            (m) => m.StaffManagementComponent,
          ),
      },
      {
        path: 'clients',
        data: { title: 'Clients Directory' },
        canActivate: [roleGuard(['ContractorPM'])],
        loadComponent: () =>
          import('./features/clients/presentation/pages/client-directory.component').then(
            (m) => m.ClientDirectoryComponent,
          ),
      },
      {
        path: 'notifications',
        data: { title: 'Notifications Center' },
        canActivate: [roleGuard(['ContractorPM', 'SiteEngineer', 'SiteSupervisor'])],
        loadComponent: () =>
          import(
            './features/notifications/presentation/pages/contractor-notifications.component'
          ).then((m) => m.ContractorNotificationsComponent),
      },
      {
        path: 'reports',
        redirectTo: 'dashboard',
        pathMatch: 'full',
      },
      {
        path: 'settings',
        data: { title: 'Account Settings' },
        canActivate: [roleGuard(['ContractorPM', 'SiteEngineer', 'SiteSupervisor'])],
        loadComponent: () =>
          import('./features/settings/presentation/pages/contractor-settings.component').then(
            (m) => m.ContractorSettingsComponent,
          ),
      },
    ],
  },

  /* ---------------- LEGACY ENGINEER REDIRECTS (CONSOLIDATED TO SUPERVISOR) ---------------- */
  { path: 'engineer', redirectTo: 'supervisor/dashboard', pathMatch: 'full' },
  { path: 'engineer/dashboard', redirectTo: 'supervisor/dashboard', pathMatch: 'full' },
  { path: 'engineer/projects', redirectTo: 'supervisor/sites', pathMatch: 'full' },
  { path: 'engineer/tasks', redirectTo: 'supervisor/tasks', pathMatch: 'full' },
  { path: 'engineer/drawings', redirectTo: 'supervisor/drawings', pathMatch: 'full' },
  { path: 'engineer/qa', redirectTo: 'supervisor/issues', pathMatch: 'full' },
  { path: 'engineer/materials', redirectTo: 'supervisor/receipts', pathMatch: 'full' },
  { path: 'engineer/chat', redirectTo: 'supervisor/chat', pathMatch: 'full' },

  /* ---------------- SITE SUPERVISOR & FIELD ENGINEERING SCOPED ROUTES ---------------- */
  {
    path: 'supervisor',
    component: ContractorShellComponent,
    canActivate: [
      authGuard,
      verificationGuard,
      roleGuard(['SiteSupervisor', 'SiteEngineer']),
    ],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        data: { title: 'Field Operations Dashboard' },
        loadComponent: () =>
          import(
            './features/site-supervisor/presentation/pages/supervisor-dashboard.component'
          ).then((m) => m.SupervisorDashboardComponent),
      },
      {
        path: 'sites',
        data: { title: 'Assigned Sites' },
        loadComponent: () =>
          import('./features/site-supervisor/presentation/pages/supervisor-sites.component').then(
            (m) => m.SupervisorSitesComponent,
          ),
      },
      {
        path: 'sites/:projectId',
        data: { title: 'Scoped Site Workspace' },
        canActivate: [projectScopeGuard],
        loadComponent: () =>
          import(
            './features/site-supervisor/presentation/pages/supervisor-project-workspace.component'
          ).then((m) => m.SupervisorProjectWorkspaceComponent),
      },
      {
        path: 'tasks',
        data: { title: 'Field Work Tasks' },
        loadComponent: () =>
          import('./features/site-supervisor/presentation/pages/supervisor-tasks.component').then(
            (m) => m.SupervisorTasksComponent,
          ),
      },
      {
        path: 'attendance',
        data: { title: 'Workforce Roll Call' },
        loadComponent: () =>
          import(
            './features/site-supervisor/presentation/pages/supervisor-attendance.component'
          ).then((m) => m.SupervisorAttendanceComponent),
      },
      {
        path: 'reports',
        data: { title: 'Daily Site Reports' },
        loadComponent: () =>
          import(
            './features/site-supervisor/presentation/pages/supervisor-daily-reports.component'
          ).then((m) => m.SupervisorDailyReportsComponent),
      },
      {
        path: 'receipts',
        data: { title: 'Gate Material Receipts' },
        loadComponent: () =>
          import(
            './features/site-supervisor/presentation/pages/supervisor-gate-receipts.component'
          ).then((m) => m.SupervisorGateReceiptsComponent),
      },
      {
        path: 'drawings',
        data: { title: 'Permitted Drawings' },
        loadComponent: () =>
          import('./features/site-supervisor/presentation/pages/supervisor-drawings.component').then(
            (m) => m.SupervisorDrawingsViewComponent,
          ),
      },
      {
        path: 'issues',
        redirectTo: 'tasks',
        pathMatch: 'full',
      },
      {
        path: 'chat',
        data: { title: 'Internal Team Chat' },
        loadComponent: () =>
          import(
            './features/site-supervisor/presentation/pages/supervisor-team-chat.component'
          ).then((m) => m.SupervisorTeamChatComponent),
      },
    ],
  },

  {
    path: '**',
    redirectTo: '',
  },
];
