import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FeaturePlaceholderComponent } from '../../../../shared/components';

@Component({
  selector: 'app-supervisor-sites',
  standalone: true,
  imports: [FeaturePlaceholderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-feature-placeholder
      screenId="CON-SCR-026"
      title="Assigned Construction Sites"
      subtitle="Projects explicitly assigned to your field account with redacted commercial details."
      roleScope="SiteSupervisor / SiteEngineer"
      icon="building"
    />
  `,
})
export class SupervisorSitesComponent {}
