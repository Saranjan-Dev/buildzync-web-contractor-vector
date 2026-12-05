import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ProjectPortfolioService } from '../../../core/services/project-portfolio.service';
import { ToastService } from '../../../core/services/toast.service';
import type { PrivateOwnerInvite, Project } from '../../../data/models';
import {
  BzIconComponent,
  DualProgressBarComponent,
  EmptyStateComponent,
  StatusBadgeComponent,
} from '../../../shared/components';

type PortfolioFilter = 'ALL' | 'ACTIVE' | 'DRAFT' | 'HANDOVER' | 'COMPLETED';

@Component({
  selector: 'app-projects-portfolio',
  standalone: true,
  imports: [
    DecimalPipe,
    FormsModule,
    RouterLink,
    BzIconComponent,
    StatusBadgeComponent,
    DualProgressBarComponent,
    EmptyStateComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './projects-portfolio.component.html',
  styleUrl: './projects-portfolio.component.scss',
})
export class ProjectsPortfolioComponent implements OnInit {
  private readonly portfolioService = inject(ProjectPortfolioService);
  private readonly toast = inject(ToastService);

  readonly loading = signal<boolean>(true);
  readonly saving = signal<boolean>(false);
  readonly projects = signal<readonly Project[]>([]);
  readonly ownerInvites = signal<readonly PrivateOwnerInvite[]>([]);

  readonly filter = signal<PortfolioFilter>('ALL');
  readonly searchQuery = signal<string>('');

  // Drawer 1: New Private Project
  readonly createDrawerOpen = signal<boolean>(false);
  readonly newTitle = signal<string>('');
  readonly newCategory = signal<string>('Residential');
  readonly newDistrict = signal<string>('Colombo');
  readonly newAddress = signal<string>('');
  readonly newSize = signal<string>('');
  readonly newScope = signal<string>('');
  readonly newContractLkr = signal<string>('');
  readonly newStartDate = signal<string>('2027-01-15');
  readonly newEndDate = signal<string>('2027-10-15');

  // Drawer 2: Invite Project Owner via Mobile App
  readonly inviteDrawerOpen = signal<boolean>(false);
  readonly inviteProjectId = signal<string>('');
  readonly inviteOwnerName = signal<string>('');
  readonly inviteOwnerEmail = signal<string>('');
  readonly inviteScopeNote = signal<string>('');

  readonly filteredProjects = computed(() => {
    const f = this.filter();
    const q = this.searchQuery().trim().toLowerCase();
    return (this.projects() ?? []).filter((p) => {
      if (f === 'ACTIVE' && p.status !== 'Active') return false;
      if (f === 'DRAFT' && p.status !== 'DraftPrivate' && p.status !== 'OwnerInvitationSent') {
        return false;
      }
      if (f === 'HANDOVER' && p.status !== 'HandoverPending') return false;
      if (f === 'COMPLETED' && p.status !== 'Completed') return false;
      if (!q) return true;
      return (
        (p.title ?? '').toLowerCase().includes(q) ||
        (p.district ?? '').toLowerCase().includes(q) ||
        (p.category ?? '').toLowerCase().includes(q) ||
        (p.ownerName?.toLowerCase().includes(q) ?? false)
      );
    });
  });

  readonly activeCount = computed(
    () => (this.projects() ?? []).filter((p) => p.status === 'Active').length,
  );
  readonly draftCount = computed(
    () =>
      (this.projects() ?? []).filter(
        (p) => p.status === 'DraftPrivate' || p.status === 'OwnerInvitationSent',
      ).length,
  );
  readonly handoverCount = computed(
    () => (this.projects() ?? []).filter((p) => p.status === 'HandoverPending').length,
  );
  readonly completedCount = computed(
    () => (this.projects() ?? []).filter((p) => p.status === 'Completed').length,
  );

  ngOnInit(): void {
    this.loadPortfolio();
  }

  loadPortfolio(): void {
    this.loading.set(true);
    this.portfolioService.getProjects().subscribe({
      next: (data) => {
        this.projects.set(data ?? []);
        this.loading.set(false);
      },
      error: () => {
        this.projects.set([]);
        this.loading.set(false);
        this.toast.error('Load Failed', 'Could not retrieve projects portfolio.');
      },
    });

    this.portfolioService.getOwnerInvites().subscribe({
      next: (invites) => this.ownerInvites.set(invites ?? []),
      error: () => this.ownerInvites.set([]),
    });
  }

  openCreateDrawer(): void {
    this.createDrawerOpen.set(true);
  }

  closeCreateDrawer(): void {
    this.createDrawerOpen.set(false);
  }

  submitPrivateProject(): void {
    if (!this.newTitle().trim() || !this.newDistrict().trim()) {
      this.toast.warning('Missing Details', 'Project title and district are required.');
      return;
    }

    const parsedBudget = this.newContractLkr().trim()
      ? Math.max(0, Math.round(Number(this.newContractLkr())))
      : null;

    this.saving.set(true);
    this.portfolioService
      .createPrivateProject({
        title: this.newTitle(),
        category: this.newCategory(),
        district: this.newDistrict(),
        privateSiteAddress: this.newAddress(),
        sizeDescription: this.newSize(),
        scopeSummary: this.newScope(),
        originalContractLkr: Number.isFinite(parsedBudget) ? parsedBudget : null,
        requestedStartDate: this.newStartDate(),
        targetCompletionDate: this.newEndDate(),
      })
      .subscribe({
        next: (created) => {
          this.projects.update((list) => [created, ...list]);
          this.saving.set(false);
          this.createDrawerOpen.set(false);
          this.resetCreateForm();
          this.toast.success(
            'Private Project Draft Created',
            'You can now invite the Project Owner via the BuildZync Mobile App.',
          );
        },
        error: (err: Error) => {
          this.saving.set(false);
          this.toast.error('Creation Failed', err.message || 'Unable to create private project.');
        },
      });
  }

  openInviteDrawer(projectId: string): void {
    this.inviteProjectId.set(projectId);
    this.inviteOwnerName.set('');
    this.inviteOwnerEmail.set('');
    this.inviteScopeNote.set(
      'We have set up your construction workspace on BuildZync. Accept this link in the Owner Mobile App to review progress and milestones.',
    );
    this.inviteDrawerOpen.set(true);
  }

  closeInviteDrawer(): void {
    this.inviteDrawerOpen.set(false);
  }

  submitOwnerInvite(): void {
    if (!this.inviteOwnerName().trim() || !this.inviteOwnerEmail().trim()) {
      this.toast.warning('Owner Details Required', 'Enter both owner name and email.');
      return;
    }

    this.saving.set(true);
    this.portfolioService
      .sendOwnerInvite({
        projectId: this.inviteProjectId(),
        invitedOwnerName: this.inviteOwnerName(),
        invitedOwnerEmail: this.inviteOwnerEmail(),
        sharedScopeNote: this.inviteScopeNote(),
      })
      .subscribe({
        next: (invite) => {
          this.ownerInvites.update((items) => [invite, ...items]);
          this.projects.update((list) =>
            list.map((p) =>
              p.id === invite.projectId
                ? {
                    ...p,
                    ownerName: `${invite.invitedOwnerName} (Invite Sent)`,
                    status: p.status === 'DraftPrivate' ? 'OwnerInvitationSent' : p.status,
                  }
                : p,
            ),
          );
          this.saving.set(false);
          this.inviteDrawerOpen.set(false);
          this.toast.success(
            'Owner Mobile App Invite Sent',
            `Invitation dispatched to ${invite.invitedOwnerEmail}.`,
          );
        },
        error: (err: Error) => {
          this.saving.set(false);
          this.toast.error('Invite Failed', err.message || 'Could not send invitation.');
        },
      });
  }

  private resetCreateForm(): void {
    this.newTitle.set('');
    this.newAddress.set('');
    this.newSize.set('');
    this.newScope.set('');
    this.newContractLkr.set('');
  }
}
