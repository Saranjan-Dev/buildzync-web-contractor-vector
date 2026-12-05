import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FeaturePlaceholderComponent } from '../../../../shared/components';

@Component({
  selector: 'app-contractor-notifications',
  standalone: true,
  imports: [FeaturePlaceholderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-feature-placeholder
      screenId="CON-SCR-015"
      title="Notifications Center"
      subtitle="Role-filtered commercial, verification, and site operations notifications with deep-link routing."
      roleScope="ContractorPM / Assigned Staff"
      icon="bell"
    />
  `,
})
export class ContractorNotificationsComponent {}
