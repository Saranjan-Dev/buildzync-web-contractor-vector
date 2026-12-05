import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FeaturePlaceholderComponent } from '../../../../shared/components';

@Component({
  selector: 'app-restricted-states',
  standalone: true,
  imports: [RouterLink, FeaturePlaceholderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="bz-restricted-wrap">
      <app-feature-placeholder
        screenId="CON-SCR-008"
        [title]="heading()"
        [subtitle]="subtitle()"
        roleScope="Restricted Access State"
        icon="alert-triangle"
        description="Server and route-level access restrictions are enforced. Contact your Project Manager or review verification status."
      />
      <div class="bz-restricted-actions">
        <a class="bz-btn bz-btn-secondary" routerLink="/">Return to Public Directory</a>
        <a class="bz-btn bz-btn-primary" [routerLink]="['/auth']" [queryParams]="{ mode: 'signin' }">
          Switch Account
        </a>
      </div>
    </div>
  `,
  styles: [
    `
      .bz-restricted-wrap {
        max-width: 780px;
        margin: 0 auto;
        padding: var(--bz-space-8) var(--bz-space-5);
      }

      .bz-restricted-actions {
        display: flex;
        gap: var(--bz-space-3);
        margin-top: var(--bz-space-4);
      }
    `,
  ],
})
export class RestrictedStatesComponent {
  private readonly route = inject(ActivatedRoute);

  private readonly stateType = computed(
    () => (this.route.snapshot.data['restrictedType'] as string | undefined) ?? 'denied',
  );

  readonly heading = computed(() => {
    switch (this.stateType()) {
      case 'suspended':
        return 'Account or Verification Restricted';
      case 'project':
        return 'Project Scope Access Restricted';
      default:
        return 'Access Denied';
    }
  });

  readonly subtitle = computed(() => {
    switch (this.stateType()) {
      case 'suspended':
        return 'Your organisation is currently suspended or verification-revoked. Only verification, notifications, and settings are accessible.';
      case 'project':
        return 'You do not have an active project assignment for the requested project workspace.';
      default:
        return 'Your current role is not authorized to open the requested workspace route.';
    }
  });
}
