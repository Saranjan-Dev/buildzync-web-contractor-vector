import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { BzIconComponent } from '../bz-icon/bz-icon.component';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  imports: [BzIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="bz-empty-state">
      <div class="bz-empty-state__icon" aria-hidden="true">
        <app-bz-icon [name]="icon()" [size]="24" />
      </div>
      <h3 class="bz-empty-state__title">{{ title() }}</h3>
      @if (description()) {
        <p class="bz-empty-state__desc">{{ description() }}</p>
      }
      @if (actionLabel()) {
        <button
          type="button"
          class="bz-btn bz-btn-primary bz-btn-sm bz-empty-state__cta"
          (click)="action.emit()"
        >
          {{ actionLabel() }}
        </button>
      }
    </div>
  `,
  styles: [
    `
      .bz-empty-state {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        text-align: center;
        padding: var(--bz-space-8) var(--bz-space-5);
        border: 1px dashed var(--bz-border-strong);
        border-radius: var(--bz-radius-md);
        background: var(--bz-slate-50);
      }

      .bz-empty-state__icon {
        width: 48px;
        height: 48px;
        border-radius: 50%;
        background: var(--bz-surface);
        border: 1px solid var(--bz-slate-200);
        color: var(--bz-slate-500);
        display: flex;
        align-items: center;
        justify-content: center;
        margin-bottom: var(--bz-space-3);
      }

      .bz-empty-state__title {
        margin: 0;
        font-family: var(--bz-font-display);
        font-size: 0.9375rem;
        font-weight: 700;
        color: var(--bz-slate-900);
      }

      .bz-empty-state__desc {
        margin: var(--bz-space-1) 0 0;
        max-width: 420px;
        font-size: 0.8125rem;
        color: var(--bz-text-muted);
      }

      .bz-empty-state__cta {
        margin-top: var(--bz-space-4);
      }
    `,
  ],
})
export class EmptyStateComponent {
  readonly icon = input<string>('inbox');
  readonly title = input.required<string>();
  readonly description = input<string>('');
  readonly actionLabel = input<string>('');

  readonly action = output<void>();
}
