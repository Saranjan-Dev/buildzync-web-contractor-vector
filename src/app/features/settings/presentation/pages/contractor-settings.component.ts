import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FeaturePlaceholderComponent } from '../../../../shared/components';

@Component({
  selector: 'app-contractor-settings',
  standalone: true,
  imports: [FeaturePlaceholderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-feature-placeholder
      screenId="CON-SCR-016"
      title="Account Settings, Language & Policies"
      subtitle="Manage trilingual UI preferences (English, Tamil, Sinhala), active session token version, and governance policies."
      roleScope="All Authenticated Portal Roles"
      icon="settings"
    />
  `,
})
export class ContractorSettingsComponent {}
