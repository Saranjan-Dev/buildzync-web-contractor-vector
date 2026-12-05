import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthSessionService } from '../../../../core/services/auth-session.service';
import { AuthService } from '../../../../core/services/auth.service';
import { BzIconComponent, StatusBadgeComponent } from '../../../../shared/components';

export type RestrictedStateType =
  | 'pending'
  | 'rejected'
  | 'suspended'
  | 'denied'
  | 'project';

@Component({
  selector: 'app-restricted-states',
  standalone: true,
  imports: [RouterLink, BzIconComponent, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './restricted-states.component.html',
  styleUrl: './restricted-states.component.scss',
})
export class RestrictedStatesComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  readonly session = inject(AuthSessionService);

  readonly stateType = computed<RestrictedStateType>(() => {
    const raw = this.route.snapshot.data['restrictedType'] as string | undefined;
    if (
      raw === 'pending' ||
      raw === 'rejected' ||
      raw === 'suspended' ||
      raw === 'project' ||
      raw === 'denied'
    ) {
      return raw;
    }
    return 'denied';
  });

  readonly blockedProjectId = computed(
    () => this.route.snapshot.paramMap.get('projectId') ?? '',
  );

  readonly org = computed(() => this.session.currentOrg());
  readonly verificationState = computed(() => this.session.verificationState());
  readonly currentRole = computed(() => this.session.currentRole() ?? 'Unassigned');

  readonly iconName = computed(() => {
    switch (this.stateType()) {
      case 'pending':
        return 'shield';
      case 'rejected':
      case 'suspended':
        return 'alert-triangle';
      default:
        return 'lock';
    }
  });

  readonly toneClass = computed(() => {
    switch (this.stateType()) {
      case 'pending':
        return 'bz-restricted-icon--amber';
      case 'rejected':
      case 'suspended':
        return 'bz-restricted-icon--red';
      default:
        return 'bz-restricted-icon--slate';
    }
  });

  readonly statusBadgeValue = computed(() => {
    switch (this.stateType()) {
      case 'pending':
        return this.verificationState();
      case 'rejected':
        return this.verificationState();
      case 'suspended':
        return this.session.currentUser()?.accountState === 'Suspended'
          ? 'Suspended'
          : this.verificationState();
      case 'project':
        return 'Project Scope Restricted';
      default:
        return 'Access Denied';
    }
  });

  readonly heading = computed(() => {
    switch (this.stateType()) {
      case 'pending':
        return 'Company Verification Under Review';
      case 'rejected':
        return 'Company Verification Requires Action';
      case 'suspended':
        return 'Account / Organisation Restriction Notice';
      case 'project':
        return 'Project Workspace Access Restricted';
      default:
        return 'Role Permission Restricted';
    }
  });

  readonly description = computed(() => {
    switch (this.stateType()) {
      case 'pending':
        return 'Your organisation verification package has been submitted and is awaiting Platform Admin compliance review. Public tendering and project creation unlock automatically once verified.';
      case 'rejected':
        return 'Your previous verification submission was rejected or requires corrected evidence. Review the compliance notes and upload updated BRN/CIDA documents to resubmit.';
      case 'suspended':
        return 'Your contractor organisation or account is currently restricted. Public tender bidding and commercial workspace routes are paused until resolved via formal appeal.';
      case 'project':
        return `Your role (${this.currentRole()}) is only permitted to access construction projects explicitly assigned to your user profile.`;
      default:
        return 'This module is restricted to authorized Contractor Portal roles. Site Supervisors only have access to explicitly assigned operational views.';
    }
  });

  readonly rationaleBanner = computed(() => {
    const org = this.org();
    if (this.stateType() === 'suspended') {
      return org?.suspensionReason ?? null;
    }
    if (this.stateType() === 'rejected') {
      return org?.rejectionReason ?? null;
    }
    return null;
  });

  readonly assignedWorkspaceRoute = computed(() =>
    this.session.isPm() ? '/contractor/dashboard' : '/supervisor/dashboard',
  );

  signOutAndSwitch(): void {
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
}
