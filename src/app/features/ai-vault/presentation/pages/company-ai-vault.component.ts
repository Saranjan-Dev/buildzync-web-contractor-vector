import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FeaturePlaceholderComponent } from '../../../../shared/components';

@Component({
  selector: 'app-company-ai-vault',
  standalone: true,
  imports: [FeaturePlaceholderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-feature-placeholder
      screenId="CON-SCR-031"
      title="Company AI Pricing & Knowledge Vault"
      subtitle="Private company rate cards, historical BOQ knowledge documents, and AI-assisted quotation drafting."
      roleScope="ContractorPM Only"
      icon="sparkles"
    />
  `,
})
export class CompanyAiVaultComponent {}
