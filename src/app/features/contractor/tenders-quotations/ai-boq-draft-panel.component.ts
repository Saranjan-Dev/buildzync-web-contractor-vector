import { DecimalPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ContractorAiService } from '../../../core/services/contractor-ai.service';
import { ToastService } from '../../../core/services/toast.service';
import type { AiBoqDraftInput, AiBoqDraftResult } from '../../../data/models';
import { BzIconComponent, StatusBadgeComponent } from '../../../shared/components';

@Component({
  selector: 'app-ai-boq-draft-panel',
  standalone: true,
  imports: [DecimalPipe, FormsModule, BzIconComponent, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="aib-panel bz-card-compact">
      <div class="aib-head">
        <div>
          <h4 class="bz-card-title">
            <app-bz-icon name="sparkles" [size]="16" />
            AI BOQ Draft Assistant (Company AI Vault RAG)
          </h4>
          <p class="bz-page-subtitle">
            Generates a draft itemised BOQ grounded in your firm's private AI Vault rates. PM review is required before formal submission.
          </p>
        </div>
        <button type="button" class="bz-btn bz-btn-ghost bz-btn-sm" (click)="closePanel.emit()">
          <app-bz-icon name="x" [size]="15" />
        </button>
      </div>

      <div class="aib-grid">
        <div>
          <label class="bz-label" for="aib-area">Area (Sq. Ft.)</label>
          <input
            id="aib-area"
            type="number"
            min="50"
            class="bz-input"
            [ngModel]="areaSqFt()"
            (ngModelChange)="areaSqFt.set(+$event || 1500)"
          />
        </div>
        <div>
          <label class="bz-label" for="aib-finish">Finish Tier</label>
          <select
            id="aib-finish"
            class="bz-select"
            [ngModel]="finishTier()"
            (ngModelChange)="finishTier.set($event)"
          >
            <option value="Economy">Economy</option>
            <option value="Standard">Standard</option>
            <option value="Luxury">Luxury</option>
          </select>
        </div>
        <div>
          <label class="bz-label" for="aib-strategy">Bid Strategy</label>
          <select
            id="aib-strategy"
            class="bz-select"
            [ngModel]="bidStrategy()"
            (ngModelChange)="bidStrategy.set($event)"
          >
            <option value="StandardVault">Standard Vault Rates</option>
            <option value="Competitive">Competitive Bid</option>
            <option value="Premium">Premium Margin</option>
          </select>
        </div>
        <div>
          <label class="bz-label" for="aib-oh">Overhead %</label>
          <input
            id="aib-oh"
            type="number"
            min="0"
            max="40"
            class="bz-input"
            [ngModel]="overheadPct()"
            (ngModelChange)="overheadPct.set(+$event || 0)"
          />
        </div>
        <div>
          <label class="bz-label" for="aib-margin">Target Margin %</label>
          <input
            id="aib-margin"
            type="number"
            min="0"
            max="50"
            class="bz-input"
            [ngModel]="targetMarginPct()"
            (ngModelChange)="targetMarginPct.set(+$event || 0)"
          />
        </div>
      </div>

      <div class="aib-scope">
        <label class="bz-label" for="aib-scope">Additional Scope / BOQ Notes (Optional)</label>
        <textarea
          id="aib-scope"
          rows="2"
          class="bz-textarea"
          [ngModel]="scopeText()"
          (ngModelChange)="scopeText.set($event)"
          placeholder="Specify structural system, soil conditions, MEP allowances, or special fixtures..."
        ></textarea>
      </div>

      <div class="aib-checks">
        <label class="aib-check">
          <input
            type="checkbox"
            [ngModel]="useCompanyAiVault()"
            (ngModelChange)="useCompanyAiVault.set($event)"
          />
          <span>Ground pricing with Company AI Vault</span>
        </label>
        <label class="aib-check">
          <input
            type="checkbox"
            [ngModel]="markUnclearFixturesUnpriced()"
            (ngModelChange)="markUnclearFixturesUnpriced.set($event)"
          />
          <span>Mark unclear fixtures as Unpriced</span>
        </label>
        <button
          type="button"
          class="bz-btn bz-btn-primary bz-btn-sm"
          [disabled]="generating()"
          (click)="generate()"
        >
          <app-bz-icon name="sparkles" [size]="14" />
          <span>{{ generating() ? 'Drafting BOQ...' : 'Generate AI BOQ Draft' }}</span>
        </button>
      </div>

      @if (errorMessage(); as err) {
        <div class="bz-banner bz-banner--danger aib-alert" role="alert">
          <app-bz-icon name="alert-triangle" [size]="15" />
          <span>{{ err }}</span>
        </div>
      }

      @if (draftResult(); as res) {
        <div class="aib-result">
          <div class="aib-kpis">
            <div class="bz-card-compact">
              <span class="aib-kpi-label">Direct Cost</span>
              <strong class="bz-money">LKR {{ res.estimatedDirectCostLkr | number: '1.0-0' }}</strong>
            </div>
            <div class="bz-card-compact">
              <span class="aib-kpi-label">Overhead</span>
              <strong class="bz-money">LKR {{ res.overheadLkr | number: '1.0-0' }}</strong>
            </div>
            <div class="bz-card-compact">
              <span class="aib-kpi-label">Projected Margin</span>
              <strong class="bz-money">LKR {{ res.projectedMarginLkr | number: '1.0-0' }}</strong>
            </div>
            <div class="bz-card-compact">
              <span class="aib-kpi-label">Total Estimated Bid</span>
              <strong class="bz-money">LKR {{ res.totalEstimatedBidLkr | number: '1.0-0' }}</strong>
            </div>
          </div>

          <div class="bz-banner bz-banner--warning aib-alert">
            <app-bz-icon name="shield" [size]="15" />
            <span>
              {{ res.disclaimer }} ({{ res.recommendedDurationMonths }} mo · {{ res.totalTokens }} tokens)
            </span>
          </div>

          @if (res.missingInformation.length > 0) {
            <div class="aib-missing">
              <strong>Missing Information / Assumptions to Verify:</strong>
              <ul>
                @for (m of res.missingInformation; track m) {
                  <li>{{ m }}</li>
                }
              </ul>
            </div>
          }

          @if (res.vaultReferences.length > 0) {
            <div class="aib-refs">
              <span class="aib-kpi-label">Vault Rate References:</span>
              @for (vr of res.vaultReferences; track vr.chunkId) {
                <span class="aib-ref-pill">{{ vr.documentTitle }} ({{ vr.docType }})</span>
              }
            </div>
          }

          <div class="aib-table-wrap">
            <table class="bz-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Stage &amp; Description</th>
                  <th>Qty</th>
                  <th style="text-align: right">Amount (LKR)</th>
                </tr>
              </thead>
              <tbody>
                @for (li of res.lineItems; track li.itemCode + '_' + li.sortOrder) {
                  <tr>
                    <td><code>{{ li.itemCode }}</code></td>
                    <td>
                      <strong>{{ li.stage }}</strong> — {{ li.description }}
                    </td>
                    <td>{{ li.quantity }} {{ li.unit }}</td>
                    <td style="text-align: right">
                      @if (li.isUnpriced || li.amountLkr === null) {
                        <app-status-badge status="Pending" customLabel="Unpriced" [showDot]="false" />
                      } @else {
                        <span class="bz-money">LKR {{ li.amountLkr | number: '1.0-0' }}</span>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <div class="aib-apply-row">
            <button
              type="button"
              class="bz-btn bz-btn-success btn-sm"
              (click)="applyDraft.emit(res)"
            >
              <app-bz-icon name="check-circle" [size]="15" />
              <span>Apply Draft to Quotation Builder</span>
            </button>
          </div>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .aib-panel {
        background: var(--bz-slate-50);
        margin-bottom: 14px;
      }
      .aib-head {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 10px;
      }
      .aib-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
        gap: 10px;
        margin-top: 10px;
      }
      .aib-scope {
        margin-top: 10px;
      }
      .aib-checks {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
        margin-top: 10px;
      }
      .aib-check {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-size: 0.8125rem;
      }
      .aib-alert {
        margin-top: 10px;
      }
      .aib-result {
        margin-top: 12px;
        padding-top: 12px;
        border-top: 1px solid var(--bz-border);
      }
      .aib-kpis {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
        gap: 10px;
      }
      .aib-kpi-label {
        display: block;
        font-size: 0.72rem;
        color: var(--bz-text-secondary);
        font-weight: 600;
      }
      .aib-missing {
        margin-top: 10px;
        font-size: 0.8rem;
        ul {
          margin: 4px 0 0 18px;
          padding: 0;
        }
      }
      .aib-refs {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
        margin-top: 10px;
      }
      .aib-ref-pill {
        padding: 2px 8px;
        border-radius: var(--bz-radius-pill);
        background: var(--bz-surface);
        border: 1px solid var(--bz-border);
        font-size: 0.72rem;
        font-weight: 600;
      }
      .aib-table-wrap {
        overflow-x: auto;
        margin-top: 10px;
        max-height: 280px;
      }
      .aib-apply-row {
        margin-top: 12px;
        display: flex;
        justify-content: flex-end;
      }
    `,
  ],
})
export class AiBoqDraftPanelComponent {
  private readonly contractorAiService = inject(ContractorAiService);
  private readonly toast = inject(ToastService);

  readonly projectId = input<string>('');
  readonly tenderId = input<string>('');
  readonly projectTitle = input<string>('');
  readonly projectCategory = input<string>('Residential');
  readonly district = input<string>('');

  readonly applyDraft = output<AiBoqDraftResult>();
  readonly closePanel = output<void>();

  readonly areaSqFt = signal<number>(2400);
  readonly finishTier = signal<string>('Standard');
  readonly bidStrategy = signal<string>('StandardVault');
  readonly overheadPct = signal<number>(10);
  readonly targetMarginPct = signal<number>(15);
  readonly scopeText = signal<string>('');
  readonly useCompanyAiVault = signal<boolean>(true);
  readonly markUnclearFixturesUnpriced = signal<boolean>(false);

  readonly generating = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);
  readonly draftResult = signal<AiBoqDraftResult | null>(null);

  generate(): void {
    this.errorMessage.set(null);
    this.generating.set(true);

    this.contractorAiService
      .generateBoqDraft({
        projectId: this.projectId() || undefined,
        tenderId: this.tenderId() || undefined,
        projectTitle: this.projectTitle() || undefined,
        projectType: this.mapProjectType(this.projectCategory()),
        district: this.district() || undefined,
        areaSqFt: this.areaSqFt(),
        scopeText: this.scopeText() || undefined,
        finishTier: this.finishTier(),
        bidStrategy: this.bidStrategy(),
        overheadPct: this.overheadPct(),
        targetMarginPct: this.targetMarginPct(),
        markUnclearFixturesUnpriced: this.markUnclearFixturesUnpriced(),
        useCompanyAiVault: this.useCompanyAiVault(),
      })
      .subscribe({
        next: (result) => {
          this.draftResult.set(result);
          this.generating.set(false);
          this.toast.success('AI BOQ Draft Ready', 'Review proposed lines and apply to your quotation.');
        },
        error: (err) => {
          this.generating.set(false);
          this.errorMessage.set(err?.message || 'Unable to generate AI BOQ draft.');
        },
      });
  }

  private mapProjectType(raw: string): AiBoqDraftInput['projectType'] {
    switch (raw) {
      case 'Commercial':
      case 'Industrial':
      case 'Villa':
      case 'Renovation':
        return raw;
      default:
        return 'Residential';
    }
  }
}
