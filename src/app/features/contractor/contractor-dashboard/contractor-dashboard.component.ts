import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthSessionService } from '../../../core/services/auth-session.service';
import { DashboardService } from '../../../core/services/dashboard.service';
import { ToastService } from '../../../core/services/toast.service';
import type { ContractorDashboardSnapshot } from '../../../data/models';
import {
  BzIconComponent,
  DualProgressBarComponent,
  EmptyStateComponent,
  StatusBadgeComponent,
} from '../../../shared/components';

interface QuickLinkCard {
  readonly label: string;
  readonly description: string;
  readonly route: string;
  readonly icon: string;
}

@Component({
  selector: 'app-contractor-dashboard',
  standalone: true,
  imports: [
    DecimalPipe,
    RouterLink,
    BzIconComponent,
    StatusBadgeComponent,
    DualProgressBarComponent,
    EmptyStateComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './contractor-dashboard.component.html',
  styleUrl: './contractor-dashboard.component.scss',
})
export class ContractorDashboardComponent implements OnInit {
  private readonly dashboardService = inject(DashboardService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  readonly session = inject(AuthSessionService);

  readonly loading = signal<boolean>(true);
  readonly snapshot = signal<ContractorDashboardSnapshot | null>(null);

  readonly quickLinks: readonly QuickLinkCard[] = [
    {
      label: 'Projects Portfolio',
      description: 'Browse active, draft & completed sites',
      route: '/contractor/projects',
      icon: 'building',
    },
    {
      label: 'Tenders & Quotations',
      description: 'Respond to invites & build BOQ quotes',
      route: '/contractor/tenders',
      icon: 'clipboard',
    },
    {
      label: 'Client Directory',
      description: 'Inspect owners, contracts & claims',
      route: '/contractor/clients',
      icon: 'briefcase',
    },
    {
      label: 'Staff Management',
      description: 'Invite site supervisors & assign roles',
      route: '/contractor/staff',
      icon: 'users',
    },
    {
      label: 'Company Verification',
      description: 'CIDA grade, BRN & public profile',
      route: '/contractor/verification',
      icon: 'shield',
    },
    {
      label: 'Company AI Vault',
      description: 'Firm pricing rates & BOQ knowledge',
      route: '/contractor/ai-vault',
      icon: 'sparkles',
    },
  ];

  readonly showVerificationBanner = computed(() => {
    const state = this.snapshot()?.verificationState ?? this.session.verificationState();
    return state !== 'Verified';
  });

  readonly activeProjects = computed(() => this.snapshot()?.activeProjects ?? []);
  readonly actionQueue = computed(() => this.snapshot()?.actionQueue ?? []);

  ngOnInit(): void {
    this.loadDashboard();
  }

  loadDashboard(): void {
    this.loading.set(true);
    this.dashboardService.getDashboardSnapshot().subscribe({
      next: (data) => {
        this.snapshot.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.snapshot.set({
          verificationState: this.session.verificationState(),
          kpis: {
            activeProjectsCount: 0,
            totalPortfolioValueLkr: 0,
            openInvitationsCount: 0,
            submittedQuotesCount: 0,
            pendingAgreementsCount: 0,
            activeStaffCount: 0,
            openSiteIssuesCount: 0,
            verifiedCashReceivedLkr: 0,
          },
          activeProjects: [],
          actionQueue: [],
          lastSyncedUtc: new Date().toISOString(),
        });
        this.loading.set(false);
        this.toast.error('Dashboard Load Failed', 'Unable to load contractor command metrics.');
      },
    });
  }

  goToProjects(): void {
    void this.router.navigate(['/contractor/projects']);
  }
}
