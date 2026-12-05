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
import { ProcurementService } from '../../../../core/services/procurement.service';
import { ToastService } from '../../../../core/services/toast.service';
import type {
  LiveMaterialRequestStatus,
  LivePurchaseOrderStatus,
  ProcurementPurchaseOrder,
  ProcurementVendor,
  ProjectMaterialRequest,
} from '../../../../data/models';
import {
  BzIconComponent,
  EmptyStateComponent,
  StatusBadgeComponent,
} from '../../../../shared/components';

type ProcurementSubTab = 'requests' | 'purchase-orders' | 'vendors';

interface DraftPoLine {
  readonly key: string;
  description: string;
  unit: string;
  quantity: number;
  unitPriceLkr: number;
}

@Component({
  selector: 'app-workspace-procurement-tab',
  standalone: true,
  imports: [DecimalPipe, FormsModule, BzIconComponent, EmptyStateComponent, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="pr-subnav">
      <button
        type="button"
        class="bz-pill-btn"
        [class.active]="activeSubTab() === 'requests'"
        (click)="activeSubTab.set('requests')"
      >
        Material Requests ({{ materialRequests().length }})
      </button>
      @if (isPm()) {
        <button
          type="button"
          class="bz-pill-btn"
          [class.active]="activeSubTab() === 'purchase-orders'"
          (click)="activeSubTab.set('purchase-orders')"
        >
          Purchase Orders ({{ purchaseOrders().length }})
        </button>
        <button
          type="button"
          class="bz-pill-btn"
          [class.active]="activeSubTab() === 'vendors'"
          (click)="activeSubTab.set('vendors')"
        >
          Vendors ({{ vendors().length }})
        </button>
      }
    </div>

    @if (loading()) {
      <div class="bz-card">Loading project procurement records...</div>
    } @else {
      @switch (activeSubTab()) {
        @case ('requests') {
          <div class="pr-head">
            <div>
              <h2 class="bz-card-title">Site Material Requisitions</h2>
              <p class="bz-page-subtitle">
                {{
                  isPm()
                    ? 'Review field requisitions, approve or reject requests, and raise Purchase Orders.'
                    : 'Raise material requisitions for Contractor PM approval (quantities & specs only).'
                }}
              </p>
            </div>
            <div class="pr-head-actions">
              <select
                class="bz-select pr-filter-select"
                [ngModel]="mrStatusFilter()"
                (ngModelChange)="mrStatusFilter.set($event)"
              >
                <option value="ALL">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="Approved">Approved</option>
                <option value="Ordered">Ordered</option>
                <option value="Rejected">Rejected</option>
              </select>
              <button
                type="button"
                class="bz-btn bz-btn-primary bz-btn-sm"
                (click)="showMrForm.set(!showMrForm())"
              >
                <app-bz-icon name="plus" [size]="14" />
                <span>{{ showMrForm() ? 'Close Form' : 'New Material Request' }}</span>
              </button>
            </div>
          </div>

          @if (showMrForm()) {
            <form class="bz-card pr-form" (ngSubmit)="submitMaterialRequest()">
              <h3 class="bz-card-title">Raise Material Requisition</h3>
              <div class="pr-grid">
                <div>
                  <label class="bz-label" for="mr-name">Material Name *</label>
                  <input
                    id="mr-name"
                    class="bz-input"
                    name="mrName"
                    [ngModel]="mrName()"
                    (ngModelChange)="mrName.set($event)"
                    placeholder="e.g. Portland Cement OPC 50kg"
                    required
                  />
                </div>
                <div>
                  <label class="bz-label" for="mr-qty">Quantity *</label>
                  <input
                    id="mr-qty"
                    type="number"
                    min="0.01"
                    step="0.01"
                    class="bz-input"
                    name="mrQty"
                    [ngModel]="mrQty()"
                    (ngModelChange)="mrQty.set(+$event)"
                  />
                </div>
                <div>
                  <label class="bz-label" for="mr-unit">Unit *</label>
                  <input
                    id="mr-unit"
                    class="bz-input"
                    name="mrUnit"
                    [ngModel]="mrUnit()"
                    (ngModelChange)="mrUnit.set($event)"
                    placeholder="Bags / m3 / Tons / Nos"
                    required
                  />
                </div>
                <div>
                  <label class="bz-label" for="mr-date">Need By Date</label>
                  <input
                    id="mr-date"
                    type="date"
                    class="bz-input"
                    name="mrNeedBy"
                    [ngModel]="mrNeedBy()"
                    (ngModelChange)="mrNeedBy.set($event)"
                  />
                </div>
                <div>
                  <label class="bz-label" for="mr-spec">Specification / Grade</label>
                  <input
                    id="mr-spec"
                    class="bz-input"
                    name="mrSpec"
                    [ngModel]="mrSpec()"
                    (ngModelChange)="mrSpec.set($event)"
                    placeholder="e.g. SLS 107 Grade 42.5N"
                  />
                </div>
                <div>
                  <label class="bz-label" for="mr-notes">Site Delivery Notes</label>
                  <input
                    id="mr-notes"
                    class="bz-input"
                    name="mrNotes"
                    [ngModel]="mrNotes()"
                    (ngModelChange)="mrNotes.set($event)"
                    placeholder="Location / stacking remarks"
                  />
                </div>
              </div>
              <div class="pr-actions-end">
                <button
                  type="submit"
                  class="bz-btn bz-btn-primary bz-btn-sm"
                  [disabled]="busy() || mrName().trim().length < 2 || mrQty() <= 0 || !mrUnit().trim()"
                >
                  Submit Requisition
                </button>
              </div>
            </form>
          }

          <div class="pr-stack">
            @for (req of filteredMaterialRequests(); track req.id) {
              <article class="bz-card">
                <div class="pr-card-head">
                  <div>
                    <span class="pr-code">{{ req.requestCode }}</span>
                    <h3 class="bz-card-title">{{ req.materialName }}</h3>
                    <p class="bz-page-subtitle">
                      Qty: <strong>{{ req.quantity }} {{ req.unit }}</strong>
                      @if (req.needByDate) {
                        · Need by {{ req.needByDate }}
                      }
                      @if (req.specification) {
                        · {{ req.specification }}
                      }
                    </p>
                  </div>
                  <app-status-badge [status]="req.status" />
                </div>

                @if (req.notes) {
                  <p class="pr-note">{{ req.notes }}</p>
                }
                @if (req.reviewNotes) {
                  <p class="pr-note pr-note--info"><strong>PM Review:</strong> {{ req.reviewNotes }}</p>
                }
                @if (req.rejectionReason) {
                  <p class="pr-note pr-note--danger"><strong>Rejected:</strong> {{ req.rejectionReason }}</p>
                }

                @if (isPm() && req.status === 'Pending') {
                  <div class="pr-review-bar">
                    <input
                      type="text"
                      class="bz-input"
                      [ngModel]="mrReviewNoteMap()[req.id] || ''"
                      (ngModelChange)="setMrReviewNote(req.id, $event)"
                      placeholder="Optional approval note..."
                    />
                    <button
                      type="button"
                      class="bz-btn bz-btn-success bz-btn-sm"
                      [disabled]="busy()"
                      (click)="approveMaterialRequest(req)"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      class="bz-btn bz-btn-danger bz-btn-sm"
                      [disabled]="busy()"
                      (click)="rejectingMrId.set(rejectingMrId() === req.id ? null : req.id)"
                    >
                      Reject
                    </button>
                  </div>

                  @if (rejectingMrId() === req.id) {
                    <div class="pr-reject-box">
                      <input
                        type="text"
                        class="bz-input"
                        [ngModel]="mrRejectionReason()"
                        (ngModelChange)="mrRejectionReason.set($event)"
                        placeholder="Mandatory rejection reason (min 3 characters)..."
                      />
                      <button
                        type="button"
                        class="bz-btn bz-btn-danger bz-btn-sm"
                        [disabled]="busy() || mrRejectionReason().trim().length < 3"
                        (click)="confirmRejectMaterialRequest(req)"
                      >
                        Confirm Reject
                      </button>
                    </div>
                  }
                }
              </article>
            } @empty {
              <app-empty-state
                icon="clipboard"
                title="No Material Requests"
                description="Raise a site material requisition above to request materials for this project."
              />
            }
          </div>
        }

        @case ('purchase-orders') {
          @if (isPm()) {
            <div class="pr-head">
              <div>
                <h2 class="bz-card-title">Purchase Orders</h2>
                <p class="bz-page-subtitle">
                  Issue supplier purchase orders with authoritative minor-unit LKR pricing.
                </p>
              </div>
              <button
                type="button"
                class="bz-btn bz-btn-primary bz-btn-sm"
                (click)="showPoForm.set(!showPoForm())"
              >
                <app-bz-icon name="plus" [size]="14" />
                <span>{{ showPoForm() ? 'Close PO Composer' : 'New Purchase Order' }}</span>
              </button>
            </div>

            @if (showPoForm()) {
              <form class="bz-card pr-form" (ngSubmit)="submitPurchaseOrder()">
                <h3 class="bz-card-title">Compose Draft Purchase Order</h3>
                <div class="pr-grid">
                  <div>
                    <label class="bz-label" for="po-vendor">Vendor *</label>
                    <select
                      id="po-vendor"
                      class="bz-select"
                      name="poVendorId"
                      [ngModel]="poVendorId()"
                      (ngModelChange)="poVendorId.set($event)"
                    >
                      <option value="">Select active vendor...</option>
                      @for (v of activeVendors(); track v.id) {
                        <option [value]="v.id">{{ v.name }} ({{ v.category }})</option>
                      }
                    </select>
                  </div>
                  <div>
                    <label class="bz-label" for="po-mr">Link Approved Material Request (Optional)</label>
                    <select
                      id="po-mr"
                      class="bz-select"
                      name="poMrId"
                      [ngModel]="poMaterialRequestId()"
                      (ngModelChange)="onSelectPoMaterialRequest($event)"
                    >
                      <option value="">None / Standalone PO</option>
                      @for (mr of approvedMaterialRequests(); track mr.id) {
                        <option [value]="mr.id">{{ mr.requestCode }} — {{ mr.materialName }} ({{ mr.quantity }} {{ mr.unit }})</option>
                      }
                    </select>
                  </div>
                  <div>
                    <label class="bz-label" for="po-delivery-date">Expected Delivery Date</label>
                    <input
                      id="po-delivery-date"
                      type="date"
                      class="bz-input"
                      name="poDeliveryDate"
                      [ngModel]="poDeliveryDate()"
                      (ngModelChange)="poDeliveryDate.set($event)"
                    />
                  </div>
                  <div>
                    <label class="bz-label" for="po-tax">Tax / VAT (LKR)</label>
                    <input
                      id="po-tax"
                      type="number"
                      min="0"
                      step="1"
                      class="bz-input bz-money"
                      name="poTaxLkr"
                      [ngModel]="poTaxLkr()"
                      (ngModelChange)="poTaxLkr.set(+$event || 0)"
                    />
                  </div>
                  <div>
                    <label class="bz-label" for="po-address">Delivery Address</label>
                    <input
                      id="po-address"
                      class="bz-input"
                      name="poAddress"
                      [ngModel]="poDeliveryAddress()"
                      (ngModelChange)="poDeliveryAddress.set($event)"
                      placeholder="Site gate / receiving bay"
                    />
                  </div>
                  <div>
                    <label class="bz-label" for="po-notes">PO Terms / Notes</label>
                    <input
                      id="po-notes"
                      class="bz-input"
                      name="poNotes"
                      [ngModel]="poNotes()"
                      (ngModelChange)="poNotes.set($event)"
                      placeholder="Payment terms or delivery schedule"
                    />
                  </div>
                </div>

                <div class="pr-table-wrap">
                  <table class="bz-table">
                    <thead>
                      <tr>
                        <th>Item Description</th>
                        <th style="width: 110px">Unit</th>
                        <th style="width: 110px">Qty</th>
                        <th style="width: 160px">Unit Price (LKR)</th>
                        <th style="width: 150px; text-align: right">Line Total</th>
                        <th style="width: 50px"></th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (line of poDraftLines(); track line.key) {
                        <tr>
                          <td>
                            <input
                              type="text"
                              class="bz-input"
                              [value]="line.description"
                              (input)="updatePoLine(line.key, 'description', $any($event.target).value)"
                              placeholder="Material / item description"
                            />
                          </td>
                          <td>
                            <input
                              type="text"
                              class="bz-input"
                              [value]="line.unit"
                              (input)="updatePoLine(line.key, 'unit', $any($event.target).value)"
                              placeholder="Bags"
                            />
                          </td>
                          <td>
                            <input
                              type="number"
                              min="0.01"
                              step="0.01"
                              class="bz-input"
                              [value]="line.quantity"
                              (input)="updatePoLine(line.key, 'quantity', +$any($event.target).value || 0)"
                            />
                          </td>
                          <td>
                            <input
                              type="number"
                              min="0"
                              step="1"
                              class="bz-input bz-money"
                              [value]="line.unitPriceLkr"
                              (input)="updatePoLine(line.key, 'unitPriceLkr', +$any($event.target).value || 0)"
                            />
                          </td>
                          <td class="bz-money" style="text-align: right">
                            LKR {{ (line.quantity * line.unitPriceLkr) | number: '1.0-0' }}
                          </td>
                          <td>
                            <button
                              type="button"
                              class="bz-btn bz-btn-ghost bz-btn-sm"
                              [disabled]="poDraftLines().length <= 1"
                              (click)="removePoLine(line.key)"
                            >
                              <app-bz-icon name="x" [size]="14" />
                            </button>
                          </td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>

                <div class="pr-po-foot">
                  <button type="button" class="bz-btn bz-btn-secondary bz-btn-sm" (click)="addPoLine()">
                    <app-bz-icon name="plus" [size]="14" />
                    <span>Add Line Item</span>
                  </button>
                  <div class="pr-po-totals">
                    <span>Subtotal: <strong class="bz-money">LKR {{ poDraftSubtotal() | number: '1.0-0' }}</strong></span>
                    <span>Total: <strong class="bz-money">LKR {{ (poDraftSubtotal() + poTaxLkr()) | number: '1.0-0' }}</strong></span>
                    <button
                      type="submit"
                      class="bz-btn bz-btn-primary bz-btn-sm"
                      [disabled]="busy() || !poVendorId()"
                    >
                      Create Draft PO
                    </button>
                  </div>
                </div>
              </form>
            }

            <div class="pr-stack">
              @for (po of purchaseOrders(); track po.id) {
                <article class="bz-card">
                  <div class="pr-card-head">
                    <div>
                      <span class="pr-code">{{ po.poNumber }}</span>
                      <h3 class="bz-card-title">{{ po.vendorName }}</h3>
                      <p class="bz-page-subtitle">
                        {{ po.lineItems.length }} line item(s)
                        @if (po.expectedDeliveryDate) {
                          · Expected {{ po.expectedDeliveryDate }}
                        }
                      </p>
                    </div>
                    <div class="pr-right">
                      <strong class="bz-kpi-value bz-money">LKR {{ po.totalLkr | number: '1.0-0' }}</strong>
                      <app-status-badge [status]="po.status" />
                    </div>
                  </div>

                  <div class="pr-review-bar">
                    <button
                      type="button"
                      class="bz-btn bz-btn-secondary bz-btn-sm"
                      [disabled]="busy()"
                      (click)="inspectPurchaseOrder(po.id)"
                    >
                      <app-bz-icon name="eye" [size]="14" />
                      <span>{{ inspectedPo()?.id === po.id ? 'Hide Line Items' : 'View PO Details' }}</span>
                    </button>

                    @for (nextStatus of allowedNextPoStatuses(po.status); track nextStatus) {
                      <button
                        type="button"
                        [class]="nextStatus === 'Cancelled' ? 'bz-btn bz-btn-danger bz-btn-sm' : 'bz-btn bz-btn-primary bz-btn-sm'"
                        [disabled]="busy()"
                        (click)="transitionPoStatus(po, nextStatus)"
                      >
                        Mark {{ formatStatusLabel(nextStatus) }}
                      </button>
                    }
                  </div>

                  @if (inspectedPo(); as detail) {
                    @if (detail.id === po.id) {
                      <div class="pr-detail-box">
                        <div class="pr-table-wrap">
                          <table class="bz-table">
                            <thead>
                              <tr>
                                <th>Description</th>
                                <th>Qty (Delivered)</th>
                                <th>Unit</th>
                                <th style="text-align: right">Unit Price</th>
                                <th style="text-align: right">Line Total</th>
                              </tr>
                            </thead>
                            <tbody>
                              @for (li of detail.lineItems; track li.id) {
                                <tr>
                                  <td>{{ li.description }}</td>
                                  <td>{{ li.quantity }} ({{ li.deliveredQuantity }})</td>
                                  <td>{{ li.unit }}</td>
                                  <td class="bz-money" style="text-align: right">LKR {{ li.unitPriceLkr | number: '1.0-0' }}</td>
                                  <td class="bz-money" style="text-align: right">LKR {{ li.lineTotalLkr | number: '1.0-0' }}</td>
                                </tr>
                              }
                            </tbody>
                          </table>
                        </div>
                        <div class="pr-po-breakdown">
                          <span>Subtotal: <strong class="bz-money">LKR {{ detail.subtotalLkr | number: '1.0-0' }}</strong></span>
                          <span>Tax: <strong class="bz-money">LKR {{ detail.taxLkr | number: '1.0-0' }}</strong></span>
                          <span>Total: <strong class="bz-money">LKR {{ detail.totalLkr | number: '1.0-0' }}</strong></span>
                        </div>
                      </div>
                    }
                  }
                </article>
              } @empty {
                <app-empty-state
                  icon="truck"
                  title="No Purchase Orders Yet"
                  description="Register a vendor and create a Draft Purchase Order to manage supplier deliveries."
                />
              }
            </div>
          }
        }

        @case ('vendors') {
          @if (isPm()) {
            <div class="pr-head">
              <div>
                <h2 class="bz-card-title">Contractor Vendor Directory</h2>
                <p class="bz-page-subtitle">Organisation-scoped suppliers and subcontractors.</p>
              </div>
              <div class="pr-head-actions">
                <input
                  type="search"
                  class="bz-input"
                  style="max-width: 210px"
                  placeholder="Search vendors..."
                  [ngModel]="vendorSearch()"
                  (ngModelChange)="vendorSearch.set($event)"
                />
                <label class="pr-check">
                  <input
                    type="checkbox"
                    [ngModel]="includeInactiveVendors()"
                    (ngModelChange)="onToggleInactiveVendors($event)"
                  />
                  <span>Show Inactive</span>
                </label>
                <button
                  type="button"
                  class="bz-btn bz-btn-primary bz-btn-sm"
                  (click)="showVendorForm.set(!showVendorForm())"
                >
                  <app-bz-icon name="plus" [size]="14" />
                  <span>{{ showVendorForm() ? 'Close Form' : 'Register Vendor' }}</span>
                </button>
              </div>
            </div>

            @if (showVendorForm()) {
              <form class="bz-card pr-form" (ngSubmit)="submitCreateVendor()">
                <h3 class="bz-card-title">Register External Vendor</h3>
                <div class="pr-grid">
                  <div>
                    <label class="bz-label" for="v-name">Vendor Name *</label>
                    <input id="v-name" class="bz-input" name="vName" [ngModel]="vName()" (ngModelChange)="vName.set($event)" required />
                  </div>
                  <div>
                    <label class="bz-label" for="v-cat">Category *</label>
                    <input id="v-cat" class="bz-input" name="vCat" [ngModel]="vCategory()" (ngModelChange)="vCategory.set($event)" placeholder="Cement & Steel / MEP / Aggregates" required />
                  </div>
                  <div>
                    <label class="bz-label" for="v-phone">Phone *</label>
                    <input id="v-phone" class="bz-input" name="vPhone" [ngModel]="vPhone()" (ngModelChange)="vPhone.set($event)" placeholder="+94 11 234 5678" required />
                  </div>
                  <div>
                    <label class="bz-label" for="v-contact">Contact Person</label>
                    <input id="v-contact" class="bz-input" name="vContact" [ngModel]="vContact()" (ngModelChange)="vContact.set($event)" />
                  </div>
                  <div>
                    <label class="bz-label" for="v-email">Email</label>
                    <input id="v-email" type="email" class="bz-input" name="vEmail" [ngModel]="vEmail()" (ngModelChange)="vEmail.set($event)" />
                  </div>
                  <div>
                    <label class="bz-label" for="v-tax">Tax / VAT Reg No</label>
                    <input id="v-tax" class="bz-input" name="vTax" [ngModel]="vTaxRegNo()" (ngModelChange)="vTaxRegNo.set($event)" />
                  </div>
                </div>
                <div class="pr-actions-end">
                  <button
                    type="submit"
                    class="bz-btn bz-btn-primary bz-btn-sm"
                    [disabled]="busy() || vName().trim().length < 2 || vPhone().trim().length < 5 || vCategory().trim().length < 2"
                  >
                    Save Vendor
                  </button>
                </div>
              </form>
            }

            <div class="pr-stack">
              @for (v of filteredVendors(); track v.id) {
                <article class="bz-card">
                  <div class="pr-card-head">
                    <div>
                      <span class="pr-code">{{ v.category }}</span>
                      <h3 class="bz-card-title">{{ v.name }}</h3>
                      <p class="bz-page-subtitle">
                        {{ v.phone }}
                        @if (v.contactPerson) {
                          · {{ v.contactPerson }}
                        }
                        @if (v.email) {
                          · {{ v.email }}
                        }
                      </p>
                    </div>
                    <app-status-badge [status]="v.isActive ? 'Active' : 'Cancelled'" [customLabel]="v.isActive ? 'Active' : 'Inactive'" />
                  </div>

                  <div class="pr-review-bar">
                    <button
                      type="button"
                      class="bz-btn bz-btn-secondary bz-btn-sm"
                      [disabled]="busy()"
                      (click)="startEditVendor(v)"
                    >
                      Edit Details
                    </button>
                    <button
                      type="button"
                      class="bz-btn bz-btn-ghost bz-btn-sm"
                      [disabled]="busy()"
                      (click)="toggleVendorActive(v)"
                    >
                      {{ v.isActive ? 'Deactivate' : 'Reactivate' }}
                    </button>
                  </div>

                  @if (editingVendorId() === v.id) {
                    <div class="pr-detail-box">
                      <div class="pr-grid">
                        <div>
                          <label class="bz-label">Vendor Name</label>
                          <input class="bz-input" [ngModel]="editVName()" (ngModelChange)="editVName.set($event)" />
                        </div>
                        <div>
                          <label class="bz-label">Category</label>
                          <input class="bz-input" [ngModel]="editVCategory()" (ngModelChange)="editVCategory.set($event)" />
                        </div>
                        <div>
                          <label class="bz-label">Phone</label>
                          <input class="bz-input" [ngModel]="editVPhone()" (ngModelChange)="editVPhone.set($event)" />
                        </div>
                        <div>
                          <label class="bz-label">Contact Person</label>
                          <input class="bz-input" [ngModel]="editVContact()" (ngModelChange)="editVContact.set($event)" />
                        </div>
                      </div>
                      <div class="pr-actions-end">
                        <button type="button" class="bz-btn bz-btn-ghost bz-btn-sm" (click)="editingVendorId.set(null)">Cancel</button>
                        <button type="button" class="bz-btn bz-btn-primary bz-btn-sm" [disabled]="busy()" (click)="saveVendorEdit(v)">Save Changes</button>
                      </div>
                    </div>
                  }
                </article>
              } @empty {
                <app-empty-state
                  icon="briefcase"
                  title="No Vendors Registered"
                  description="Register your suppliers and subcontractors to issue project Purchase Orders."
                />
              }
            </div>
          }
        }
      }
    }
  `,
  styles: [
    `
      .pr-subnav {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
        margin-bottom: 14px;
      }
      .pr-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        flex-wrap: wrap;
        margin-bottom: 12px;
      }
      .pr-head-actions {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .pr-filter-select {
        max-width: 170px;
      }
      .pr-form {
        margin-bottom: 14px;
      }
      .pr-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
        gap: 10px;
        margin-top: 10px;
      }
      .pr-actions-end {
        margin-top: 12px;
        display: flex;
        justify-content: flex-end;
        gap: 8px;
      }
      .pr-stack {
        display: grid;
        gap: 12px;
      }
      .pr-card-head {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 12px;
        flex-wrap: wrap;
      }
      .pr-code {
        font-size: 0.7rem;
        font-weight: 700;
        text-transform: uppercase;
        color: var(--bz-orange-hover);
      }
      .pr-right {
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 6px;
      }
      .pr-note {
        margin: 8px 0 0;
        font-size: 0.8125rem;
        color: var(--bz-text-secondary);
      }
      .pr-note--info {
        color: var(--bz-info-text);
      }
      .pr-note--danger {
        color: var(--bz-danger-text);
      }
      .pr-review-bar,
      .pr-reject-box {
        display: flex;
        gap: 8px;
        align-items: center;
        flex-wrap: wrap;
        margin-top: 12px;
        input {
          flex: 1;
          min-width: 200px;
        }
      }
      .pr-table-wrap {
        overflow-x: auto;
        margin-top: 12px;
      }
      .pr-po-foot {
        margin-top: 12px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        flex-wrap: wrap;
      }
      .pr-po-totals,
      .pr-po-breakdown {
        display: flex;
        align-items: center;
        gap: 14px;
        flex-wrap: wrap;
        font-size: 0.8125rem;
      }
      .pr-detail-box {
        margin-top: 12px;
        padding-top: 10px;
        border-top: 1px solid var(--bz-border);
      }
      .pr-check {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-size: 0.8125rem;
        color: var(--bz-text-secondary);
        cursor: pointer;
      }
    `,
  ],
})
export class WorkspaceProcurementTabComponent {
  private readonly procurementService = inject(ProcurementService);
  private readonly toast = inject(ToastService);

  readonly projectId = input.required<string>();
  readonly isPm = input<boolean>(false);

  readonly activeSubTab = signal<ProcurementSubTab>('requests');
  readonly loading = signal<boolean>(true);
  readonly busy = signal<boolean>(false);

  readonly materialRequests = signal<readonly ProjectMaterialRequest[]>([]);
  readonly purchaseOrders = signal<readonly ProcurementPurchaseOrder[]>([]);
  readonly vendors = signal<readonly ProcurementVendor[]>([]);
  readonly inspectedPo = signal<ProcurementPurchaseOrder | null>(null);

  // Material Request filters & form
  readonly mrStatusFilter = signal<string>('ALL');
  readonly showMrForm = signal<boolean>(false);
  readonly mrName = signal<string>('');
  readonly mrQty = signal<number>(10);
  readonly mrUnit = signal<string>('Bags');
  readonly mrNeedBy = signal<string>('');
  readonly mrSpec = signal<string>('');
  readonly mrNotes = signal<string>('');
  readonly mrReviewNoteMap = signal<Record<string, string>>({});
  readonly rejectingMrId = signal<string | null>(null);
  readonly mrRejectionReason = signal<string>('');

  // Purchase Order form
  readonly showPoForm = signal<boolean>(false);
  readonly poVendorId = signal<string>('');
  readonly poMaterialRequestId = signal<string>('');
  readonly poDeliveryDate = signal<string>('');
  readonly poDeliveryAddress = signal<string>('');
  readonly poNotes = signal<string>('');
  readonly poTaxLkr = signal<number>(0);
  readonly poDraftLines = signal<DraftPoLine[]>([
    { key: 'line_1', description: '', unit: 'Units', quantity: 1, unitPriceLkr: 0 },
  ]);

  // Vendor filters & form
  readonly vendorSearch = signal<string>('');
  readonly includeInactiveVendors = signal<boolean>(false);
  readonly showVendorForm = signal<boolean>(false);
  readonly vName = signal<string>('');
  readonly vCategory = signal<string>('Building Materials');
  readonly vPhone = signal<string>('');
  readonly vContact = signal<string>('');
  readonly vEmail = signal<string>('');
  readonly vTaxRegNo = signal<string>('');
  readonly editingVendorId = signal<string | null>(null);
  readonly editVName = signal<string>('');
  readonly editVCategory = signal<string>('');
  readonly editVPhone = signal<string>('');
  readonly editVContact = signal<string>('');

  readonly filteredMaterialRequests = computed(() => {
    const status = this.mrStatusFilter();
    const list = this.materialRequests() ?? [];
    return status === 'ALL' ? list : list.filter((r) => r.status === status);
  });

  readonly approvedMaterialRequests = computed(() =>
    (this.materialRequests() ?? []).filter((r) => r.status === 'Approved'),
  );

  readonly activeVendors = computed(() =>
    (this.vendors() ?? []).filter((v) => v.isActive),
  );

  readonly filteredVendors = computed(() => {
    const q = this.vendorSearch().trim().toLowerCase();
    const list = this.vendors() ?? [];
    if (!q) return list;
    return list.filter(
      (v) =>
        v.name.toLowerCase().includes(q) ||
        v.category.toLowerCase().includes(q) ||
        (v.contactPerson ?? '').toLowerCase().includes(q),
    );
  });

  readonly poDraftSubtotal = computed(() =>
    this.poDraftLines().reduce((sum, l) => sum + (l.quantity || 0) * (l.unitPriceLkr || 0), 0),
  );

  constructor() {
    effect(() => {
      const pid = this.projectId();
      const pm = this.isPm();
      if (pid) {
        this.loadData(pid, pm);
      }
    });
  }

  setMrReviewNote(requestId: string, val: string): void {
    this.mrReviewNoteMap.update((prev) => ({ ...prev, [requestId]: val }));
  }

  submitMaterialRequest(): void {
    const pid = this.projectId();
    if (!pid || this.mrName().trim().length < 2) return;
    this.busy.set(true);
    this.procurementService
      .createMaterialRequest(pid, {
        materialName: this.mrName(),
        quantity: this.mrQty(),
        unit: this.mrUnit(),
        needByDate: this.mrNeedBy() || undefined,
        specification: this.mrSpec() || undefined,
        notes: this.mrNotes() || undefined,
      })
      .subscribe({
        next: (created) => {
          this.materialRequests.update((prev) => [created, ...prev]);
          this.mrName.set('');
          this.mrSpec.set('');
          this.mrNotes.set('');
          this.showMrForm.set(false);
          this.busy.set(false);
          this.toast.success(`Material request ${created.requestCode} submitted.`);
        },
        error: (err) => {
          this.busy.set(false);
          this.toast.error(err?.message || 'Unable to submit material request.');
        },
      });
  }

  approveMaterialRequest(req: ProjectMaterialRequest): void {
    const pid = this.projectId();
    if (!pid) return;
    this.busy.set(true);
    this.procurementService
      .approveMaterialRequest(pid, req.id, {
        reviewNotes: this.mrReviewNoteMap()[req.id] || undefined,
        expectedRowVersion: req.rowVersion,
      })
      .subscribe({
        next: (updated) => {
          this.materialRequests.update((prev) =>
            prev.map((item) => (item.id === updated.id ? updated : item)),
          );
          this.busy.set(false);
          this.toast.success(`Material request ${updated.requestCode} approved.`);
        },
        error: (err) => {
          this.busy.set(false);
          this.toast.error(err?.message || 'Unable to approve material request.');
        },
      });
  }

  confirmRejectMaterialRequest(req: ProjectMaterialRequest): void {
    const pid = this.projectId();
    const reason = this.mrRejectionReason().trim();
    if (!pid || reason.length < 3) return;
    this.busy.set(true);
    this.procurementService
      .rejectMaterialRequest(pid, req.id, {
        rejectionReason: reason,
        expectedRowVersion: req.rowVersion,
      })
      .subscribe({
        next: (updated) => {
          this.materialRequests.update((prev) =>
            prev.map((item) => (item.id === updated.id ? updated : item)),
          );
          this.rejectingMrId.set(null);
          this.mrRejectionReason.set('');
          this.busy.set(false);
          this.toast.info(`Material request ${updated.requestCode} rejected.`);
        },
        error: (err) => {
          this.busy.set(false);
          this.toast.error(err?.message || 'Unable to reject material request.');
        },
      });
  }

  onSelectPoMaterialRequest(mrId: string): void {
    this.poMaterialRequestId.set(mrId);
    const found = this.materialRequests().find((r) => r.id === mrId);
    if (found) {
      this.poDraftLines.set([
        {
          key: `line_${Date.now()}`,
          description: found.specification
            ? `${found.materialName} (${found.specification})`
            : found.materialName,
          unit: found.unit,
          quantity: found.quantity,
          unitPriceLkr: 0,
        },
      ]);
    }
  }

  addPoLine(): void {
    this.poDraftLines.update((lines) => [
      ...lines,
      {
        key: `line_${Date.now()}_${lines.length}`,
        description: '',
        unit: 'Units',
        quantity: 1,
        unitPriceLkr: 0,
      },
    ]);
  }

  removePoLine(key: string): void {
    this.poDraftLines.update((lines) => lines.filter((l) => l.key !== key));
  }

  updatePoLine(
    key: string,
    field: 'description' | 'unit' | 'quantity' | 'unitPriceLkr',
    value: string | number,
  ): void {
    this.poDraftLines.update((lines) =>
      lines.map((l) => (l.key === key ? { ...l, [field]: value } : l)),
    );
  }

  submitPurchaseOrder(): void {
    const pid = this.projectId();
    const validLines = this.poDraftLines().filter(
      (l) => l.description.trim().length >= 2 && l.unit.trim().length >= 1 && l.quantity > 0,
    );
    if (!pid || !this.poVendorId() || validLines.length === 0) {
      this.toast.warning('Select a vendor and add at least one valid PO line item.');
      return;
    }

    this.busy.set(true);
    this.procurementService
      .createPurchaseOrder(pid, {
        vendorId: this.poVendorId(),
        materialRequestId: this.poMaterialRequestId() || undefined,
        expectedDeliveryDate: this.poDeliveryDate() || undefined,
        deliveryAddress: this.poDeliveryAddress() || undefined,
        notes: this.poNotes() || undefined,
        taxLkr: this.poTaxLkr(),
        lineItems: validLines.map((l) => ({
          description: l.description,
          unit: l.unit,
          quantity: l.quantity,
          unitPriceLkr: l.unitPriceLkr,
        })),
      })
      .subscribe({
        next: (created) => {
          this.purchaseOrders.update((prev) => [created, ...prev]);
          this.showPoForm.set(false);
          this.poMaterialRequestId.set('');
          this.poNotes.set('');
          this.poTaxLkr.set(0);
          this.poDraftLines.set([
            { key: `line_${Date.now()}`, description: '', unit: 'Units', quantity: 1, unitPriceLkr: 0 },
          ]);
          this.busy.set(false);
          this.toast.success(`Draft PO ${created.poNumber} created.`);
          this.loadMaterialRequests(pid);
        },
        error: (err) => {
          this.busy.set(false);
          this.toast.error(err?.message || 'Unable to create purchase order.');
        },
      });
  }

  inspectPurchaseOrder(poId: string): void {
    if (this.inspectedPo()?.id === poId) {
      this.inspectedPo.set(null);
      return;
    }
    const pid = this.projectId();
    if (!pid) return;
    this.busy.set(true);
    this.procurementService.getPurchaseOrder(pid, poId).subscribe({
      next: (detail) => {
        this.inspectedPo.set(detail);
        this.busy.set(false);
      },
      error: (err) => {
        this.busy.set(false);
        this.toast.error(err?.message || 'Unable to load purchase order details.');
      },
    });
  }

  allowedNextPoStatuses(status: LivePurchaseOrderStatus): readonly LivePurchaseOrderStatus[] {
    switch (status) {
      case 'Draft':
        return ['Issued', 'Cancelled'];
      case 'Issued':
        return ['PartiallyDelivered', 'Delivered', 'Cancelled'];
      case 'PartiallyDelivered':
        return ['Delivered', 'Cancelled'];
      default:
        return [];
    }
  }

  transitionPoStatus(po: ProcurementPurchaseOrder, nextStatus: LivePurchaseOrderStatus): void {
    const pid = this.projectId();
    if (!pid) return;
    this.busy.set(true);
    this.procurementService
      .updatePurchaseOrderStatus(pid, po.id, {
        status: nextStatus,
        reason: nextStatus === 'Cancelled' ? 'Cancelled by Contractor PM' : undefined,
        expectedRowVersion: po.rowVersion,
      })
      .subscribe({
        next: (updated) => {
          this.purchaseOrders.update((prev) =>
            prev.map((item) => (item.id === updated.id ? updated : item)),
          );
          if (this.inspectedPo()?.id === updated.id) {
            this.inspectedPo.set(updated);
          }
          this.busy.set(false);
          this.toast.success(`PO ${updated.poNumber} marked ${this.formatStatusLabel(updated.status)}.`);
        },
        error: (err) => {
          this.busy.set(false);
          this.toast.error(err?.message || 'Unable to update purchase order status.');
        },
      });
  }

  onToggleInactiveVendors(checked: boolean): void {
    this.includeInactiveVendors.set(checked);
    this.loadVendors();
  }

  submitCreateVendor(): void {
    this.busy.set(true);
    this.procurementService
      .createVendor({
        name: this.vName(),
        category: this.vCategory(),
        phone: this.vPhone(),
        contactPerson: this.vContact() || undefined,
        email: this.vEmail() || undefined,
        taxRegNo: this.vTaxRegNo() || undefined,
      })
      .subscribe({
        next: (created) => {
          this.vendors.update((prev) => [created, ...prev]);
          this.vName.set('');
          this.vPhone.set('');
          this.vContact.set('');
          this.vEmail.set('');
          this.vTaxRegNo.set('');
          this.showVendorForm.set(false);
          this.busy.set(false);
          this.toast.success(`Vendor ${created.name} registered.`);
        },
        error: (err) => {
          this.busy.set(false);
          this.toast.error(err?.message || 'Unable to register vendor.');
        },
      });
  }

  startEditVendor(v: ProcurementVendor): void {
    if (this.editingVendorId() === v.id) {
      this.editingVendorId.set(null);
      return;
    }
    this.editingVendorId.set(v.id);
    this.editVName.set(v.name);
    this.editVCategory.set(v.category);
    this.editVPhone.set(v.phone);
    this.editVContact.set(v.contactPerson ?? '');
  }

  saveVendorEdit(v: ProcurementVendor): void {
    this.busy.set(true);
    this.procurementService
      .updateVendor(v.id, {
        name: this.editVName(),
        category: this.editVCategory(),
        phone: this.editVPhone(),
        contactPerson: this.editVContact(),
        expectedRowVersion: v.rowVersion,
      })
      .subscribe({
        next: (updated) => {
          this.vendors.update((prev) =>
            prev.map((item) => (item.id === updated.id ? updated : item)),
          );
          this.editingVendorId.set(null);
          this.busy.set(false);
          this.toast.success(`Vendor ${updated.name} updated.`);
        },
        error: (err) => {
          this.busy.set(false);
          this.toast.error(err?.message || 'Unable to update vendor.');
        },
      });
  }

  toggleVendorActive(v: ProcurementVendor): void {
    this.busy.set(true);
    this.procurementService
      .updateVendor(v.id, {
        isActive: !v.isActive,
        expectedRowVersion: v.rowVersion,
      })
      .subscribe({
        next: (updated) => {
          this.vendors.update((prev) =>
            prev.map((item) => (item.id === updated.id ? updated : item)),
          );
          this.busy.set(false);
          this.toast.info(updated.isActive ? 'Vendor reactivated.' : 'Vendor deactivated.');
        },
        error: (err) => {
          this.busy.set(false);
          this.toast.error(err?.message || 'Unable to change vendor status.');
        },
      });
  }

  formatStatusLabel(status: string): string {
    return status.replace(/([a-z0-9])([A-Z])/g, '$1 $2').trim();
  }

  private loadData(projectId: string, isPm: boolean): void {
    this.loading.set(true);
    this.loadMaterialRequests(projectId, () => this.loading.set(false));
    if (isPm) {
      this.procurementService.listPurchaseOrders(projectId).subscribe((pos) => {
        this.purchaseOrders.set(pos ?? []);
      });
      this.loadVendors();
    }
  }

  private loadMaterialRequests(projectId: string, done?: () => void): void {
    this.procurementService.listMaterialRequests(projectId).subscribe({
      next: (reqs) => {
        this.materialRequests.set(reqs ?? []);
        done?.();
      },
      error: () => {
        this.materialRequests.set([]);
        done?.();
      },
    });
  }

  private loadVendors(): void {
    this.procurementService
      .listVendors({ includeInactive: this.includeInactiveVendors() })
      .subscribe((list) => {
        this.vendors.set(list ?? []);
      });
  }
}
