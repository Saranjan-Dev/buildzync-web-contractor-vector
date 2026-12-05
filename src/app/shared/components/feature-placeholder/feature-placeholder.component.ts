import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { EmptyStateComponent } from '../empty-state/empty-state.component';
import { StatusBadgeComponent } from '../status-badge/status-badge.component';

@Component({
  selector: 'app-feature-placeholder',
  standalone: true,
  imports: [EmptyStateComponent, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="bz-placeholder-page">
      <header class="bz-page-header">
        <div>
          <div class="bz-placeholder-badges">
            <span class="bz-screen-tag">{{ screenId() }}</span>
            <app-status-badge [status]="'Planned'" [customLabel]="roleScope()" />
          </div>
          <h1 class="bz-page-title">{{ title() }}</h1>
          <p class="bz-page-subtitle">{{ subtitle() }}</p>
        </div>
      </header>

      <div class="bz-card">
        <app-empty-state
          [icon]="icon()"
          [title]="title() + ' Module Ready'"
          [description]="description()"
        />
      </div>
    </section>
  `,
  styles: [
    `
      .bz-placeholder-badges {
        display: flex;
        align-items: center;
        gap: var(--bz-space-2);
        margin-bottom: var(--bz-space-2);
      }

      .bz-screen-tag {
        display: inline-flex;
        align-items: center;
        padding: 2px 8px;
        border-radius: var(--bz-radius-xs);
        background: var(--bz-slate-900);
        color: #ffffff;
        font-family: var(--bz-font-mono);
        font-size: 0.6875rem;
        font-weight: 700;
      }
    `,
  ],
})
export class FeaturePlaceholderComponent {
  readonly screenId = input.required<string>();
  readonly title = input.required<string>();
  readonly subtitle = input.required<string>();
  readonly roleScope = input<string>('Contractor Portal');
  readonly icon = input<string>('layers');
  readonly description = input<string>(
    'Feature module scaffolded cleanly and awaiting API contract wiring.',
  );
}
