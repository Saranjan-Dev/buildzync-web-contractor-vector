import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { StaffManagementService } from '../../../core/services/staff-management.service';
import { ToastService } from '../../../core/services/toast.service';
import type {
  AssignableStaffRole,
  ManagedStaffInvite,
  ManagedStaffMember,
  StaffDirectorySnapshot,
} from '../../../data/models';
import {
  BzIconComponent,
  ConfirmModalComponent,
  EmptyStateComponent,
  StatusBadgeComponent,
} from '../../../shared/components';

type StaffStatusFilter = 'ALL' | 'ACTIVE' | 'REVOKED';

@Component({
  selector: 'app-staff-management',
  standalone: true,
  imports: [
    FormsModule,
    BzIconComponent,
    StatusBadgeComponent,
    ConfirmModalComponent,
    EmptyStateComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './staff-management.component.html',
  styleUrl: './staff-management.component.scss',
})
export class StaffManagementComponent implements OnInit {
  private readonly staffService = inject(StaffManagementService);
  private readonly toast = inject(ToastService);

  readonly loading = signal<boolean>(true);
  readonly saving = signal<boolean>(false);
  readonly snapshot = signal<StaffDirectorySnapshot | null>(null);

  readonly statusFilter = signal<StaffStatusFilter>('ALL');
  readonly searchQuery = signal<string>('');
  readonly dispatchedInviteBanner = signal<ManagedStaffInvite | null>(null);

  // Invite Drawer state
  readonly inviteDrawerOpen = signal<boolean>(false);
  readonly inviteeName = signal<string>('');
  readonly inviteeEmail = signal<string>('');
  readonly inviteePhone = signal<string>('');
  readonly inviteRole = signal<AssignableStaffRole>('SiteSupervisor');
  readonly inviteProjectIds = signal<string[]>([]);
  readonly invitePackageScope = signal<string>('General Site Operations');
  readonly inviteCanAttest = signal<boolean>(true);
  readonly inviteCanReport = signal<boolean>(true);

  // Role Edit Drawer state
  readonly editingMember = signal<ManagedStaffMember | null>(null);
  readonly editRole = signal<AssignableStaffRole>('SiteSupervisor');
  readonly editPackageScope = signal<string>('');
  readonly editCanAttest = signal<boolean>(true);
  readonly editCanReport = signal<boolean>(true);

  // Revoke Confirm Modal state
  readonly revokeTarget = signal<ManagedStaffMember | null>(null);

  readonly activeCount = computed(
    () => (this.snapshot()?.assignments ?? []).filter((a) => a.status === 'Active').length,
  );
  readonly revokedCount = computed(
    () => (this.snapshot()?.assignments ?? []).filter((a) => a.status === 'Revoked').length,
  );
  readonly pendingInvites = computed(() =>
    (this.snapshot()?.invitations ?? []).filter((i) => i.status === 'PendingInvite'),
  );

  readonly filteredAssignments = computed(() => {
    const list = this.snapshot()?.assignments ?? [];
    const f = this.statusFilter();
    const q = this.searchQuery().trim().toLowerCase();

    return list.filter((m) => {
      if (f === 'ACTIVE' && m.status !== 'Active') return false;
      if (f === 'REVOKED' && m.status !== 'Revoked') return false;
      if (!q) return true;
      return (
        m.userName.toLowerCase().includes(q) ||
        m.userEmail.toLowerCase().includes(q) ||
        m.projectTitle.toLowerCase().includes(q) ||
        m.role.toLowerCase().includes(q)
      );
    });
  });

  ngOnInit(): void {
    this.loadStaff();
  }

  loadStaff(): void {
    this.loading.set(true);
    this.staffService.getStaffDirectory().subscribe({
      next: (data) => {
        this.snapshot.set(
          data ?? { invitations: [], assignments: [], availableProjects: [] },
        );
        this.loading.set(false);
      },
      error: () => {
        this.snapshot.set({
          invitations: [],
          assignments: [],
          availableProjects: [],
        });
        this.loading.set(false);
        this.toast.error('Load Failed', 'Unable to fetch staff directory.');
      },
    });
  }

  openInviteDrawer(): void {
    const firstProjId = this.snapshot()?.availableProjects[0]?.id;
    this.inviteeName.set('');
    this.inviteeEmail.set('');
    this.inviteePhone.set('');
    this.inviteRole.set('SiteSupervisor');
    this.inviteProjectIds.set(firstProjId ? [firstProjId] : []);
    this.invitePackageScope.set('Site Execution & Gate Receipts');
    this.inviteCanAttest.set(true);
    this.inviteCanReport.set(true);
    this.inviteDrawerOpen.set(true);
  }

  closeInviteDrawer(): void {
    this.inviteDrawerOpen.set(false);
  }

  toggleProjectSelection(projectId: string): void {
    this.inviteProjectIds.update((ids) =>
      ids.includes(projectId) ? ids.filter((id) => id !== projectId) : [...ids, projectId],
    );
  }

  submitInvite(): void {
    if (!this.inviteeName().trim() || !this.inviteeEmail().trim()) {
      this.toast.warning('Missing Details', 'Staff full name and work email are required.');
      return;
    }

    this.saving.set(true);
    this.staffService
      .inviteStaff({
        inviteeName: this.inviteeName(),
        inviteeEmail: this.inviteeEmail(),
        inviteePhone: this.inviteePhone(),
        role: this.inviteRole(),
        assignedProjectIds: this.inviteProjectIds(),
        packageScope: this.invitePackageScope(),
        canAttestReceipt: this.inviteCanAttest(),
        canSubmitDailyReport: this.inviteCanReport(),
      })
      .subscribe({
        next: (invite) => {
          this.snapshot.update((s) =>
            s ? { ...s, invitations: [invite, ...s.invitations] } : s,
          );
          this.dispatchedInviteBanner.set(invite);
          this.saving.set(false);
          this.inviteDrawerOpen.set(false);
          this.toast.success(
            'Staff Invitation Dispatched',
            `Onboarding invite sent to ${invite.inviteeEmail} (${invite.role}).`,
          );
        },
        error: (err: Error) => {
          this.saving.set(false);
          this.toast.error('Invite Failed', err.message || 'Unable to send staff invitation.');
        },
      });
  }

  resendInvite(inviteId: string): void {
    this.saving.set(true);
    this.staffService.resendInvitation(inviteId).subscribe({
      next: () => {
        this.saving.set(false);
        this.toast.info('Invitation Resent', 'Onboarding token email has been re-dispatched.');
      },
      error: () => {
        this.saving.set(false);
        this.toast.error('Error', 'Unable to resend invitation.');
      },
    });
  }

  cancelInvite(inviteId: string): void {
    this.saving.set(true);
    this.staffService.cancelInvitation(inviteId).subscribe({
      next: () => {
        this.snapshot.update((s) =>
          s
            ? {
                ...s,
                invitations: s.invitations.map((i) =>
                  i.id === inviteId ? { ...i, status: 'Revoked' as const } : i,
                ),
              }
            : s,
        );
        this.saving.set(false);
        this.toast.warning('Invitation Cancelled', 'Pending onboarding token has been invalidated.');
      },
      error: () => {
        this.saving.set(false);
        this.toast.error('Error', 'Unable to cancel invitation.');
      },
    });
  }

  openRoleEditor(member: ManagedStaffMember): void {
    this.editingMember.set(member);
    this.editRole.set(member.role);
    this.editPackageScope.set(member.packageScope);
    this.editCanAttest.set(member.canAttestReceipt);
    this.editCanReport.set(member.canSubmitDailyReport);
  }

  closeRoleEditor(): void {
    this.editingMember.set(null);
  }

  saveRoleUpdate(): void {
    const member = this.editingMember();
    if (!member) return;

    this.saving.set(true);
    this.staffService
      .updateStaffRole({
        assignmentId: member.id,
        role: this.editRole(),
        packageScope: this.editPackageScope(),
        canAttestReceipt: this.editCanAttest(),
        canSubmitDailyReport: this.editCanReport(),
      })
      .subscribe({
        next: (updated) => {
          this.snapshot.update((s) =>
            s
              ? {
                  ...s,
                  assignments: s.assignments.map((a) => (a.id === updated.id ? updated : a)),
                }
              : s,
          );
          this.saving.set(false);
          this.editingMember.set(null);
          this.toast.success('Role Updated', `${updated.userName} updated to ${updated.role}.`);
        },
        error: () => {
          this.saving.set(false);
          this.toast.error('Update Failed', 'Unable to update staff role.');
        },
      });
  }

  requestRevoke(member: ManagedStaffMember): void {
    this.revokeTarget.set(member);
  }

  cancelRevoke(): void {
    this.revokeTarget.set(null);
  }

  confirmRevoke(reason: string): void {
    const target = this.revokeTarget();
    if (!target) return;

    this.saving.set(true);
    this.staffService.revokeStaffAccess({ assignmentId: target.id, reason }).subscribe({
      next: (updated) => {
        this.snapshot.update((s) =>
          s
            ? {
                ...s,
                assignments: s.assignments.map((a) => (a.id === updated.id ? updated : a)),
              }
            : s,
        );
        this.revokeTarget.set(null);
        this.saving.set(false);
        this.toast.warning(
          'Site Access Revoked',
          `${updated.userName}'s project access revoked and tokenVersion incremented to v${updated.tokenVersion}.`,
        );
      },
      error: (err: Error) => {
        this.saving.set(false);
        this.toast.error('Revocation Failed', err.message || 'Unable to revoke access.');
      },
    });
  }

  projectTitlesFor(ids: readonly string[]): string {
    const projects = this.snapshot()?.availableProjects ?? [];
    if (ids.length === 0) return 'Organisation-Wide (PM)';
    return ids
      .map((id) => projects.find((p) => p.id === id)?.title ?? id)
      .join(', ');
  }
}
