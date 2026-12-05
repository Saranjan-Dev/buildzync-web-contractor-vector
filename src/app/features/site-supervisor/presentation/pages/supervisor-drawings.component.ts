import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FeaturePlaceholderComponent } from '../../../../shared/components';

@Component({
  selector: 'app-supervisor-drawings',
  standalone: true,
  imports: [FeaturePlaceholderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-feature-placeholder
      screenId="CON-SCR-030"
      title="Permitted Drawings & Revisions"
      subtitle="Inspect approved construction drawings and revision history scoped to assigned projects."
      roleScope="SiteSupervisor / SiteEngineer"
      icon="file-text"
    />
  `,
})
export class SupervisorDrawingsViewComponent {}
