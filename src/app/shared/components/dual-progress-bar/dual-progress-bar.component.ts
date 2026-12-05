import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-dual-progress-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="bz-dual-progress">
      <div class="bz-dual-progress__row">
        <span class="bz-dual-progress__label">
          <span class="bz-dual-progress__dot bz-dual-progress__dot--reported"></span>
          {{ reportedLabel() }}
        </span>
        <strong class="bz-dual-progress__pct">{{ clampedReported() }}%</strong>
      </div>
      <div class="bz-dual-progress__track" role="progressbar" [attr.aria-valuenow]="clampedReported()" aria-valuemin="0" aria-valuemax="100">
        <div
          class="bz-dual-progress__fill bz-dual-progress__fill--reported"
          [style.width.%]="clampedReported()"
        ></div>
        <div
          class="bz-dual-progress__fill bz-dual-progress__fill--accepted"
          [style.width.%]="clampedAccepted()"
        ></div>
      </div>
      <div class="bz-dual-progress__row bz-dual-progress__row--sub">
        <span class="bz-dual-progress__label">
          <span class="bz-dual-progress__dot bz-dual-progress__dot--accepted"></span>
          {{ acceptedLabel() }}
        </span>
        <strong class="bz-dual-progress__pct bz-dual-progress__pct--accepted">
          {{ clampedAccepted() }}%
        </strong>
      </div>
    </div>
  `,
  styles: [
    `
      .bz-dual-progress {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }

      .bz-dual-progress__row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        font-size: 0.75rem;
        color: var(--bz-text-secondary);
      }

      .bz-dual-progress__row--sub {
        font-size: 0.7rem;
      }

      .bz-dual-progress__label {
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }

      .bz-dual-progress__dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        display: inline-block;

        &--reported {
          background: var(--bz-orange);
        }

        &--accepted {
          background: var(--bz-emerald);
        }
      }

      .bz-dual-progress__pct {
        font-family: var(--bz-font-mono);
        font-size: 0.75rem;
        color: var(--bz-slate-900);

        &--accepted {
          color: var(--bz-success-text);
        }
      }

      .bz-dual-progress__track {
        position: relative;
        height: 8px;
        border-radius: var(--bz-radius-pill);
        background: var(--bz-slate-100);
        overflow: hidden;
      }

      .bz-dual-progress__fill {
        position: absolute;
        inset: 0 auto 0 0;
        border-radius: var(--bz-radius-pill);
        transition: width 240ms var(--bz-ease);

        &--reported {
          background: rgba(255, 122, 0, 0.35);
        }

        &--accepted {
          background: var(--bz-emerald);
        }
      }
    `,
  ],
})
export class DualProgressBarComponent {
  readonly reportedPercent = input<number>(0);
  readonly acceptedPercent = input<number>(0);
  readonly reportedLabel = input<string>('Reported Progress');
  readonly acceptedLabel = input<string>('Owner Accepted');

  readonly clampedReported = computed(() =>
    Math.min(100, Math.max(0, Math.round(this.reportedPercent()))),
  );
  readonly clampedAccepted = computed(() =>
    Math.min(100, Math.max(0, Math.round(this.acceptedPercent()))),
  );
}
