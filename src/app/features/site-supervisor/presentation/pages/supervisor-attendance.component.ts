import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FeaturePlaceholderComponent } from '../../../../shared/components';

@Component({
  selector: 'app-supervisor-attendance',
  standalone: true,
  imports: [FeaturePlaceholderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-feature-placeholder
      screenId="CON-SCR-029"
      title="Workforce Roll Call & Attendance"
      subtitle="Record daily worker attendance (Present, Half Day, Absent) and submit audited muster corrections."
      roleScope="SiteSupervisor / SiteEngineer"
      icon="user-check"
    />
  `,
})
export class SupervisorAttendanceComponent {}
