import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FeaturePlaceholderComponent } from '../../../../shared/components';

@Component({
  selector: 'app-supervisor-daily-reports',
  standalone: true,
  imports: [FeaturePlaceholderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-feature-placeholder
      screenId="CON-SCR-030"
      title="Daily Site Reports & Logs"
      subtitle="Prepare and submit daily progress reports, weather conditions, and site photo evidence for PM review."
      roleScope="SiteSupervisor / SiteEngineer"
      icon="calendar"
    />
  `,
})
export class SupervisorDailyReportsComponent {}
