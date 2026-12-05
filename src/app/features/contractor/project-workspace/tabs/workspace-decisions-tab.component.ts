import { DecimalPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { OwnerDecisionsService } from '../../../../core/services/owner-decisions.service';
import { ToastService } from '../../../../core/services/toast.service';
import type { OwnerFinishDecision } from '../../../../data/models';
import {
  BzIconComponent,
  EmptyStateComponent,
  StatusBadgeComponent,
} from '../../../../shared/components';

interface DraftDecisionOption {
  readonly key: string;
  label: string;
  brand: string;
  specification: string;
  costDeltaLkr: number;
  leadTimeDays: number;
  isRecommended: boolean;
}

@Component({
  selector: 'app-workspace-decisions-tab',
  standalone: true,
  imports: [DecimalPipe, FormsModule, BzIconComponent, EmptyStateComponent, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="dec-head">
      <div>
        <h2 class="bz-card-title">Owner Finish Decisions</h2>
        <p class="bz-page-subtitle">
          Publish curated finish options with minor-unit LKR cost deltas and lead times for Project Owner selection.
        </p>
      </div>
      <div class="dec-head-actions">
        <select
          class="bz-select dec-filter"
          [ngModel]="statusFilter()"
          (ngModelChange)="statusFilter.set($event)"
        >
          <option value="ALL">All Statuses</option>
          <option value="PendingOwnerSelection">Pending Selection</option>
          <option value="Selected">Selected</option>
          <option value="ClarificationRequested">Clarification Requested</option>
          <option value="Rejected">Rejected</option>
        </select>
        <button
          type="button"
          class="bz-btn bz-btn-primary bz-btn-sm"
          (click)="showForm.set(!showForm())"
        >
          <app-bz-icon name="plus" [size]="14" />
          <span>{{ showForm() ? 'Close Composer' : 'New Finish Decision' }}</span>
        </button>
      </div>
    </div>

    @if (showForm()) {
      <form class="bz-card dec-form" (ngSubmit)="submitDecision()">
        <h3 class="bz-card-title">Create Curated Finish Decision Item</h3>
        <div class="dec-grid">
          <div>
            <label class="bz-label" for="dec-title">Decision Title *</label>
            <input
              id="dec-title"
              class="bz-input"
              name="decTitle"
              [ngModel]="title()"
              (ngModelChange)="title.set($event)"
              placeholder="e.g. Master Bathroom Floor & Wall Porcelain Tiles"
              required
            />
          </div>
          <div>
            <label class="bz-label" for="dec-cat">Category *</label>
            <select
              id="dec-cat"
              class="bz-select"
              name="decCategory"
              [ngModel]="category()"
              (ngModelChange)="category.set($event)"
            >
              <option value="Flooring & Tiling">Flooring &amp; Tiling</option>
              <option value="Sanitaryware">Sanitaryware</option>
              <option value="Kitchen & Joinery">Kitchen &amp; Joinery</option>
              <option value="Paint & Exterior Finishes">Paint &amp; Exterior Finishes</option>
              <option value="Electrical & Lighting">Electrical &amp; Lighting</option>
              <option value="Doors & Windows">Doors &amp; Windows</option>
            </select>
          </div>
          <div>
            <label class="bz-label" for="dec-due">Decision Due Date</label>
            <input
              id="dec-due"
              type="date"
              class="bz-input"
              name="decDue"
              [ngModel]="dueDate()"
              (ngModelChange)="dueDate.set($event)"
            />
          </div>
        </div>

        <div class="dec-desc-row">
          <label class="bz-label" for="dec-desc">Scope &amp; Baseline Allowance Notes</label>
          <textarea
            id="dec-desc"
            rows="2"
            class="bz-textarea"
            name="decDesc"
            [ngModel]="description()"
            (ngModelChange)="description.set($event)"
            placeholder="Describe baseline BOQ allowance and selection deadline impact..."
          ></textarea>
        </div>

        <div class="dec-options-head">
          <strong>Curated Options (1–10)</strong>
          <button
            type="button"
            class="bz-btn bz-btn-secondary bz-btn-sm"
            [disabled]="draftOptions().length >= 10"
            (click)="addOption()"
          >
            <app-bz-icon name="plus" [size]="14" />
            <span>Add Option</span>
          </button>
        </div>

        <div class="dec-options-edit">
          @for (opt of draftOptions(); track opt.key; let i = $index) {
            <div class="bz-card-compact dec-opt-row">
              <div class="dec-opt-grid">
                <div>
                  <label class="bz-label">Option {{ i + 1 }} Label *</label>
                  <input
                    class="bz-input"
                    [value]="opt.label"
                    (input)="updateOption(opt.key, 'label', $any($event.target).value)"
                    placeholder="e.g. Rocell Matte Grey 600x600"
                  />
                </div>
                <div>
                  <label class="bz-label">Brand</label>
                  <input
                    class="bz-input"
                    [value]="opt.brand"
                    (input)="updateOption(opt.key, 'brand', $any($event.target).value)"
                    placeholder="e.g. Rocell / Lanka Tiles"
                  />
                </div>
                <div>
                  <label class="bz-label">Cost Delta (LKR, +/-)</label>
                  <input
                    type="number"
                    class="bz-input bz-money"
                    [value]="opt.costDeltaLkr"
                    (input)="updateOption(opt.key, 'costDeltaLkr', +$any($event.target).value || 0)"
                  />
                </div>
                <div>
                  <label class="bz-label">Lead Time (Days)</label>
                  <input
                    type="number"
                    min="0"
                    max="365"
                    class="bz-input"
                    [value]="opt.leadTimeDays"
                    (input)="updateOption(opt.key, 'leadTimeDays', +$any($event.target).value || 0)"
                  />
                </div>
                <div>
                  <label class="bz-label">Specification</label>
                  <input
                    class="bz-input"
                    [value]="opt.specification"
                    (input)="updateOption(opt.key, 'specification', $any($event.target).value)"
                    placeholder="Finish / model code"
                  />
                </div>
              </div>
              <div class="dec-opt-foot">
                <label class="dec-check">
                  <input
                    type="checkbox"
                    [checked]="opt.isRecommended"
                    (change)="updateOption(opt.key, 'isRecommended', $any($event.target).checked)"
                  />
                  <span>Recommended by Contractor</span>
                </label>
                <button
                  type="button"
                  class="bz-btn bz-btn-ghost bz-btn-sm"
                  [disabled]="draftOptions().length <= 1"
                  (click)="removeOption(opt.key)"
                >
                  Remove
                </button>
              </div>
            </div>
          }
        </div>

        <div class="dec-actions-end">
          <button
            type="submit"
            class="bz-btn bz-btn-primary bz-btn-sm"
            [disabled]="busy() || title().trim().length < 3"
          >
            Publish Decision to Owner App
          </button>
        </div>
      </form>
    }

    @if (loading()) {
      <div class="bz-card">Loading owner finish decisions...</div>
    } @else {
      <div class="dec-stack">
        @for (d of filteredDecisions(); track d.id) {
          <article class="bz-card">
            <div class="dec-card-head">
              <div>
                <span class="dec-code">{{ d.decisionCode }} · {{ d.category }}</span>
                <h3 class="bz-card-title">{{ d.title }}</h3>
                @if (d.description) {
                  <p class="bz-page-subtitle">{{ d.description }}</p>
                }
              </div>
              <div class="dec-right">
                <app-status-badge [status]="d.status" />
                @if (d.dueDate) {
                  <span class="dec-due">Due {{ d.dueDate }}</span>
                }
              </div>
            </div>

            @if (d.ownerNotes) {
              <div class="bz-banner bz-banner--info dec-owner-note">
                <app-bz-icon name="message-square" [size]="15" />
                <span><strong>Owner Note:</strong> {{ d.ownerNotes }}</span>
              </div>
            }

            <div class="dec-options-grid">
              @for (opt of d.options; track opt.id) {
                <div
                  class="bz-card-compact dec-option-card"
                  [class.is-selected]="d.selectedOptionId === opt.id"
                >
                  <div class="dec-option-top">
                    <strong>{{ opt.label }}</strong>
                    @if (d.selectedOptionId === opt.id) {
                      <app-status-badge status="Selected" />
                    } @else if (opt.isRecommended) {
                      <span class="dec-rec-pill">Recommended</span>
                    }
                  </div>
                  @if (opt.brand || opt.specification) {
                    <p class="dec-opt-spec">
                      {{ opt.brand }} {{ opt.brand && opt.specification ? '·' : '' }} {{ opt.specification }}
                    </p>
                  }
                  <div class="dec-opt-meta">
                    <span class="bz-money">
                      @if (opt.costDeltaLkr > 0) {
                        +LKR {{ opt.costDeltaLkr | number: '1.0-0' }}
                      } @else if (opt.costDeltaLkr < 0) {
                        -LKR {{ (-opt.costDeltaLkr) | number: '1.0-0' }}
                      } @else {
                        No Cost Delta
                      }
                    </span>
                    <span>Lead: {{ opt.leadTimeDays }}d</span>
                  </div>
                </div>
              }
            </div>
          </article>
        } @empty {
          <app-empty-state
            icon="layers"
            title="No Finish Decisions Published"
            description="Create curated finish options above so the Project Owner can choose tiles, fixtures, or paint finishes."
          />
        }
      </div>
    }
  `,
  styles: [
    `
      .dec-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        flex-wrap: wrap;
        margin-bottom: 12px;
      }
      .dec-head-actions {
        display: flex;
        gap: 8px;
        align-items: center;
        flex-wrap: wrap;
      }
      .dec-filter {
        max-width: 185px;
      }
      .dec-form {
        margin-bottom: 14px;
      }
      .dec-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
        gap: 10px;
        margin-top: 10px;
      }
      .dec-desc-row {
        margin-top: 10px;
      }
      .dec-options-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin: 14px 0 8px;
      }
      .dec-options-edit {
        display: grid;
        gap: 10px;
      }
      .dec-opt-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
        gap: 8px;
      }
      .dec-opt-foot {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-top: 8px;
      }
      .dec-check {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-size: 0.8125rem;
      }
      .dec-actions-end {
        margin-top: 12px;
        display: flex;
        justify-content: flex-end;
      }
      .dec-stack {
        display: grid;
        gap: 12px;
      }
      .dec-card-head {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 12px;
        flex-wrap: wrap;
      }
      .dec-code {
        font-size: 0.7rem;
        font-weight: 700;
        text-transform: uppercase;
        color: var(--bz-orange-hover);
      }
      .dec-right {
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 4px;
      }
      .dec-due {
        font-size: 0.72rem;
        color: var(--bz-text-secondary);
      }
      .dec-owner-note {
        margin-top: 10px;
      }
      .dec-options-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
        gap: 10px;
        margin-top: 12px;
      }
      .dec-option-card {
        background: var(--bz-slate-50);
        &.is-selected {
          border-color: var(--bz-success-border);
          background: var(--bz-success-soft);
        }
      }
      .dec-option-top {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 6px;
      }
      .dec-rec-pill {
        font-size: 0.68rem;
        font-weight: 700;
        padding: 2px 8px;
        border-radius: var(--bz-radius-pill);
        background: var(--bz-orange-soft);
        color: var(--bz-orange-hover);
      }
      .dec-opt-spec {
        margin: 6px 0;
        font-size: 0.78rem;
        color: var(--bz-text-secondary);
      }
      .dec-opt-meta {
        display: flex;
        justify-content: space-between;
        font-size: 0.8rem;
        font-weight: 600;
        margin-top: 6px;
      }
    `,
  ],
})
export class WorkspaceDecisionsTabComponent {
  private readonly decisionsService = inject(OwnerDecisionsService);
  private readonly toast = inject(ToastService);

  readonly projectId = input.required<string>();

  readonly loading = signal<boolean>(true);
  readonly busy = signal<boolean>(false);
  readonly showForm = signal<boolean>(false);
  readonly statusFilter = signal<string>('ALL');
  readonly decisions = signal<readonly OwnerFinishDecision[]>([]);

  readonly title = signal<string>('');
  readonly category = signal<string>('Flooring & Tiling');
  readonly description = signal<string>('');
  readonly dueDate = signal<string>('');
  readonly draftOptions = signal<DraftDecisionOption[]>([
    {
      key: 'opt_1',
      label: 'Standard Porcelain Finish',
      brand: 'Lanka Tiles',
      specification: '600x600mm Matte',
      costDeltaLkr: 0,
      leadTimeDays: 7,
      isRecommended: true,
    },
    {
      key: 'opt_2',
      label: 'Premium Large-Format Finish',
      brand: 'Rocell',
      specification: '800x800mm Polished',
      costDeltaLkr: 145000,
      leadTimeDays: 14,
      isRecommended: false,
    },
  ]);

  readonly filteredDecisions = computed(() => {
    const f = this.statusFilter();
    const list = this.decisions() ?? [];
    return f === 'ALL' ? list : list.filter((d) => d.status === f);
  });

  constructor() {
    effect(() => {
      const pid = this.projectId();
      if (pid) {
        this.loadDecisions(pid);
      }
    });
  }

  addOption(): void {
    this.draftOptions.update((opts) => [
      ...opts,
      {
        key: `opt_${Date.now()}_${opts.length}`,
        label: '',
        brand: '',
        specification: '',
        costDeltaLkr: 0,
        leadTimeDays: 7,
        isRecommended: false,
      },
    ]);
  }

  removeOption(key: string): void {
    this.draftOptions.update((opts) => opts.filter((o) => o.key !== key));
  }

  updateOption(
    key: string,
    field: keyof Omit<DraftDecisionOption, 'key'>,
    value: string | number | boolean,
  ): void {
    this.draftOptions.update((opts) =>
      opts.map((o) => (o.key === key ? { ...o, [field]: value } : o)),
    );
  }

  submitDecision(): void {
    const pid = this.projectId();
    const validOptions = this.draftOptions().filter((o) => o.label.trim().length >= 2);
    if (!pid || this.title().trim().length < 3 || validOptions.length === 0) {
      this.toast.warning('Enter a decision title and at least one option label.');
      return;
    }

    this.busy.set(true);
    this.decisionsService
      .createDecision(pid, {
        title: this.title(),
        category: this.category(),
        description: this.description() || undefined,
        dueDate: this.dueDate() || undefined,
        options: validOptions.map((o) => ({
          label: o.label,
          brand: o.brand || undefined,
          specification: o.specification || undefined,
          costDeltaLkr: o.costDeltaLkr,
          leadTimeDays: o.leadTimeDays,
          isRecommended: o.isRecommended,
        })),
      })
      .subscribe({
        next: (created) => {
          this.decisions.update((prev) => [created, ...prev]);
          this.title.set('');
          this.description.set('');
          this.dueDate.set('');
          this.showForm.set(false);
          this.busy.set(false);
          this.toast.success(`Decision ${created.decisionCode} published to Project Owner.`);
        },
        error: (err) => {
          this.busy.set(false);
          this.toast.error(err?.message || 'Unable to create finish decision.');
        },
      });
  }

  private loadDecisions(projectId: string): void {
    this.loading.set(true);
    this.decisionsService.listDecisions(projectId).subscribe({
      next: (list) => {
        this.decisions.set(list ?? []);
        this.loading.set(false);
      },
      error: () => {
        this.decisions.set([]);
        this.loading.set(false);
      },
    });
  }
}
