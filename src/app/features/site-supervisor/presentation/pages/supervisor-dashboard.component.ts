import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FeaturePlaceholderComponent } from '../../../../shared/components';

@Component({
  selector: 'app-supervisor-dashboard',
  standalone: true,
  imports: [FeaturePlaceholderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-feature-placeholder
      screenId="CON-SCR-025"
      title="Field Operations Dashboard"
      subtitle="Today's assigned work plan, active site instructions, and pending daily field submissions."
      roleScope="SiteSupervisor / SiteEngineer"
      icon="grid"
    />
  `,
})
export class SupervisorDashboardComponent {}
