import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FeaturePlaceholderComponent } from '../../../../shared/components';

@Component({
  selector: 'app-client-directory',
  standalone: true,
  imports: [FeaturePlaceholderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-feature-placeholder
      screenId="CON-SCR-014"
      title="Clients & Project Owners Directory"
      subtitle="Inspect client relationships, signed agreements, claim status, and direct communication shortcuts."
      roleScope="ContractorPM"
      icon="briefcase"
    />
  `,
})
export class ClientDirectoryComponent {}
