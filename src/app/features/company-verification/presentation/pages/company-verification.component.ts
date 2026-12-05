import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FeaturePlaceholderComponent } from '../../../../shared/components';

@Component({
  selector: 'app-company-verification',
  standalone: true,
  imports: [FeaturePlaceholderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-feature-placeholder
      screenId="CON-SCR-010"
      title="Company Profile & Business Verification"
      subtitle="Manage public contractor directory profile, CIDA/BRN compliance documents, and formal verification appeals."
      roleScope="ContractorPM"
      icon="shield"
    />
  `,
})
export class CompanyVerificationComponent {}
