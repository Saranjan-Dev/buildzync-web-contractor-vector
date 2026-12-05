import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { ProposeVariationPayload, VariationRequest } from '../../../../data/models';
import { BzIconComponent, EmptyStateComponent, StatusBadgeComponent } from '../../../../shared/components';

@Component({
  selector: 'app-workspace-variations-tab',
  standalone: true,
  imports: [DecimalPipe, FormsModule, BzIconComponent, StatusBadgeComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="var-head">
      <div>
        <h2 class="bz-card-title">Scope Variations & Contract Ledger Impact</h2>
        <p class="bz-page-subtitle">
          Contract value adjusts strictly once after formal Owner App approval. Chat messages never modify contract sums.
        </p>
      </div>
      <button
        type="button"
        class="bz-btn bz-btn-primary bz-btn-sm"
        (click)="showForm.set(!showForm())"
      >
        <app-bz-icon name="plus" [size]="15" />
        <span>{{ showForm() ? 'Close Form' : 'Propose Variation' }}</span>
      </button>
    </div>

    @if (showForm()) {
      <form class="bz-card var-form" (ngSubmit)="submitVariation()">
        <h3 class="bz-card-title">New Scope Variation Proposal</h3>
        <div class="var-form-grid">
          <div>
            <label class="bz-label" for="var-title">Variation Title</label>
            <input
              id="var-title"
              class="bz-input"
              name="title"
              [ngModel]="title()"
              (ngModelChange)="title.set($event)"
              placeholder="e.g. VO-03: Additional Retaining Wall Drainage"
              required
            />
          </div>
          <div>
            <label class="bz-label" for="var-cost">Cost Impact (LKR)</label>
            <input
              id="var-cost"
              type="number"
              class="bz-input"
              name="cost"
              [ngModel]="costImpactLkr()"
              (ngModelChange)="costImpactLkr.set(+$event)"
            />
          </div>
          <div>
            <label class="bz-label" for="var-days">Schedule Impact (+Days)</label>
            <input
              id="var-days"
              type="number"
              class="bz-input"
              name="days"
              [ngModel]="daysImpact()"
              (ngModelChange)="daysImpact.set(+$event)"
            />
          </div>
        </div>
        <div class="var-reason-field">
          <label class="bz-label" for="var-reason">Technical Justification</label>
          <textarea
            id="var-reason"
            class="bz-textarea"
            rows="2"
            name="reason"
            [ngModel]="reason()"
            (ngModelChange)="reason.set($event)"
            placeholder="Describe site condition or Owner-requested specification change..."
            required
          ></textarea>
        </div>
        <div class="var-actions">
          <button type="submit" class="bz-btn bz-btn-primary" [disabled]="busy() || !title().trim() || !reason().trim()">
            Create Assessed Variation
          </button>
        </div>
      </form>
    }

    <div class="var-list">
      @for (item of variations(); track item.id) {
        <article class="bz-card">
          <div class="var-card-head">
            <div>
              <h3 class="bz-card-title">{{ item.title }}</h3>
              <p class="bz-page-subtitle">{{ item.reason }}</p>
            </div>
            <div class="var-metrics">
              <span class="bz-money var-delta">+LKR {{ item.costImpactLkr | number: '1.0-0' }}</span>
              <span class="var-days">+{{ item.daysImpact }} days</span>
              <app-status-badge [status]="item.status" />
            </div>
          </div>

          <ul class="var-lines">
            @for (line of item.lineItems; track line.id) {
              <li>
                <span>{{ line.description }}</span>
                <span class="bz-money">LKR {{ line.costDeltaLkr | number: '1.0-0' }}</span>
              </li>
            }
          </ul>

          <div class="var-footer">
            <span class="var-ledger-flag">
              {{ item.appliedToContract ? 'Applied to Contract Sum' : 'Pending Owner Decision (Not Yet Applied)' }}
            </span>
            @if (item.status === 'Assessed' || item.status === 'Draft') {
              <button
                type="button"
                class="bz-btn bz-btn-primary bz-btn-sm"
                [disabled]="busy()"
                (click)="submitToOwner.emit(item.id)"
              >
                Submit to Owner for Approval
              </button>
            }
          </div>
        </article>
      } @empty {
        <app-empty-state
          icon="layers"
          title="No Scope Variations"
          description="Proposed contractor or owner-requested scope variations will appear here."
        />
      }
    </div>
  `,
  styles: [
    `
      .var-head {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 12px;
        margin-bottom: 14px;
      }
      .var-form {
        margin-bottom: 16px;
      }
      .var-form-grid {
        display: grid;
        grid-template-columns: 2fr 1fr 1fr;
        gap: 12px;
        margin-top: 12px;
        @media (max-width: 780px) {
          grid-template-columns: 1fr;
        }
      }
      .var-reason-field {
        margin-top: 12px;
      }
      .var-actions {
        margin-top: 12px;
        display: flex;
        justify-content: flex-end;
      }
      .var-list {
        display: grid;
        gap: 12px;
      }
      .var-card-head {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 12px;
        flex-wrap: wrap;
      }
      .var-metrics {
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .var-delta {
        font-weight: 700;
        color: var(--bz-slate-900);
      }
      .var-days {
        font-size: 0.75rem;
        font-weight: 600;
        color: var(--bz-text-secondary);
      }
      .var-lines {
        list-style: none;
        padding: 0;
        margin: 12px 0;
        border-top: 1px solid var(--bz-slate-200);
        li {
          display: flex;
          justify-content: space-between;
          padding: 8px 0;
          border-bottom: 1px solid var(--bz-slate-200);
          font-size: 0.8125rem;
        }
      }
      .var-footer {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
      }
      .var-ledger-flag {
        font-size: 0.75rem;
        font-weight: 600;
        color: var(--bz-text-secondary);
      }
    `,
  ],
})
export class WorkspaceVariationsTabComponent {
  readonly variations = input<readonly VariationRequest[]>([]);
  readonly busy = input<boolean>(false);

  readonly proposeVariation = output<ProposeVariationPayload>();
  readonly submitToOwner = output<string>();

  readonly showForm = signal<boolean>(false);
  readonly title = signal<string>('');
  readonly reason = signal<string>('');
  readonly costImpactLkr = signal<number>(250000);
  readonly daysImpact = signal<number>(3);

  submitVariation(): void {
    const title = this.title().trim();
    const reason = this.reason().trim();
    if (!title || !reason) return;

    this.proposeVariation.emit({
      title,
      reason,
      costImpactLkr: this.costImpactLkr(),
      daysImpact: this.daysImpact(),
      lineItems: [{ description: title, costDeltaLkr: this.costImpactLkr() }],
    });

    this.title.set('');
    this.reason.set('');
    this.showForm.set(false);
  }
}
