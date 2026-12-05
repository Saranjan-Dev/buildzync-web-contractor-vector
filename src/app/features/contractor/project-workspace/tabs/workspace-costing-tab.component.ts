import { DecimalPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { CostingService } from '../../../../core/services/costing.service';
import { ProcurementService } from '../../../../core/services/procurement.service';
import { ToastService } from '../../../../core/services/toast.service';
import type {
  ContractorCostingSummary,
  ContractorExpensePaymentMode,
  CostPlanItem,
  InternalContractorExpense,
  MachineryRateUnit,
  MachineryRentalItem,
  MachineryRentalStatus,
  Milestone,
  ProcurementVendor,
} from '../../../../data/models';
import {
  BzIconComponent,
  EmptyStateComponent,
  StatusBadgeComponent,
} from '../../../../shared/components';

type CostingSubTab = 'plan' | 'expenses' | 'machinery';

@Component({
  selector: 'app-workspace-costing-tab',
  standalone: true,
  imports: [DecimalPipe, FormsModule, BzIconComponent, EmptyStateComponent, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="cst-banner bz-banner bz-banner--info">
      <app-bz-icon name="lock" [size]="18" />
      <div>
        <strong>Internal Contractor Costing (PM Only):</strong> Budgets, site disbursements,
        machinery hire rates, and projected profit margins are strictly private to your contracting
        organisation and never exposed to Project Owners or Site Supervisors.
      </div>
    </div>

    @if (loading()) {
      <div class="bz-card">Loading internal costing ledger...</div>
    } @else {
      @if (summary(); as s) {
        <div class="cst-kpi-grid">
          <div class="bz-kpi-card">
            <div class="cst-kpi-label">Revised Contract Value</div>
            <div class="bz-kpi-value bz-money">LKR {{ s.revisedContractValueLkr | number: '1.0-0' }}</div>
            <div class="cst-kpi-sub">Paid by Owner: LKR {{ s.ownerVerifiedPaidLkr | number: '1.0-0' }}</div>
          </div>
          <div class="bz-kpi-card">
            <div class="cst-kpi-label">Planned Cost Budget</div>
            <div class="bz-kpi-value bz-money">LKR {{ s.totalPlannedCostLkr | number: '1.0-0' }}</div>
            <div class="cst-kpi-sub">{{ s.costPlanLinesCount }} cost plan line(s)</div>
          </div>
          <div class="bz-kpi-card">
            <div class="cst-kpi-label">Total Actual Cost</div>
            <div class="bz-kpi-value bz-money">LKR {{ s.totalActualCostLkr | number: '1.0-0' }}</div>
            <div class="cst-kpi-sub">
              Expenses: LKR {{ s.totalInternalExpensesLkr | number: '1.0-0' }} · Rentals: LKR {{ s.totalMachineryRentalsLkr | number: '1.0-0' }}
            </div>
          </div>
          <div class="bz-kpi-card">
            <div class="cst-kpi-label">Projected Margin</div>
            <div class="bz-kpi-value bz-money">LKR {{ s.projectedMarginLkr | number: '1.0-0' }}</div>
            <div class="cst-kpi-sub">{{ s.projectedMarginPct | number: '1.1-1' }}% margin · {{ s.activeMachineryRentalsCount }} active rental(s)</div>
          </div>
        </div>

        @if (s.categoryBreakdown.length > 0) {
          <section class="bz-card cst-breakdown-card">
            <h3 class="bz-card-title">Cost Category Breakdown</h3>
            <div class="cst-table-wrap">
              <table class="bz-table">
                <thead>
                  <tr>
                    <th>Category</th>
                    <th style="text-align: right">Planned</th>
                    <th style="text-align: right">Committed</th>
                    <th style="text-align: right">Actual</th>
                    <th style="text-align: right">Variance</th>
                  </tr>
                </thead>
                <tbody>
                  @for (row of s.categoryBreakdown; track row.category) {
                    <tr>
                      <td><strong>{{ row.category }}</strong></td>
                      <td class="bz-money" style="text-align: right">LKR {{ row.plannedCostLkr | number: '1.0-0' }}</td>
                      <td class="bz-money" style="text-align: right">LKR {{ row.committedCostLkr | number: '1.0-0' }}</td>
                      <td class="bz-money" style="text-align: right">LKR {{ row.actualCostLkr | number: '1.0-0' }}</td>
                      <td class="bz-money" style="text-align: right">LKR {{ row.varianceLkr | number: '1.0-0' }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </section>
        }
      }

      <div class="cst-subnav">
        <button
          type="button"
          class="bz-pill-btn"
          [class.active]="activeSubTab() === 'plan'"
          (click)="activeSubTab.set('plan')"
        >
          Cost Plan ({{ costPlan().length }})
        </button>
        <button
          type="button"
          class="bz-pill-btn"
          [class.active]="activeSubTab() === 'expenses'"
          (click)="activeSubTab.set('expenses')"
        >
          Site Expenses ({{ expenses().length }})
        </button>
        <button
          type="button"
          class="bz-pill-btn"
          [class.active]="activeSubTab() === 'machinery'"
          (click)="activeSubTab.set('machinery')"
        >
          Machinery Rentals ({{ rentals().length }})
        </button>
      </div>

      @switch (activeSubTab()) {
        @case ('plan') {
          <div class="cst-head">
            <h2 class="bz-card-title">Internal Cost Plan / Budget Lines</h2>
            <button type="button" class="bz-btn bz-btn-primary bz-btn-sm" (click)="showPlanForm.set(!showPlanForm())">
              <app-bz-icon name="plus" [size]="14" />
              <span>{{ showPlanForm() ? 'Close Form' : 'Add Cost Plan Line' }}</span>
            </button>
          </div>

          @if (showPlanForm()) {
            <form class="bz-card cst-form" (ngSubmit)="submitCostPlanLine()">
              <div class="cst-grid">
                <div>
                  <label class="bz-label" for="cp-cat">Category *</label>
                  <input id="cp-cat" class="bz-input" name="cpCat" [ngModel]="cpCategory()" (ngModelChange)="cpCategory.set($event)" placeholder="Civil / MEP / Finishes / Labor" required />
                </div>
                <div>
                  <label class="bz-label" for="cp-sub">Subcategory *</label>
                  <input id="cp-sub" class="bz-input" name="cpSub" [ngModel]="cpSubcategory()" (ngModelChange)="cpSubcategory.set($event)" placeholder="e.g. Ready-Mix Concrete" required />
                </div>
                <div>
                  <label class="bz-label" for="cp-ms">Milestone (Optional)</label>
                  <select id="cp-ms" class="bz-select" name="cpMs" [ngModel]="cpMilestoneId()" (ngModelChange)="cpMilestoneId.set($event)">
                    <option value="">Project-Wide</option>
                    @for (m of milestones(); track m.id) {
                      <option [value]="m.id">M{{ m.sequenceNo }}: {{ m.title }}</option>
                    }
                  </select>
                </div>
                <div>
                  <label class="bz-label" for="cp-planned">Planned Cost (LKR)</label>
                  <input id="cp-planned" type="number" min="0" class="bz-input bz-money" name="cpPlan" [ngModel]="cpPlannedLkr()" (ngModelChange)="cpPlannedLkr.set(+$event || 0)" />
                </div>
                <div>
                  <label class="bz-label" for="cp-committed">Committed Cost (LKR)</label>
                  <input id="cp-committed" type="number" min="0" class="bz-input bz-money" name="cpComm" [ngModel]="cpCommittedLkr()" (ngModelChange)="cpCommittedLkr.set(+$event || 0)" />
                </div>
                <div>
                  <label class="bz-label" for="cp-actual">Actual Cost (LKR)</label>
                  <input id="cp-actual" type="number" min="0" class="bz-input bz-money" name="cpAct" [ngModel]="cpActualLkr()" (ngModelChange)="cpActualLkr.set(+$event || 0)" />
                </div>
              </div>
              <div class="cst-actions-end">
                <button type="submit" class="bz-btn bz-btn-primary bz-btn-sm" [disabled]="busy() || cpCategory().trim().length < 2 || cpSubcategory().trim().length < 2">
                  Save Cost Plan Line
                </button>
              </div>
            </form>
          }

          @if (costPlan().length > 0) {
            <div class="bz-card cst-table-wrap">
              <table class="bz-table">
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Subcategory</th>
                    <th style="text-align: right">Planned</th>
                    <th style="text-align: right">Committed</th>
                    <th style="text-align: right">Actual</th>
                    <th style="text-align: right">Variance</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  @for (item of costPlan(); track item.id) {
                    <tr>
                      <td><strong>{{ item.category }}</strong></td>
                      <td>{{ item.subcategory }}</td>
                      <td class="bz-money" style="text-align: right">LKR {{ item.plannedCostLkr | number: '1.0-0' }}</td>
                      <td class="bz-money" style="text-align: right">LKR {{ item.committedCostLkr | number: '1.0-0' }}</td>
                      <td class="bz-money" style="text-align: right">LKR {{ item.actualCostLkr | number: '1.0-0' }}</td>
                      <td class="bz-money" style="text-align: right">LKR {{ item.varianceLkr | number: '1.0-0' }}</td>
                      <td style="text-align: right">
                        <button type="button" class="bz-btn bz-btn-secondary bz-btn-sm" (click)="startEditCostPlan(item)">
                          Update
                        </button>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>

              @if (editingPlanItem(); as editItem) {
                <div class="cst-edit-box">
                  <h4 class="bz-card-title">Update {{ editItem.category }} — {{ editItem.subcategory }}</h4>
                  <div class="cst-grid">
                    <div>
                      <label class="bz-label">Planned (LKR)</label>
                      <input type="number" min="0" class="bz-input bz-money" [ngModel]="editPlanPlannedLkr()" (ngModelChange)="editPlanPlannedLkr.set(+$event || 0)" />
                    </div>
                    <div>
                      <label class="bz-label">Committed (LKR)</label>
                      <input type="number" min="0" class="bz-input bz-money" [ngModel]="editPlanCommittedLkr()" (ngModelChange)="editPlanCommittedLkr.set(+$event || 0)" />
                    </div>
                    <div>
                      <label class="bz-label">Actual (LKR)</label>
                      <input type="number" min="0" class="bz-input bz-money" [ngModel]="editPlanActualLkr()" (ngModelChange)="editPlanActualLkr.set(+$event || 0)" />
                    </div>
                  </div>
                  <div class="cst-actions-end">
                    <button type="button" class="bz-btn bz-btn-ghost bz-btn-sm" (click)="editingPlanItem.set(null)">Cancel</button>
                    <button type="button" class="bz-btn bz-btn-primary bz-btn-sm" [disabled]="busy()" (click)="saveCostPlanEdit(editItem)">Save Line Update</button>
                  </div>
                </div>
              }
            </div>
          } @else {
            <app-empty-state
              icon="dollar-sign"
              title="No Internal Cost Plan Lines"
              description="Add cost plan budget lines above to track planned vs. committed and actual project costs."
            />
          }
        }

        @case ('expenses') {
          <div class="cst-head">
            <h2 class="bz-card-title">Internal Site Expenses &amp; Disbursements</h2>
            <button type="button" class="bz-btn bz-btn-primary bz-btn-sm" (click)="showExpenseForm.set(!showExpenseForm())">
              <app-bz-icon name="plus" [size]="14" />
              <span>{{ showExpenseForm() ? 'Close Form' : 'Record Expense' }}</span>
            </button>
          </div>

          @if (showExpenseForm()) {
            <form class="bz-card cst-form" (ngSubmit)="submitExpense()">
              <div class="cst-grid">
                <div>
                  <label class="bz-label" for="exp-cat">Category *</label>
                  <input id="exp-cat" class="bz-input" name="expCat" [ngModel]="expCategory()" (ngModelChange)="expCategory.set($event)" placeholder="Materials / Labor / Petty Cash" required />
                </div>
                <div>
                  <label class="bz-label" for="exp-desc">Description *</label>
                  <input id="exp-desc" class="bz-input" name="expDesc" [ngModel]="expDescription()" (ngModelChange)="expDescription.set($event)" placeholder="e.g. Site diesel & generator servicing" required />
                </div>
                <div>
                  <label class="bz-label" for="exp-amt">Amount (LKR) *</label>
                  <input id="exp-amt" type="number" min="1" class="bz-input bz-money" name="expAmt" [ngModel]="expAmountLkr()" (ngModelChange)="expAmountLkr.set(+$event || 0)" />
                </div>
                <div>
                  <label class="bz-label" for="exp-date">Expense Date</label>
                  <input id="exp-date" type="date" class="bz-input" name="expDate" [ngModel]="expDate()" (ngModelChange)="expDate.set($event)" />
                </div>
                <div>
                  <label class="bz-label" for="exp-mode">Payment Mode</label>
                  <select id="exp-mode" class="bz-select" name="expMode" [ngModel]="expPaymentMode()" (ngModelChange)="expPaymentMode.set($event)">
                    <option value="PettyCash">Petty Cash</option>
                    <option value="DirectBankTransfer">Direct Bank Transfer</option>
                    <option value="CorporateCard">Corporate Card</option>
                    <option value="Cheque">Cheque</option>
                  </select>
                </div>
                <div>
                  <label class="bz-label" for="exp-vendor">Vendor (Optional)</label>
                  <select id="exp-vendor" class="bz-select" name="expVendor" [ngModel]="expVendorId()" (ngModelChange)="expVendorId.set($event)">
                    <option value="">Direct / Non-Vendor</option>
                    @for (v of vendors(); track v.id) {
                      <option [value]="v.id">{{ v.name }}</option>
                    }
                  </select>
                </div>
                <div>
                  <label class="bz-label" for="exp-paidto">Paid To</label>
                  <input id="exp-paidto" class="bz-input" name="expPaidTo" [ngModel]="expPaidTo()" (ngModelChange)="expPaidTo.set($event)" placeholder="Payee / supplier name" />
                </div>
                <div>
                  <label class="bz-label" for="exp-ref">Payment Reference</label>
                  <input id="exp-ref" class="bz-input" name="expRef" [ngModel]="expReference()" (ngModelChange)="expReference.set($event)" placeholder="Voucher / transfer ref" />
                </div>
              </div>
              <div class="cst-actions-end">
                <button type="submit" class="bz-btn bz-btn-primary bz-btn-sm" [disabled]="busy() || expAmountLkr() <= 0 || expDescription().trim().length < 2">
                  Record Site Expense
                </button>
              </div>
            </form>
          }

          <div class="cst-stack">
            @for (exp of expenses(); track exp.id) {
              <article class="bz-card cst-row-card">
                <div>
                  <span class="cst-tag">{{ exp.category }} · {{ exp.paymentMode }}</span>
                  <h3 class="bz-card-title">{{ exp.description }}</h3>
                  <p class="bz-page-subtitle">
                    {{ exp.expenseDate }} · Paid to {{ exp.paidTo }}
                    @if (exp.paymentReference) {
                      · Ref {{ exp.paymentReference }}
                    }
                  </p>
                </div>
                <div class="cst-row-right">
                  <strong class="bz-kpi-value bz-money">LKR {{ exp.amountLkr | number: '1.0-0' }}</strong>
                  <button type="button" class="bz-btn bz-btn-danger bz-btn-sm" [disabled]="busy()" (click)="removeExpense(exp.id)">
                    Delete
                  </button>
                </div>
              </article>
            } @empty {
              <app-empty-state
                icon="dollar-sign"
                title="No Internal Expenses Recorded"
                description="Record petty cash, supplier disbursements, or bank-transfer expenses above."
              />
            }
          </div>
        }

        @case ('machinery') {
          <div class="cst-head">
            <h2 class="bz-card-title">Machinery &amp; Equipment Rentals</h2>
            <button type="button" class="bz-btn bz-btn-primary bz-btn-sm" (click)="showRentalForm.set(!showRentalForm())">
              <app-bz-icon name="plus" [size]="14" />
              <span>{{ showRentalForm() ? 'Close Form' : 'Log Machinery Rental' }}</span>
            </button>
          </div>

          @if (showRentalForm()) {
            <form class="bz-card cst-form" (ngSubmit)="submitMachineryRental()">
              <div class="cst-grid">
                <div>
                  <label class="bz-label" for="mr-eq">Equipment Type *</label>
                  <input id="mr-eq" class="bz-input" name="eqType" [ngModel]="rEquipmentType()" (ngModelChange)="rEquipmentType.set($event)" placeholder="e.g. JCB 3CX Backhoe Loader" required />
                </div>
                <div>
                  <label class="bz-label" for="mr-v">Hire Vendor</label>
                  <select id="mr-v" class="bz-select" name="eqVendor" [ngModel]="rVendorId()" (ngModelChange)="rVendorId.set($event)">
                    <option value="">Manual Vendor Name</option>
                    @for (v of vendors(); track v.id) {
                      <option [value]="v.id">{{ v.name }}</option>
                    }
                  </select>
                </div>
                <div>
                  <label class="bz-label" for="mr-vn">Vendor Name (If Manual)</label>
                  <input id="mr-vn" class="bz-input" name="eqVendorName" [ngModel]="rVendorName()" (ngModelChange)="rVendorName.set($event)" placeholder="Equipment hire company" />
                </div>
                <div>
                  <label class="bz-label" for="mr-ru">Rate Unit</label>
                  <select id="mr-ru" class="bz-select" name="eqRateUnit" [ngModel]="rRateUnit()" (ngModelChange)="rRateUnit.set($event)">
                    <option value="Daily">Daily</option>
                    <option value="Hourly">Hourly</option>
                  </select>
                </div>
                <div>
                  <label class="bz-label" for="mr-dr">Daily Rate (LKR)</label>
                  <input id="mr-dr" type="number" min="0" class="bz-input bz-money" name="eqDaily" [ngModel]="rDailyRateLkr()" (ngModelChange)="rDailyRateLkr.set(+$event || 0)" />
                </div>
                @if (rRateUnit() === 'Hourly') {
                  <div>
                    <label class="bz-label" for="mr-hr">Hourly Rate (LKR)</label>
                    <input id="mr-hr" type="number" min="0" class="bz-input bz-money" name="eqHourly" [ngModel]="rHourlyRateLkr()" (ngModelChange)="rHourlyRateLkr.set(+$event || 0)" />
                  </div>
                }
                <div>
                  <label class="bz-label" for="mr-sd">Start Date *</label>
                  <input id="mr-sd" type="date" class="bz-input" name="eqStart" [ngModel]="rStartDate()" (ngModelChange)="rStartDate.set($event)" required />
                </div>
                <div>
                  <label class="bz-label" for="mr-uu">Units Used (Days / Hours)</label>
                  <input id="mr-uu" type="number" min="0.01" step="0.5" class="bz-input" name="eqUnits" [ngModel]="rUnitsUsed()" (ngModelChange)="rUnitsUsed.set(+$event || 1)" />
                </div>
              </div>
              <div class="cst-actions-end">
                <button type="submit" class="bz-btn bz-btn-primary bz-btn-sm" [disabled]="busy() || rEquipmentType().trim().length < 2">
                  Save Machinery Rental
                </button>
              </div>
            </form>
          }

          <div class="cst-stack">
            @for (r of rentals(); track r.id) {
              <article class="bz-card">
                <div class="cst-row-card">
                  <div>
                    <span class="cst-tag">{{ r.rateUnit }} · {{ r.operatorIncluded ? 'With Operator' : 'Dry Hire' }}</span>
                    <h3 class="bz-card-title">{{ r.equipmentType }}</h3>
                    <p class="bz-page-subtitle">
                      {{ r.vendorName || 'Site Hire' }} · Start {{ r.startDate }}
                      @if (r.endDate) {
                        → {{ r.endDate }}
                      }
                      · {{ r.unitsUsed }} unit(s) @ LKR {{ (r.rateUnit === 'Hourly' ? (r.hourlyRateLkr ?? r.dailyRateLkr) : r.dailyRateLkr) | number: '1.0-0' }}
                    </p>
                  </div>
                  <div class="cst-row-right">
                    <strong class="bz-kpi-value bz-money">LKR {{ r.totalCostLkr | number: '1.0-0' }}</strong>
                    <app-status-badge [status]="r.status" />
                  </div>
                </div>

                @if (r.status === 'Active' || r.status === 'MaintenanceStandstill') {
                  <div class="cst-rental-actions">
                    <button type="button" class="bz-btn bz-btn-secondary bz-btn-sm" (click)="startEditRental(r)">
                      Edit Units / Status
                    </button>
                    <button type="button" class="bz-btn bz-btn-success bz-btn-sm" [disabled]="busy()" (click)="markRentalReturned(r)">
                      Mark Returned
                    </button>
                  </div>
                }

                @if (editingRentalId() === r.id) {
                  <div class="cst-edit-box">
                    <div class="cst-grid">
                      <div>
                        <label class="bz-label">Units Used</label>
                        <input type="number" min="0.01" step="0.5" class="bz-input" [ngModel]="editRentalUnits()" (ngModelChange)="editRentalUnits.set(+$event || 1)" />
                      </div>
                      <div>
                        <label class="bz-label">End Date</label>
                        <input type="date" class="bz-input" [ngModel]="editRentalEndDate()" (ngModelChange)="editRentalEndDate.set($event)" />
                      </div>
                      <div>
                        <label class="bz-label">Status</label>
                        <select class="bz-select" [ngModel]="editRentalStatus()" (ngModelChange)="editRentalStatus.set($event)">
                          <option value="Active">Active</option>
                          <option value="Returned">Returned</option>
                          <option value="Demobilised">Demobilised</option>
                          <option value="MaintenanceStandstill">Maintenance Standstill</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>
                      </div>
                    </div>
                    <div class="cst-actions-end">
                      <button type="button" class="bz-btn bz-btn-ghost bz-btn-sm" (click)="editingRentalId.set(null)">Cancel</button>
                      <button type="button" class="bz-btn bz-btn-primary bz-btn-sm" [disabled]="busy()" (click)="saveRentalEdit(r)">Update Rental</button>
                    </div>
                  </div>
                }
              </article>
            } @empty {
              <app-empty-state
                icon="wrench"
                title="No Machinery Rentals Logged"
                description="Log excavator, concrete mixer, scaffolding, or crane rentals above."
              />
            }
          </div>
        }
      }
    }
  `,
  styles: [
    `
      .cst-banner {
        margin-bottom: 14px;
      }
      .cst-kpi-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
        gap: 12px;
        margin-bottom: 14px;
      }
      .cst-kpi-label {
        font-size: 0.75rem;
        font-weight: 600;
        color: var(--bz-text-secondary);
        margin-bottom: 4px;
      }
      .cst-kpi-sub {
        margin-top: 4px;
        font-size: 0.72rem;
        color: var(--bz-text-secondary);
      }
      .cst-breakdown-card {
        margin-bottom: 14px;
      }
      .cst-subnav {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
        margin-bottom: 12px;
      }
      .cst-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        flex-wrap: wrap;
        margin-bottom: 12px;
      }
      .cst-form {
        margin-bottom: 14px;
      }
      .cst-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
        gap: 10px;
        margin-top: 10px;
      }
      .cst-actions-end {
        margin-top: 12px;
        display: flex;
        justify-content: flex-end;
        gap: 8px;
      }
      .cst-table-wrap {
        overflow-x: auto;
      }
      .cst-stack {
        display: grid;
        gap: 10px;
      }
      .cst-row-card {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 12px;
        flex-wrap: wrap;
      }
      .cst-row-right {
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 6px;
      }
      .cst-tag {
        font-size: 0.7rem;
        font-weight: 700;
        text-transform: uppercase;
        color: var(--bz-orange-hover);
      }
      .cst-rental-actions {
        display: flex;
        gap: 8px;
        margin-top: 10px;
      }
      .cst-edit-box {
        margin-top: 12px;
        padding-top: 12px;
        border-top: 1px solid var(--bz-border);
      }
    `,
  ],
})
export class WorkspaceCostingTabComponent {
  private readonly costingService = inject(CostingService);
  private readonly procurementService = inject(ProcurementService);
  private readonly toast = inject(ToastService);

  readonly projectId = input.required<string>();
  readonly milestones = input<readonly Milestone[]>([]);

  readonly activeSubTab = signal<CostingSubTab>('plan');
  readonly loading = signal<boolean>(true);
  readonly busy = signal<boolean>(false);

  readonly summary = signal<ContractorCostingSummary | null>(null);
  readonly costPlan = signal<readonly CostPlanItem[]>([]);
  readonly expenses = signal<readonly InternalContractorExpense[]>([]);
  readonly rentals = signal<readonly MachineryRentalItem[]>([]);
  readonly vendors = signal<readonly ProcurementVendor[]>([]);

  // Cost plan form & edit
  readonly showPlanForm = signal<boolean>(false);
  readonly cpCategory = signal<string>('Civil');
  readonly cpSubcategory = signal<string>('');
  readonly cpMilestoneId = signal<string>('');
  readonly cpPlannedLkr = signal<number>(0);
  readonly cpCommittedLkr = signal<number>(0);
  readonly cpActualLkr = signal<number>(0);
  readonly editingPlanItem = signal<CostPlanItem | null>(null);
  readonly editPlanPlannedLkr = signal<number>(0);
  readonly editPlanCommittedLkr = signal<number>(0);
  readonly editPlanActualLkr = signal<number>(0);

  // Expense form
  readonly showExpenseForm = signal<boolean>(false);
  readonly expCategory = signal<string>('Materials');
  readonly expDescription = signal<string>('');
  readonly expAmountLkr = signal<number>(0);
  readonly expDate = signal<string>(new Date().toISOString().slice(0, 10));
  readonly expPaymentMode = signal<ContractorExpensePaymentMode>('PettyCash');
  readonly expVendorId = signal<string>('');
  readonly expPaidTo = signal<string>('');
  readonly expReference = signal<string>('');

  // Machinery rental form & edit
  readonly showRentalForm = signal<boolean>(false);
  readonly rEquipmentType = signal<string>('');
  readonly rVendorId = signal<string>('');
  readonly rVendorName = signal<string>('');
  readonly rRateUnit = signal<MachineryRateUnit>('Daily');
  readonly rDailyRateLkr = signal<number>(18000);
  readonly rHourlyRateLkr = signal<number>(3500);
  readonly rStartDate = signal<string>(new Date().toISOString().slice(0, 10));
  readonly rUnitsUsed = signal<number>(1);
  readonly editingRentalId = signal<string | null>(null);
  readonly editRentalUnits = signal<number>(1);
  readonly editRentalEndDate = signal<string>('');
  readonly editRentalStatus = signal<MachineryRentalStatus>('Active');

  constructor() {
    effect(() => {
      const pid = this.projectId();
      if (pid) {
        this.loadAll(pid);
      }
    });
  }

  submitCostPlanLine(): void {
    const pid = this.projectId();
    if (!pid) return;
    this.busy.set(true);
    this.costingService
      .createCostPlanLine(pid, {
        category: this.cpCategory(),
        subcategory: this.cpSubcategory(),
        milestoneId: this.cpMilestoneId() || undefined,
        plannedCostLkr: this.cpPlannedLkr(),
        committedCostLkr: this.cpCommittedLkr(),
        actualCostLkr: this.cpActualLkr(),
      })
      .subscribe({
        next: () => {
          this.cpSubcategory.set('');
          this.cpPlannedLkr.set(0);
          this.cpCommittedLkr.set(0);
          this.cpActualLkr.set(0);
          this.showPlanForm.set(false);
          this.busy.set(false);
          this.toast.success('Cost plan line added.');
          this.refreshAll(pid);
        },
        error: (err) => {
          this.busy.set(false);
          this.toast.error(err?.message || 'Unable to add cost plan line.');
        },
      });
  }

  startEditCostPlan(item: CostPlanItem): void {
    this.editingPlanItem.set(item);
    this.editPlanPlannedLkr.set(item.plannedCostLkr);
    this.editPlanCommittedLkr.set(item.committedCostLkr);
    this.editPlanActualLkr.set(item.actualCostLkr);
  }

  saveCostPlanEdit(item: CostPlanItem): void {
    const pid = this.projectId();
    if (!pid) return;
    this.busy.set(true);
    this.costingService
      .updateCostPlanLine(pid, item.id, {
        plannedCostLkr: this.editPlanPlannedLkr(),
        committedCostLkr: this.editPlanCommittedLkr(),
        actualCostLkr: this.editPlanActualLkr(),
        expectedRowVersion: item.rowVersion,
      })
      .subscribe({
        next: () => {
          this.editingPlanItem.set(null);
          this.busy.set(false);
          this.toast.success('Cost plan line updated.');
          this.refreshAll(pid);
        },
        error: (err) => {
          this.busy.set(false);
          this.toast.error(err?.message || 'Unable to update cost plan line.');
        },
      });
  }

  submitExpense(): void {
    const pid = this.projectId();
    if (!pid) return;
    this.busy.set(true);
    this.costingService
      .createExpense(pid, {
        category: this.expCategory(),
        description: this.expDescription(),
        amountLkr: this.expAmountLkr(),
        expenseDate: this.expDate() || undefined,
        paymentMode: this.expPaymentMode(),
        vendorId: this.expVendorId() || undefined,
        paidTo: this.expPaidTo() || undefined,
        paymentReference: this.expReference() || undefined,
      })
      .subscribe({
        next: () => {
          this.expDescription.set('');
          this.expAmountLkr.set(0);
          this.expPaidTo.set('');
          this.expReference.set('');
          this.showExpenseForm.set(false);
          this.busy.set(false);
          this.toast.success('Internal expense recorded.');
          this.refreshAll(pid);
        },
        error: (err) => {
          this.busy.set(false);
          this.toast.error(err?.message || 'Unable to record expense.');
        },
      });
  }

  removeExpense(expenseId: string): void {
    const pid = this.projectId();
    if (!pid) return;
    this.busy.set(true);
    this.costingService.deleteExpense(pid, expenseId).subscribe({
      next: () => {
        this.busy.set(false);
        this.toast.info('Internal expense deleted.');
        this.refreshAll(pid);
      },
      error: (err) => {
        this.busy.set(false);
        this.toast.error(err?.message || 'Unable to delete expense.');
      },
    });
  }

  submitMachineryRental(): void {
    const pid = this.projectId();
    if (!pid) return;
    this.busy.set(true);
    this.costingService
      .createMachineryRental(pid, {
        equipmentType: this.rEquipmentType(),
        vendorId: this.rVendorId() || undefined,
        vendorName: this.rVendorName() || undefined,
        rateUnit: this.rRateUnit(),
        dailyRateLkr: this.rDailyRateLkr(),
        hourlyRateLkr: this.rRateUnit() === 'Hourly' ? this.rHourlyRateLkr() : undefined,
        startDate: this.rStartDate(),
        unitsUsed: this.rUnitsUsed(),
        operatorIncluded: true,
        status: 'Active',
      })
      .subscribe({
        next: () => {
          this.rEquipmentType.set('');
          this.rVendorName.set('');
          this.rUnitsUsed.set(1);
          this.showRentalForm.set(false);
          this.busy.set(false);
          this.toast.success('Machinery rental logged.');
          this.refreshAll(pid);
        },
        error: (err) => {
          this.busy.set(false);
          this.toast.error(err?.message || 'Unable to log machinery rental.');
        },
      });
  }

  startEditRental(r: MachineryRentalItem): void {
    if (this.editingRentalId() === r.id) {
      this.editingRentalId.set(null);
      return;
    }
    this.editingRentalId.set(r.id);
    this.editRentalUnits.set(r.unitsUsed);
    this.editRentalEndDate.set(r.endDate ?? '');
    this.editRentalStatus.set(r.status);
  }

  saveRentalEdit(r: MachineryRentalItem): void {
    const pid = this.projectId();
    if (!pid) return;
    this.busy.set(true);
    this.costingService
      .updateMachineryRental(pid, r.id, {
        unitsUsed: this.editRentalUnits(),
        endDate: this.editRentalEndDate() || undefined,
        status: this.editRentalStatus(),
        expectedRowVersion: r.rowVersion,
      })
      .subscribe({
        next: () => {
          this.editingRentalId.set(null);
          this.busy.set(false);
          this.toast.success('Machinery rental updated.');
          this.refreshAll(pid);
        },
        error: (err) => {
          this.busy.set(false);
          this.toast.error(err?.message || 'Unable to update machinery rental.');
        },
      });
  }

  markRentalReturned(r: MachineryRentalItem): void {
    const pid = this.projectId();
    if (!pid) return;
    this.busy.set(true);
    this.costingService
      .updateMachineryRental(pid, r.id, {
        status: 'Returned',
        endDate: new Date().toISOString().slice(0, 10),
        expectedRowVersion: r.rowVersion,
      })
      .subscribe({
        next: () => {
          this.busy.set(false);
          this.toast.success(`${r.equipmentType} marked as Returned.`);
          this.refreshAll(pid);
        },
        error: (err) => {
          this.busy.set(false);
          this.toast.error(err?.message || 'Unable to return machinery rental.');
        },
      });
  }

  private loadAll(projectId: string): void {
    this.loading.set(true);
    forkJoin({
      summary: this.costingService.getCostingSummary(projectId),
      costPlan: this.costingService.listCostPlan(projectId),
      expenses: this.costingService.listExpenses(projectId),
      rentals: this.costingService.listMachineryRentals(projectId),
      vendors: this.procurementService.listVendors(),
    }).subscribe({
      next: ({ summary, costPlan, expenses, rentals, vendors }) => {
        this.summary.set(summary);
        this.costPlan.set(costPlan ?? []);
        this.expenses.set(expenses ?? []);
        this.rentals.set(rentals ?? []);
        this.vendors.set(vendors ?? []);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      },
    });
  }

  private refreshAll(projectId: string): void {
    forkJoin({
      summary: this.costingService.getCostingSummary(projectId),
      costPlan: this.costingService.listCostPlan(projectId),
      expenses: this.costingService.listExpenses(projectId),
      rentals: this.costingService.listMachineryRentals(projectId),
    }).subscribe(({ summary, costPlan, expenses, rentals }) => {
      this.summary.set(summary);
      this.costPlan.set(costPlan ?? []);
      this.expenses.set(expenses ?? []);
      this.rentals.set(rentals ?? []);
    });
  }
}
