import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FeaturePlaceholderComponent } from '../../../../shared/components';

@Component({
  selector: 'app-contractor-dashboard',
  standalone: true,
  imports: [FeaturePlaceholderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-feature-placeholder
      screenId="CON-SCR-009"
      title="Contractor Command Dashboard"
      subtitle="Executive KPI summary, active projects progress, and immediate PM action queue."
      roleScope="ContractorPM"
      icon="grid"
    />
  `,
})
export class ContractorDashboardComponent {}
