import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FeaturePlaceholderComponent } from '../../../../shared/components';

@Component({
  selector: 'app-supervisor-gate-receipts',
  standalone: true,
  imports: [FeaturePlaceholderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-feature-placeholder
      screenId="CON-SCR-030"
      title="Gate Material Receipts (GRN)"
      subtitle="Attest physical site deliveries, record accepted/damaged quantities, and upload delivery note photos."
      roleScope="SiteSupervisor (Receiving) / SiteEngineer (View)"
      icon="truck"
    />
  `,
})
export class SupervisorGateReceiptsComponent {}
