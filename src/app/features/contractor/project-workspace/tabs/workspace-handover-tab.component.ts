import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { DigitalHandover, PublishHandoverPayload } from '../../../../data/models';
import { BzIconComponent, EmptyStateComponent, StatusBadgeComponent } from '../../../../shared/components';

@Component({
  selector: 'app-workspace-handover-tab',
  standalone: true,
  imports: [BzIconComponent, StatusBadgeComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (handover(); as pkg) {
      @if (pkg.returnReason) {
        <div class="bz-banner bz-banner--warning hnd-banner">
          <app-bz-icon name="alert-triangle" [size]="18" />
          <div>
            <strong>Returned by Owner for Completion:</strong> {{ pkg.returnReason }}
          </div>
        </div>
      }

      <div class="bz-grid-2">
        <section class="bz-card">
          <div class="hnd-head">
            <div>
              <h2 class="bz-card-title">Digital Handover Package ({{ pkg.version }})</h2>
              <p class="bz-page-subtitle">
                Publishing delivers the closeout package to the Owner App; project completion occurs only after formal Owner acknowledgement.
              </p>
            </div>
            <app-status-badge [status]="pkg.status" />
          </div>

          <div class="hnd-ratio">
            <span>Closeout Checklist Readiness</span>
            <strong>{{ pkg.completedChecklist.length }} / {{ pkg.checklistItems.length }} Verified</strong>
          </div>

          <ul class="hnd-checklist">
            @for (item of pkg.checklistItems; track item) {
              <li>
                <label class="hnd-check-item">
                  <input
                    type="checkbox"
                    [checked]="isCompleted(item)"
                    [disabled]="!isPm() || busy() || pkg.status === 'Acknowledged'"
                    (change)="toggleChecklist.emit(item)"
                  />
                  <span>{{ item }}</span>
                </label>
              </li>
            }
          </ul>

          @if (isPm()) {
            <div class="hnd-footer">
              <button
                type="button"
                class="bz-btn bz-btn-primary"
                [disabled]="busy() || !allChecked() || pkg.status === 'Acknowledged'"
                (click)="publishHandover.emit({ version: pkg.version })"
              >
                <app-bz-icon name="check-circle" [size]="16" />
                <span>{{ pkg.status === 'Submitted' ? 'Republish Updated Handover' : 'Publish Handover to Owner' }}</span>
              </button>
            </div>
          }
        </section>

        <section class="bz-card">
          <h3 class="bz-card-title">As-Built Drawings, Warranties & Manuals</h3>
          <p class="bz-page-subtitle">Included artifacts bundled with package {{ pkg.version }}</p>

          <div class="hnd-group">
            <h4>As-Built Drawings ({{ pkg.asBuiltDocuments.length }})</h4>
            @for (doc of pkg.asBuiltDocuments; track doc) {
              <div class="hnd-doc-pill">
                <app-bz-icon name="file-text" [size]="14" />
                <span>{{ doc }}</span>
              </div>
            } @empty {
              <p class="hnd-empty">No as-built drawings linked yet.</p>
            }
          </div>

          <div class="hnd-group">
            <h4>Warranties ({{ pkg.warrantyDocuments.length }})</h4>
            @for (w of pkg.warrantyDocuments; track w) {
              <div class="hnd-doc-pill">
                <app-bz-icon name="shield" [size]="14" />
                <span>{{ w }}</span>
              </div>
            } @empty {
              <p class="hnd-empty">No warranty PDFs attached.</p>
            }
          </div>

          <div class="hnd-group">
            <h4>O&M Manuals ({{ pkg.manualDocuments.length }})</h4>
            @for (m of pkg.manualDocuments; track m) {
              <div class="hnd-doc-pill">
                <app-bz-icon name="clipboard" [size]="14" />
                <span>{{ m }}</span>
              </div>
            } @empty {
              <p class="hnd-empty">No O&M manuals attached.</p>
            }
          </div>

          @if (pkg.outstandingDefects.length > 0) {
            <div class="hnd-group">
              <h4>Outstanding Defects</h4>
              @for (d of pkg.outstandingDefects; track d) {
                <div class="bz-banner bz-banner--danger">{{ d }}</div>
              }
            </div>
          }
        </section>
      </div>
    } @else {
      <app-empty-state
        icon="check-circle"
        title="Handover Package Not Initialized"
        description="Digital handover checklist becomes available once the project enters execution."
      />
    }
  `,
  styles: [
    `
      .hnd-banner {
        margin-bottom: 16px;
      }
      .hnd-head {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 12px;
        margin-bottom: 14px;
      }
      .hnd-ratio {
        display: flex;
        justify-content: space-between;
        padding: 10px 12px;
        border-radius: var(--bz-radius-xs);
        background: var(--bz-slate-50);
        border: 1px solid var(--bz-border);
        margin-bottom: 12px;
      }
      .hnd-checklist {
        list-style: none;
        padding: 0;
        margin: 0;
        display: grid;
        gap: 8px;
      }
      .hnd-check-item {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 8px 10px;
        border: 1px solid var(--bz-slate-200);
        border-radius: var(--bz-radius-xs);
        cursor: pointer;
      }
      .hnd-footer {
        margin-top: 16px;
        display: flex;
        justify-content: flex-end;
      }
      .hnd-group {
        margin-top: 14px;
        h4 {
          margin: 0 0 6px;
          font-size: 0.75rem;
          text-transform: uppercase;
          color: var(--bz-text-secondary);
        }
      }
      .hnd-doc-pill {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 6px 10px;
        margin-bottom: 6px;
        border-radius: var(--bz-radius-xs);
        background: var(--bz-slate-50);
        border: 1px solid var(--bz-border);
      }
      .hnd-empty {
        margin: 0;
        font-size: 0.75rem;
        color: var(--bz-text-secondary);
      }
    `,
  ],
})
export class WorkspaceHandoverTabComponent {
  readonly handover = input<DigitalHandover | null>(null);
  readonly isPm = input<boolean>(false);
  readonly busy = input<boolean>(false);

  readonly toggleChecklist = output<string>();
  readonly publishHandover = output<PublishHandoverPayload>();

  readonly allChecked = computed(() => {
    const pkg = this.handover();
    if (!pkg) return false;
    return pkg.completedChecklist.length >= pkg.checklistItems.length;
  });

  isCompleted(item: string): boolean {
    return this.handover()?.completedChecklist.includes(item) ?? false;
  }
}
