import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SiteSupervisorService } from '../../../../core/services/site-supervisor.service';
import { ToastService } from '../../../../core/services/toast.service';
import type { GoodsReceiptNote, SupervisorPurchaseOrderItem } from '../../../../data/models';
import { EmptyStateComponent, StatusBadgeComponent } from '../../../../shared/components';

@Component({
  selector: 'app-supervisor-gate-receipts',
  standalone: true,
  imports: [DatePipe, FormsModule, StatusBadgeComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="bz-page-header">
      <div>
        <h1 class="bz-page-title">Gate Material Receipts (GRN)</h1>
        <p class="bz-page-subtitle">
          Attest physical deliveries against price-redacted Purchase Orders. Unit prices and supplier invoices are strictly hidden.
        </p>
      </div>
    </div>

    <div class="bz-grid-2">
      <!-- Price-Redacted Open POs & Attestation Form -->
      <section class="bz-card">
        <h2 class="bz-card-title">Log Physical Gate Receipt</h2>
        <p class="bz-page-subtitle">Select an open PO and verify received vs. damaged quantities</p>

        <form class="grn-form" (ngSubmit)="submitGrn()">
          <div>
            <label class="bz-label" for="grn-po">Open Purchase Order (Quantity Only)</label>
            <select
              id="grn-po"
              class="bz-select"
              name="poId"
              [ngModel]="selectedPoId()"
              (ngModelChange)="selectedPoId.set($event)"
            >
              @for (po of purchaseOrders(); track po.poId) {
                <option [value]="po.poId">
                  {{ po.poNumber }} — {{ po.vendorName }} ({{ po.receivedQty }}/{{ po.orderedQty }} {{ po.unit }})
                </option>
              }
            </select>
          </div>

          @if (selectedPo(); as po) {
            <div class="bz-card-compact grn-po-summary">
              <div><strong>{{ po.itemsSummary }}</strong></div>
              <div class="grn-sub">
                Site: {{ po.projectTitle }} · Ordered: {{ po.orderedQty }} {{ po.unit }} · Already Received: {{ po.receivedQty }}
              </div>
            </div>
          }

          <div>
            <label class="bz-label" for="grn-dn">Supplier Delivery Note No.</label>
            <input
              id="grn-dn"
              class="bz-input"
              name="deliveryNoteNo"
              [ngModel]="deliveryNoteNo()"
              (ngModelChange)="deliveryNoteNo.set($event)"
              placeholder="e.g. DN-LT-4410"
              required
            />
          </div>

          <div class="grn-qty-grid">
            <div>
              <label class="bz-label" for="grn-acc">Accepted Qty</label>
              <input id="grn-acc" type="number" min="0" class="bz-input" name="acc" [ngModel]="acceptedQty()" (ngModelChange)="acceptedQty.set(+$event)" />
            </div>
            <div>
              <label class="bz-label" for="grn-rej">Rejected Qty</label>
              <input id="grn-rej" type="number" min="0" class="bz-input" name="rej" [ngModel]="rejectedQty()" (ngModelChange)="rejectedQty.set(+$event)" />
            </div>
            <div>
              <label class="bz-label" for="grn-dmg">Damaged Qty</label>
              <input id="grn-dmg" type="number" min="0" class="bz-input" name="dmg" [ngModel]="damagedQty()" (ngModelChange)="damagedQty.set(+$event)" />
            </div>
          </div>

          <div>
            <label class="bz-label" for="grn-photo">Gate Delivery Photo</label>
            <input id="grn-photo" type="file" accept="image/*" class="bz-input" (change)="onPhotoPicked($event)" />
          </div>

          <div>
            <label class="bz-label" for="grn-notes">Condition & Inspection Notes</label>
            <textarea
              id="grn-notes"
              class="bz-textarea"
              rows="2"
              name="notes"
              [ngModel]="notes()"
              (ngModelChange)="notes.set($event)"
              placeholder="Note batch numbers, damaged units, or short-delivery remarks..."
            ></textarea>
          </div>

          <div class="grn-footer">
            <button type="submit" class="bz-btn bz-btn-primary" [disabled]="saving() || !selectedPo() || !deliveryNoteNo().trim()">
              {{ saving() ? 'Attesting GRN...' : 'Attest Gate Receipt' }}
            </button>
          </div>
        </form>
      </section>

      <!-- Attested Receipts History -->
      <section class="bz-card">
        <h2 class="bz-card-title">Attested Goods Receipt Notes</h2>
        <p class="bz-page-subtitle">Immutable physical verification log sent to PM procurement</p>

        <div class="grn-list">
          @for (grn of receipts(); track grn.id) {
            <article class="bz-card-compact">
              <div class="grn-item-head">
                <strong>{{ grn.deliveryNoteNo }}</strong>
                <app-status-badge [status]="grn.pmDisputed ? 'Disputed' : 'Accepted'" [customLabel]="grn.pmDisputed ? 'Disputed' : 'Attested'" />
              </div>
              <div class="grn-counts">
                Accepted: <strong>{{ grn.acceptedQty }}</strong> · Rejected: <strong>{{ grn.rejectedQty }}</strong> · Damaged: <strong>{{ grn.damagedQty }}</strong>
              </div>
              <p class="grn-notes">{{ grn.notes || 'No inspection remarks.' }}</p>
              <div class="grn-sub">Attested by {{ grn.attestedByName }} · {{ grn.receivedAt | date: 'MMM d, HH:mm' }}</div>
            </article>
          } @empty {
            <app-empty-state
              icon="truck"
              title="No Gate Receipts Logged"
              description="Attested delivery receipts will appear here."
            />
          }
        </div>
      </section>
    </div>
  `,
  styles: [
    `
      .grn-form {
        display: grid;
        gap: 10px;
        margin-top: 12px;
      }
      .grn-po-summary {
        background: var(--bz-slate-50);
      }
      .grn-sub {
        font-size: 0.75rem;
        color: var(--bz-text-secondary);
        margin-top: 2px;
      }
      .grn-qty-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 10px;
      }
      .grn-footer {
        display: flex;
        justify-content: flex-end;
        margin-top: 6px;
      }
      .grn-list {
        display: grid;
        gap: 10px;
        margin-top: 12px;
      }
      .grn-item-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 4px;
      }
      .grn-counts {
        font-size: 0.8125rem;
        margin-bottom: 4px;
      }
      .grn-notes {
        margin: 0 0 4px;
        font-size: 0.8125rem;
      }
    `,
  ],
})
export class SupervisorGateReceiptsComponent implements OnInit {
  private readonly supervisorService = inject(SiteSupervisorService);
  private readonly toast = inject(ToastService);

  readonly scopedProjectId = input<string>('');

  readonly saving = signal<boolean>(false);
  readonly purchaseOrders = signal<readonly SupervisorPurchaseOrderItem[]>([]);
  readonly receipts = signal<readonly GoodsReceiptNote[]>([]);

  readonly selectedPoId = signal<string>('');
  readonly deliveryNoteNo = signal<string>('');
  readonly acceptedQty = signal<number>(10);
  readonly rejectedQty = signal<number>(0);
  readonly damagedQty = signal<number>(0);
  readonly photoFileName = signal<string>('gate-delivery-photo.jpg');
  readonly notes = signal<string>('');

  readonly selectedPo = computed(
    () => this.purchaseOrders().find((p) => p.poId === this.selectedPoId()) ?? this.purchaseOrders()[0] ?? null,
  );

  ngOnInit(): void {
    this.loadData();
  }

  onPhotoPicked(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (file) {
      this.photoFileName.set(file.name);
    }
  }

  submitGrn(): void {
    const po = this.selectedPo();
    if (!po || !this.deliveryNoteNo().trim()) return;

    this.saving.set(true);
    this.supervisorService
      .logGateReceipt({
        projectId: po.projectId,
        poId: po.poId,
        deliveryNoteNo: this.deliveryNoteNo(),
        acceptedQty: this.acceptedQty(),
        rejectedQty: this.rejectedQty(),
        damagedQty: this.damagedQty(),
        photoFileName: this.photoFileName(),
        notes: this.notes(),
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.deliveryNoteNo.set('');
          this.notes.set('');
          this.toast.success('Gate material receipt attested and forwarded to PM.');
          this.loadData();
        },
        error: (err) => {
          this.saving.set(false);
          this.toast.error(err?.message || 'Unable to attest gate receipt.');
        },
      });
  }

  private loadData(): void {
    const scope = this.scopedProjectId() || undefined;
    this.supervisorService.getOpenPurchaseOrders(scope).subscribe((pos) => {
      this.purchaseOrders.set(pos);
      if (!this.selectedPoId() && pos[0]) {
        this.selectedPoId.set(pos[0].poId);
      }
    });
    this.supervisorService.getGateReceipts(scope).subscribe((list) => this.receipts.set(list));
  }
}
