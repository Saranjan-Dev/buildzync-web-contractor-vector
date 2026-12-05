import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ToastService } from '../../../core/services/toast.service';
import { BzIconComponent } from '../bz-icon/bz-icon.component';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  imports: [BzIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="bz-toast-stack" aria-live="polite" aria-atomic="true">
      @for (toast of toastService.toasts(); track toast.id) {
        <div
          class="bz-toast"
          [class]="'bz-toast bz-toast--' + toast.type"
          role="status"
          (click)="toastService.dismiss(toast.id)"
        >
          <div class="bz-toast__content">
            <div class="bz-toast__title">{{ toast.title }}</div>
            @if (toast.message) {
              <div class="bz-toast__message">{{ toast.message }}</div>
            }
          </div>
          <button
            type="button"
            class="bz-toast__close"
            aria-label="Dismiss notification"
            (click)="toastService.dismiss(toast.id); $event.stopPropagation()"
          >
            <app-bz-icon name="x" [size]="14" />
          </button>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .bz-toast-stack {
        position: fixed;
        top: 18px;
        right: 18px;
        z-index: 9999;
        display: flex;
        flex-direction: column;
        gap: var(--bz-space-2);
        width: min(360px, calc(100vw - 36px));
        pointer-events: none;
      }

      .bz-toast {
        pointer-events: auto;
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: var(--bz-space-3);
        padding: var(--bz-space-3) var(--bz-space-4);
        background: var(--bz-surface);
        border: 1px solid var(--bz-slate-200);
        border-left-width: 4px;
        border-radius: var(--bz-radius-sm);
        box-shadow: var(--bz-shadow-md);
        cursor: pointer;
      }

      .bz-toast--success {
        border-left-color: var(--bz-emerald);
      }

      .bz-toast--error {
        border-left-color: var(--bz-red);
      }

      .bz-toast--warning {
        border-left-color: var(--bz-amber);
      }

      .bz-toast--info {
        border-left-color: var(--bz-info);
      }

      .bz-toast__title {
        font-size: 0.8125rem;
        font-weight: 700;
        color: var(--bz-slate-900);
      }

      .bz-toast__message {
        margin-top: 2px;
        font-size: 0.75rem;
        color: var(--bz-text-secondary);
      }

      .bz-toast__close {
        background: transparent;
        border: 0;
        padding: 2px;
        color: var(--bz-slate-400);
        cursor: pointer;

        &:hover {
          color: var(--bz-slate-700);
        }
      }
    `,
  ],
})
export class ToastContainerComponent {
  readonly toastService = inject(ToastService);
}
