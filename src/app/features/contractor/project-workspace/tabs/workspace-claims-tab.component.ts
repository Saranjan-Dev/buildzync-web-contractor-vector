import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type {
  ContractorCostPlanLine,
  CreateClaimPayload,
  ExternalPaymentRecord,
  Milestone,
  MilestoneClaim,
  VerifyExternalPaymentPayload,
} from '../../../../data/models';
import { BzIconComponent, EmptyStateComponent, StatusBadgeComponent } from '../../../../shared/components';

@Component({
  selector: 'app-workspace-claims-tab',
  standalone: true,
  imports: [DecimalPipe, FormsModule, BzIconComponent, StatusBadgeComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="bz-banner bz-banner--info clm-banner">
      <app-bz-icon name="shield" [size]="18" />
      <div>
        <strong>External Bank Settlement Protocol:</strong> BuildZync never initiates bank transfers.
        Owners attach bank transfer remittance proof in the Owner App; Contractor PMs verify actual bank credit and issue an official receipt (<code>REC-...</code>).
      </div>
    </div>

    <div class="clm-kpi-row">
      <div class="bz-kpi-card">
        <div class="clm-kpi-label">Verified Cash Received</div>
        <div class="bz-kpi-value bz-money">LKR {{ verifiedTotal() | number: '1.0-0' }}</div>
      </div>
      <div class="bz-kpi-card">
        <div class="clm-kpi-label">Awaiting PM Bank Verification</div>
        <div class="bz-kpi-value bz-money">LKR {{ awaitingVerificationTotal() | number: '1.0-0' }}</div>
      </div>
      <div class="bz-kpi-card">
        <div class="clm-kpi-label">Draft / Submitted Claims</div>
        <div class="bz-kpi-value bz-money">LKR {{ openClaimsTotal() | number: '1.0-0' }}</div>
      </div>
    </div>

    <div class="clm-head">
      <h2 class="bz-card-title">Progress Claims & Payment Verification</h2>
      <button
        type="button"
        class="bz-btn bz-btn-primary bz-btn-sm"
        (click)="showComposer.set(!showComposer())"
      >
        <app-bz-icon name="plus" [size]="15" />
        <span>{{ showComposer() ? 'Close Claim Composer' : 'New Draft Claim' }}</span>
      </button>
    </div>

    @if (showComposer()) {
      <form class="bz-card clm-form" (ngSubmit)="submitNewClaim()">
        <h3 class="bz-card-title">Compose Draft Milestone Claim</h3>
        <div class="clm-form-grid">
          <div>
            <label class="bz-label" for="clm-ms">Milestone</label>
            <select
              id="clm-ms"
              class="bz-select"
              name="milestoneId"
              [ngModel]="selectedMilestoneId()"
              (ngModelChange)="milestoneOverrideId.set($event)"
            >
              @for (ms of milestones(); track ms.id) {
                <option [value]="ms.id">M{{ ms.sequenceNo }}: {{ ms.title }}</option>
              }
            </select>
          </div>
          <div>
            <label class="bz-label" for="clm-cat">Claim Category</label>
            <select
              id="clm-cat"
              class="bz-select"
              name="claimCategory"
              [ngModel]="claimCategory()"
              (ngModelChange)="claimCategory.set($event)"
            >
              <option value="MilestoneProgress">Milestone Progress</option>
              <option value="MaterialAdvance">Material Advance</option>
              <option value="LabourDraw">Labour Draw</option>
              <option value="MachineryExtra">Machinery Extra</option>
            </select>
          </div>
          <div>
            <label class="bz-label" for="clm-base">Planned Base (LKR)</label>
            <input
              id="clm-base"
              type="number"
              class="bz-input"
              name="baseCost"
              [ngModel]="plannedBaseCostLkr()"
              (ngModelChange)="plannedBaseCostLkr.set(+$event)"
            />
          </div>
          <div>
            <label class="bz-label" for="clm-var">Approved Variation (LKR)</label>
            <input
              id="clm-var"
              type="number"
              class="bz-input"
              name="varCost"
              [ngModel]="variationExtraCostLkr()"
              (ngModelChange)="variationExtraCostLkr.set(+$event)"
            />
          </div>
          <div>
            <label class="bz-label" for="clm-ev">Evidence Pack Title</label>
            <input
              id="clm-ev"
              class="bz-input"
              name="evidence"
              [ngModel]="supportingEvidenceTitle()"
              (ngModelChange)="supportingEvidenceTitle.set($event)"
              placeholder="e.g. Interim Valuation #03 + QS Certificate"
            />
          </div>
        </div>
        <div class="clm-form-actions">
          <button type="submit" class="bz-btn bz-btn-primary" [disabled]="busy() || plannedBaseCostLkr() <= 0">
            Save Draft Claim
          </button>
        </div>
      </form>
    }

    <div class="clm-stack">
      @for (claim of claims(); track claim.id) {
        <article class="bz-card">
          <div class="clm-card-head">
            <div>
              <span class="clm-cat">{{ claim.claimCategory || 'MilestoneProgress' }}</span>
              <h3 class="bz-card-title">{{ claim.milestoneTitle }}</h3>
              <p class="bz-page-subtitle">
                {{ claim.supportingEvidenceTitle }} · Submitted {{ claim.submittedAt.slice(0, 10) }}
              </p>
            </div>
            <div class="clm-right">
              <div class="bz-kpi-value bz-money">LKR {{ claim.claimAmountLkr | number: '1.0-0' }}</div>
              <app-status-badge [status]="claim.status" />
            </div>
          </div>

          @if (claim.ownerDecisionNotes) {
            <p class="clm-note">{{ claim.ownerDecisionNotes }}</p>
          }

          @if (paymentForClaim(claim.id); as pay) {
            <div class="clm-pay-box">
              <span><strong>Owner Remittance:</strong> {{ pay.paymentMethod }} · Ref <code>{{ pay.referenceNumber }}</code></span>
              <span class="bz-money">Sent: LKR {{ pay.amountSentLkr | number: '1.0-0' }} ({{ pay.dateSent }})</span>
            </div>
          }

          <div class="clm-actions">
            @if (claim.status === 'Draft') {
              <button
                type="button"
                class="bz-btn bz-btn-primary bz-btn-sm"
                [disabled]="busy()"
                (click)="submitClaim.emit(claim.id)"
              >
                Submit Claim to Owner
              </button>
            }

            @if (claim.status === 'PaidByOwner') {
              <div class="clm-verify-row">
                <input
                  type="text"
                  class="bz-input"
                  [ngModel]="receiptNumbers()[claim.id] || 'REC-2026-0092'"
                  (ngModelChange)="setReceiptNo(claim.id, $event)"
                  placeholder="Official Receipt No (REC-...)"
                />
                <button
                  type="button"
                  class="bz-btn bz-btn-success bz-btn-sm"
                  [disabled]="busy()"
                  (click)="onVerify(claim, false)"
                >
                  Verify Bank Credit & Issue Receipt
                </button>
                <button
                  type="button"
                  class="bz-btn bz-btn-danger bz-btn-sm"
                  [disabled]="busy()"
                  (click)="onVerify(claim, true)"
                >
                  Flag Discrepancy
                </button>
              </div>
            }

            @if (claim.receiptNumber) {
              <span class="clm-receipt-pill">Official Receipt: {{ claim.receiptNumber }}</span>
            }
          </div>
        </article>
      } @empty {
        <app-empty-state
          icon="dollar-sign"
          title="No Claims Raised Yet"
          description="Compose a draft milestone progress claim above once field progress is verified."
        />
      }
    </div>

    <!-- Internal Cost Plan (PM Only) -->
    <section class="bz-card clm-cost-card">
      <h3 class="bz-card-title">Internal Cost Plan vs. Actuals (PM Only)</h3>
      <p class="bz-page-subtitle">Strictly hidden from Project Owners and Site Supervisors.</p>
      <div class="clm-table-wrap">
        <table class="bz-table">
          <thead>
            <tr>
              <th>Cost Category</th>
              <th>Internal Estimate</th>
              <th>Actual Spent</th>
              <th>Committed POs</th>
              <th>Variance</th>
            </tr>
          </thead>
          <tbody>
            @for (line of costPlanLines(); track line.category) {
              <tr>
                <td><strong>{{ line.category }}</strong></td>
                <td class="bz-money">LKR {{ line.internalEstimateLkr | number: '1.0-0' }}</td>
                <td class="bz-money">LKR {{ line.actualSpentLkr | number: '1.0-0' }}</td>
                <td class="bz-money">LKR {{ line.committedPoLkr | number: '1.0-0' }}</td>
                <td class="bz-money">
                  LKR {{ (line.internalEstimateLkr - line.actualSpentLkr - line.committedPoLkr) | number: '1.0-0' }}
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </section>
  `,
  styles: [
    `
      .clm-banner {
        margin-bottom: 16px;
      }
      .clm-kpi-row {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 14px;
        margin-bottom: 16px;
        @media (max-width: 900px) {
          grid-template-columns: 1fr;
        }
      }
      .clm-kpi-label {
        font-size: 0.75rem;
        font-weight: 600;
        color: var(--bz-text-secondary);
        margin-bottom: 4px;
      }
      .clm-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        margin-bottom: 12px;
      }
      .clm-form {
        margin-bottom: 16px;
      }
      .clm-form-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
        gap: 12px;
        margin-top: 12px;
      }
      .clm-form-actions {
        margin-top: 12px;
        display: flex;
        justify-content: flex-end;
      }
      .clm-stack {
        display: grid;
        gap: 12px;
        margin-bottom: 16px;
      }
      .clm-card-head {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 12px;
        flex-wrap: wrap;
      }
      .clm-cat {
        font-size: 0.6875rem;
        font-weight: 700;
        text-transform: uppercase;
        color: var(--bz-orange-hover);
      }
      .clm-right {
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 6px;
      }
      .clm-note {
        margin: 8px 0 0;
        font-size: 0.8125rem;
        color: var(--bz-text-secondary);
      }
      .clm-pay-box {
        margin-top: 10px;
        padding: 10px 12px;
        background: var(--bz-slate-50);
        border: 1px solid var(--bz-border);
        border-radius: var(--bz-radius-xs);
        display: flex;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
      }
      .clm-actions {
        margin-top: 12px;
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .clm-verify-row {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
        width: 100%;
        input {
          max-width: 220px;
        }
      }
      .clm-receipt-pill {
        padding: 4px 10px;
        border-radius: var(--bz-radius-pill);
        background: var(--bz-success-soft);
        color: var(--bz-success-text);
        font-size: 0.75rem;
        font-weight: 700;
      }
      .clm-table-wrap {
        overflow-x: auto;
        margin-top: 12px;
      }
    `,
  ],
})
export class WorkspaceClaimsTabComponent {
  readonly milestones = input<readonly Milestone[]>([]);
  readonly claims = input<readonly MilestoneClaim[]>([]);
  readonly externalPayments = input<readonly ExternalPaymentRecord[]>([]);
  readonly costPlanLines = input<readonly ContractorCostPlanLine[]>([]);
  readonly busy = input<boolean>(false);

  readonly createClaim = output<CreateClaimPayload>();
  readonly submitClaim = output<string>();
  readonly verifyPayment = output<{ claimId: string; payload: VerifyExternalPaymentPayload }>();

  readonly showComposer = signal<boolean>(false);
  readonly milestoneOverrideId = signal<string>('');
  readonly claimCategory = signal<NonNullable<MilestoneClaim['claimCategory']>>('MilestoneProgress');
  readonly plannedBaseCostLkr = signal<number>(5500000);
  readonly variationExtraCostLkr = signal<number>(0);
  readonly supportingEvidenceTitle = signal<string>('Interim Valuation & Site Evidence Pack');
  readonly receiptNumbers = signal<Record<string, string>>({});

  readonly selectedMilestoneId = computed(
    () => this.milestoneOverrideId() || this.milestones()[0]?.id || '',
  );

  readonly verifiedTotal = computed(() =>
    this.claims()
      .filter((c) => c.status === 'PaymentVerified')
      .reduce((sum, c) => sum + c.claimAmountLkr, 0),
  );

  readonly awaitingVerificationTotal = computed(() =>
    this.claims()
      .filter((c) => c.status === 'PaidByOwner')
      .reduce((sum, c) => sum + c.claimAmountLkr, 0),
  );

  readonly openClaimsTotal = computed(() =>
    this.claims()
      .filter((c) => c.status === 'Draft' || c.status === 'Submitted' || c.status === 'Approved')
      .reduce((sum, c) => sum + c.claimAmountLkr, 0),
  );

  paymentForClaim(claimId: string): ExternalPaymentRecord | undefined {
    return this.externalPayments().find((p) => p.claimId === claimId);
  }

  setReceiptNo(claimId: string, val: string): void {
    this.receiptNumbers.update((prev) => ({ ...prev, [claimId]: val }));
  }

  onVerify(claim: MilestoneClaim, isDiscrepancy: boolean): void {
    const receiptNumber = this.receiptNumbers()[claim.id] || `REC-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    this.verifyPayment.emit({
      claimId: claim.id,
      payload: {
        amountAcknowledgedLkr: claim.claimAmountLkr,
        receiptNumber,
        isDiscrepancy,
        disputeNotes: isDiscrepancy ? 'Bank statement credit amount mismatch.' : undefined,
      },
    });
  }

  submitNewClaim(): void {
    const msId = this.selectedMilestoneId();
    if (!msId) return;
    this.createClaim.emit({
      milestoneId: msId,
      claimCategory: this.claimCategory(),
      plannedBaseCostLkr: this.plannedBaseCostLkr(),
      variationExtraCostLkr: this.variationExtraCostLkr(),
      unforeseenExtraCostLkr: 0,
      extraCostReason: this.variationExtraCostLkr() > 0 ? 'Approved variation adjustment included.' : null,
      supportingEvidenceTitle: this.supportingEvidenceTitle(),
    });
    this.showComposer.set(false);
  }
}
