import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FeaturePlaceholderComponent } from '../../../../shared/components';

@Component({
  selector: 'app-staff-management',
  standalone: true,
  imports: [FeaturePlaceholderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-feature-placeholder
      screenId="CON-SCR-013"
      title="Site Staff & Team Access"
      subtitle="Invite Site Supervisors, manage project-scoped assignments, and revoke access with mandatory audit notes."
      roleScope="ContractorPM"
      icon="users"
    />
  `,
})
export class StaffManagementComponent {}
