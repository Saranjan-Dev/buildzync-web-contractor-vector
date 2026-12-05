import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FeaturePlaceholderComponent } from '../../../../shared/components';

@Component({
  selector: 'app-supervisor-tasks',
  standalone: true,
  imports: [FeaturePlaceholderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-feature-placeholder
      screenId="CON-SCR-028"
      title="Field Work Tasks & Rectifications"
      subtitle="Update assigned task progress, flag blockers, attach photo evidence, and complete rectification work."
      roleScope="SiteSupervisor / SiteEngineer"
      icon="check-circle"
    />
  `,
})
export class SupervisorTasksComponent {}
