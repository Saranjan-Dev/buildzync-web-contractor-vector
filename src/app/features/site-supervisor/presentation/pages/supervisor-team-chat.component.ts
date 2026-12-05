import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FeaturePlaceholderComponent } from '../../../../shared/components';

@Component({
  selector: 'app-supervisor-team-chat',
  standalone: true,
  imports: [FeaturePlaceholderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-feature-placeholder
      screenId="CON-SCR-030"
      title="Internal Site Team Communication"
      subtitle="Coordinate site execution updates with your Project Manager (Owner–Contractor channel remains PM-only)."
      roleScope="SiteSupervisor / SiteEngineer"
      icon="message-square"
    />
  `,
})
export class SupervisorTeamChatComponent {}
