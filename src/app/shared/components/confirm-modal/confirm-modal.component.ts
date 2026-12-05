import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  HostListener,
  input,
  output,
  signal,
} from '@angular/core';
import { BzIconComponent } from '../bz-icon/bz-icon.component';

@Component({
  selector: 'app-confirm-modal',
  standalone: true,
  imports: [BzIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (isOpen()) {
      <div
        class="bz-modal-backdrop"
        role="presentation"
        (click)="onBackdropClick($event)"
      >
        <div
          class="bz-modal"
          role="dialog"
          aria-modal="true"
          [attr.aria-labelledby]="'confirm-modal-title'"
        >
          <div class="bz-confirm-header">
            <div class="bz-confirm-title-row">
              <span class="bz-confirm-icon" [class]="'bz-confirm-icon--' + variant()">
                <app-bz-icon
                  [name]="variant() === 'primary' ? 'check-circle' : 'alert-triangle'"
                  [size]="18"
                />
              </span>
              <h2 id="confirm-modal-title" class="bz-card-title">{{ title() }}</h2>
            </div>
            <button
              type="button"
              class="bz-btn bz-btn-ghost bz-btn-sm"
              aria-label="Close modal"
              (click)="onCancel()"
            >
              <app-bz-icon name="x" [size]="16" />
            </button>
          </div>

          <div class="bz-confirm-body">
            <p class="bz-confirm-message">{{ message() }}</p>

            @if (requireReason()) {
              <div class="bz-confirm-reason">
                <label class="bz-label" for="confirm-modal-reason">
                  {{ reasonLabel() }} <span aria-hidden="true">*</span>
                </label>
                <textarea
                  id="confirm-modal-reason"
                  class="bz-textarea"
                  rows="3"
                  [placeholder]="reasonPlaceholder()"
                  [value]="reasonText()"
                  (input)="onReasonInput($event)"
                ></textarea>
                @if (reasonText().trim().length > 0 && reasonText().trim().length < 5) {
                  <p class="bz-confirm-hint">Please provide at least 5 characters for audit trail.</p>
                }
              </div>
            }
          </div>

          <div class="bz-confirm-footer">
            <button
              type="button"
              class="bz-btn bz-btn-secondary"
              (click)="onCancel()"
            >
              {{ cancelLabel() }}
            </button>
            <button
              type="button"
              class="bz-btn"
              [class]="confirmBtnClass()"
              [disabled]="!canConfirm()"
              (click)="onConfirm()"
            >
              {{ confirmLabel() }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .bz-confirm-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: var(--bz-space-4) var(--bz-space-5);
        border-bottom: 1px solid var(--bz-slate-200);
      }

      .bz-confirm-title-row {
        display: flex;
        align-items: center;
        gap: var(--bz-space-3);
      }

      .bz-confirm-icon {
        width: 34px;
        height: 34px;
        border-radius: var(--bz-radius-sm);
        display: inline-flex;
        align-items: center;
        justify-content: center;

        &--primary {
          background: var(--bz-orange-soft);
          color: var(--bz-orange);
        }

        &--warning {
          background: var(--bz-warning-soft);
          color: var(--bz-warning);
        }

        &--danger {
          background: var(--bz-danger-soft);
          color: var(--bz-danger);
        }
      }

      .bz-confirm-body {
        padding: var(--bz-space-5);
        overflow-y: auto;
      }

      .bz-confirm-message {
        margin: 0;
        color: var(--bz-text-secondary);
        font-size: 0.875rem;
        line-height: 1.55;
      }

      .bz-confirm-reason {
        margin-top: var(--bz-space-4);
      }

      .bz-confirm-hint {
        margin: var(--bz-space-1) 0 0;
        font-size: 0.75rem;
        color: var(--bz-danger);
      }

      .bz-confirm-footer {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: var(--bz-space-3);
        padding: var(--bz-space-4) var(--bz-space-5);
        border-top: 1px solid var(--bz-slate-200);
        background: var(--bz-slate-50);
      }
    `,
  ],
})
export class ConfirmModalComponent {
  readonly isOpen = input<boolean>(false);
  readonly title = input<string>('Confirm Action');
  readonly message = input<string>('');
  readonly confirmLabel = input<string>('Confirm');
  readonly cancelLabel = input<string>('Cancel');
  readonly variant = input<'primary' | 'danger' | 'warning'>('primary');
  readonly requireReason = input<boolean>(false);
  readonly reasonLabel = input<string>('Audit Reason');
  readonly reasonPlaceholder = input<string>('Enter reason for audit record...');

  readonly confirmed = output<string>();
  readonly cancelled = output<void>();

  readonly reasonText = signal<string>('');

  readonly canConfirm = computed(() => {
    if (!this.requireReason()) {
      return true;
    }
    return this.reasonText().trim().length >= 5;
  });

  readonly confirmBtnClass = computed(() => {
    switch (this.variant()) {
      case 'danger':
        return 'bz-btn-danger';
      case 'warning':
        return 'bz-btn-primary';
      default:
        return 'bz-btn-primary';
    }
  });

  constructor() {
    effect(() => {
      if (!this.isOpen()) {
        this.reasonText.set('');
      }
    });
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.isOpen()) {
      this.onCancel();
    }
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.onCancel();
    }
  }

  onReasonInput(event: Event): void {
    const target = event.target as HTMLTextAreaElement;
    this.reasonText.set(target.value);
  }

  onConfirm(): void {
    if (!this.canConfirm()) {
      return;
    }
    const reason = this.reasonText().trim();
    this.reasonText.set('');
    this.confirmed.emit(reason);
  }

  onCancel(): void {
    this.reasonText.set('');
    this.cancelled.emit();
  }
}
