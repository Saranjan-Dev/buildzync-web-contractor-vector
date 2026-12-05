import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FeaturePlaceholderComponent } from '../../../../shared/components';

@Component({
  selector: 'app-projects-portfolio',
  standalone: true,
  imports: [FeaturePlaceholderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-feature-placeholder
      screenId="CON-SCR-011"
      title="Projects Portfolio"
      subtitle="Browse managed construction projects, create contractor-initiated builds, and manage owner link invitations."
      roleScope="ContractorPM"
      icon="building"
    />
  `,
})
export class ProjectsPortfolioComponent {}
