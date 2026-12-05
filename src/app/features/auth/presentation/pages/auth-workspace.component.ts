import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FeaturePlaceholderComponent } from '../../../../shared/components';

@Component({
  selector: 'app-auth-workspace',
  standalone: true,
  imports: [RouterLink, FeaturePlaceholderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="bz-auth-container">
      <div class="bz-auth-back">
        <a class="bz-btn bz-btn-ghost bz-btn-sm" routerLink="/">← Back to Directory</a>
      </div>
      <app-feature-placeholder
        screenId="CON-SCR-002..007"
        title="Contractor & Staff Authentication Workspace"
        subtitle="Sign in with Google OIDC or credentials, register firm, verify OTP, reset password, or activate staff invitation."
        roleScope="Unauthenticated / Invite Onboarding"
        icon="lock"
        [description]="
          token()
            ? 'Staff invitation onboarding token route active: ' + token()
            : 'Auth mode: ' + (mode() || 'signin')
        "
      />
    </div>
  `,
  styles: [
    `
      .bz-auth-container {
        max-width: 840px;
        margin: 0 auto;
        padding: var(--bz-space-6);
      }

      .bz-auth-back {
        margin-bottom: var(--bz-space-3);
      }
    `,
  ],
})
export class AuthWorkspaceComponent {
  readonly mode = input<string>('signin');
  readonly token = input<string>('');
}
