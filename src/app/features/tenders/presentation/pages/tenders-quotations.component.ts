import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FeaturePlaceholderComponent } from '../../../../shared/components';

@Component({
  selector: 'app-tenders-quotations',
  standalone: true,
  imports: [FeaturePlaceholderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-feature-placeholder
      screenId="CON-SCR-012"
      title="Tenders, Direct Requests & Agreements"
      subtitle="Respond to Owner tender invitations, acknowledge scope addenda, build itemised BOQ quotes, and confirm agreements."
      roleScope="ContractorPM"
      icon="clipboard"
    />
  `,
})
export class TendersQuotationsComponent {}
