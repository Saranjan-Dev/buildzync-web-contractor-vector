import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SiteSupervisorService } from '../../../../core/services/site-supervisor.service';
import { ToastService } from '../../../../core/services/toast.service';
import type { SupervisorDrawingItem } from '../../../../data/models';
import { BzIconComponent, EmptyStateComponent, StatusBadgeComponent } from '../../../../shared/components';

@Component({
  selector: 'app-supervisor-drawings',
  standalone: true,
  imports: [DatePipe, FormsModule, BzIconComponent, StatusBadgeComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="bz-page-header">
      <div>
        <h1 class="bz-page-title">Permitted Construction Drawings (Read-Only)</h1>
        <p class="bz-page-subtitle">
          Latest PM-authorised drawing revisions for your assigned sites. Supervisors cannot upload, withdraw, or publish drawings to Owners.
        </p>
      </div>
    </div>

    <div class="sd-toolbar">
      <input
        type="search"
        class="bz-input sd-search"
        [ngModel]="search()"
        (ngModelChange)="search.set($event)"
        placeholder="Filter by drawing title or sheet code..."
      />
      <div class="bz-filter-pills">
        @for (cat of categories; track cat) {
          <button
            type="button"
            class="bz-pill-btn"
            [class.active]="categoryFilter() === cat"
            (click)="categoryFilter.set(cat)"
          >
            {{ cat }}
          </button>
        }
      </div>
    </div>

    <div class="sd-grid">
      @for (doc of filteredDrawings(); track doc.documentId) {
        <article class="bz-card">
          <div class="sd-head">
            <div>
              <span class="sd-cat">{{ doc.category }} · {{ doc.projectTitle }}</span>
              <h2 class="bz-card-title">{{ doc.title }}</h2>
              <p class="bz-page-subtitle">{{ doc.fileName }}</p>
            </div>
            <app-status-badge status="PublishedToOwner" [customLabel]="doc.latestRevision" />
          </div>

          <div class="sd-meta">
            <span>Released {{ doc.publishedAt | date: 'MMM d, y' }}</span>
            <span>Tech Check: {{ doc.techReviewedBy || 'Pending' }}</span>
          </div>

          <div class="sd-actions">
            <button type="button" class="bz-btn bz-btn-secondary bz-btn-sm" (click)="selectedDrawing.set(doc)">
              <app-bz-icon name="eye" [size]="14" />
              <span>Inspect Sheet Info</span>
            </button>
          </div>
        </article>
      } @empty {
        <app-empty-state
          icon="file-text"
          title="No Permitted Drawings"
          description="Authorised drawings for your assigned sites will appear here."
        />
      }
    </div>

    @if (selectedDrawing(); as active) {
      <section class="bz-card sd-preview">
        <div class="sd-head">
          <div>
            <h3 class="bz-card-title">{{ active.title }} ({{ active.latestRevision }})</h3>
            <p class="bz-page-subtitle">{{ active.fileName }} · Read-Only Field Copy</p>
          </div>
          <button type="button" class="bz-btn bz-btn-ghost bz-btn-sm" (click)="selectedDrawing.set(null)">
            Close Preview
          </button>
        </div>
        <div class="bz-banner bz-banner--info">
          <app-bz-icon name="lock" [size]="16" />
          <span>
            Verified field reference sheet for <strong>{{ active.projectTitle }}</strong>. Contact your Contractor PM if a site condition requires a revision.
          </span>
        </div>
      </section>
    }
  `,
  styles: [
    `
      .sd-toolbar {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        flex-wrap: wrap;
        margin-bottom: 16px;
      }
      .sd-search {
        max-width: 280px;
      }
      .sd-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 14px;
        @media (max-width: 860px) {
          grid-template-columns: 1fr;
        }
      }
      .sd-head {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 10px;
      }
      .sd-cat {
        font-size: 0.7rem;
        font-weight: 700;
        text-transform: uppercase;
        color: var(--bz-orange-hover);
      }
      .sd-meta {
        display: flex;
        justify-content: space-between;
        gap: 10px;
        font-size: 0.75rem;
        color: var(--bz-text-secondary);
        margin: 12px 0;
      }
      .sd-actions {
        display: flex;
        justify-content: flex-end;
      }
      .sd-preview {
        margin-top: 16px;
      }
    `,
  ],
})
export class SupervisorDrawingsViewComponent implements OnInit {
  private readonly supervisorService = inject(SiteSupervisorService);
  private readonly toast = inject(ToastService);

  readonly scopedProjectId = input<string>('');

  readonly drawings = signal<readonly SupervisorDrawingItem[]>([]);
  readonly search = signal<string>('');
  readonly categoryFilter = signal<string>('All');
  readonly selectedDrawing = signal<SupervisorDrawingItem | null>(null);

  readonly categories = ['All', 'Architectural', 'Structural', 'MEP'];

  readonly filteredDrawings = computed(() => {
    const cat = this.categoryFilter();
    const q = this.search().trim().toLowerCase();
    return this.drawings().filter((d) => {
      if (cat !== 'All' && d.category !== cat) return false;
      if (!q) return true;
      return d.title.toLowerCase().includes(q) || d.fileName.toLowerCase().includes(q);
    });
  });

  ngOnInit(): void {
    this.supervisorService.getPermittedDrawings(this.scopedProjectId() || undefined).subscribe({
      next: (list) => this.drawings.set(list),
      error: (err) => this.toast.error(err?.message || 'Unable to load permitted drawings.'),
    });
  }
}
