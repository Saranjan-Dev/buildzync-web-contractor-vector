import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { FeaturePlaceholderComponent } from '../../../../shared/components';

@Component({
  selector: 'app-supervisor-project-workspace',
  standalone: true,
  imports: [FeaturePlaceholderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-feature-placeholder
      screenId="CON-SCR-027"
      title="Scoped Site Execution Workspace"
      subtitle="Unified field execution hub for tasks, workforce attendance, daily reports, gate receipts, drawings, and internal team chat."
      roleScope="SiteSupervisor / SiteEngineer (Assigned)"
      icon="layers"
      [description]="'Assigned site ID: ' + projectId() + ' (tab: ' + (tab() || 'tasks') + ')'"
    />
  `,
})
export class SupervisorProjectWorkspaceComponent {
  readonly projectId = input<string>('');
  readonly tab = input<string>('tasks');
}
