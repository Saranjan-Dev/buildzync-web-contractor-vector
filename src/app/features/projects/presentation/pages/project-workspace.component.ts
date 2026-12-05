import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { FeaturePlaceholderComponent } from '../../../../shared/components';

@Component({
  selector: 'app-project-workspace',
  standalone: true,
  imports: [FeaturePlaceholderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-feature-placeholder
      screenId="CON-SCR-017..024"
      title="Project Workspace Command Center"
      subtitle="WBS & Milestones, Workforce & Reports, Materials & Receipts, Finance & Claims (PM), Drawings, Variations (PM), and Handover."
      roleScope="ContractorPM / Assigned Staff"
      icon="layers"
      [description]="'Scoped workspace ready for project ID: ' + projectId() + ' (tab: ' + (tab() || 'planning') + ')'"
    />
  `,
})
export class ProjectWorkspaceComponent {
  readonly projectId = input<string>('');
  readonly tab = input<string>('planning');
}
