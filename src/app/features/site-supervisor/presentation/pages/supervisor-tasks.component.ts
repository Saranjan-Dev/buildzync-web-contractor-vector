import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SiteSupervisorService } from '../../../../core/services/site-supervisor.service';
import { ToastService } from '../../../../core/services/toast.service';
import type { ProjectTask, SupervisorSiteSummary, SupervisorTaskUpdatePayload } from '../../../../data/models';
import { EmptyStateComponent, StatusBadgeComponent } from '../../../../shared/components';

@Component({
  selector: 'app-supervisor-tasks',
  standalone: true,
  imports: [FormsModule, StatusBadgeComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="bz-page-header">
      <div>
        <h1 class="bz-page-title">Field Work Tasks</h1>
        <p class="bz-page-subtitle">
          Update execution status, attach field photo evidence, and submit completed tasks for Contractor PM review.
        </p>
      </div>
    </div>

    <div class="st-toolbar">
      <select
        class="bz-select st-select"
        [ngModel]="selectedSiteId()"
        (ngModelChange)="selectedSiteId.set($event)"
        aria-label="Filter by assigned site"
      >
        <option value="">All Assigned Sites</option>
        @for (site of sites(); track site.projectId) {
          <option [value]="site.projectId">{{ site.title }}</option>
        }
      </select>

      <div class="bz-filter-pills">
        @for (status of statusFilters; track status) {
          <button
            type="button"
            class="bz-pill-btn"
            [class.active]="statusFilter() === status"
            (click)="statusFilter.set(status)"
          >
            {{ status }}
          </button>
        }
      </div>
    </div>

    @if (loading()) {
      <div class="bz-card">Loading field tasks...</div>
    } @else {
      <div class="st-list">
        @for (task of filteredTasks(); track task.id) {
          <article class="bz-card">
            <div class="st-card-head">
              <div>
                <span class="st-site-label">{{ siteNameFor(task.projectId) }} · Due {{ task.dueDate }}</span>
                <h2 class="bz-card-title">{{ task.title }}</h2>
              </div>
              <div class="st-badges">
                <app-status-badge [status]="task.priority" />
                <app-status-badge [status]="task.status" />
              </div>
            </div>

            @if (task.defects.length > 0) {
              <div class="bz-banner bz-banner--danger st-defect">
                <strong>Flagged Defect:</strong> {{ task.defects[0].description }}
              </div>
            }

            <div class="st-update-grid">
              <div>
                <label class="bz-label" [for]="'notes-' + task.id">Field Progress / Rectification Notes</label>
                <input
                  [id]="'notes-' + task.id"
                  class="bz-input"
                  [ngModel]="draftNotes()[task.id] || task.completionNotes || ''"
                  (ngModelChange)="setDraftNote(task.id, $event)"
                  placeholder="Describe completed site work or blocker..."
                />
              </div>
              <div>
                <label class="bz-label" [for]="'photo-' + task.id">Attach Evidence Photo</label>
                <input
                  [id]="'photo-' + task.id"
                  type="file"
                  accept="image/*"
                  class="bz-input"
                  (change)="onPhotoPicked(task.id, $event)"
                />
              </div>
            </div>

            <div class="st-actions">
              <span class="st-photo-count">{{ task.evidencePhotoUrls.length }} photo(s) attached</span>
              <div class="st-btn-group">
                <button
                  type="button"
                  class="bz-btn bz-btn-secondary bz-btn-sm"
                  [disabled]="saving()"
                  (click)="updateStatus(task, 'InProgress')"
                >
                  Mark In Progress
                </button>
                <button
                  type="button"
                  class="bz-btn bz-btn-danger bz-btn-sm"
                  [disabled]="saving()"
                  (click)="updateStatus(task, 'Blocked')"
                >
                  Flag Blocker
                </button>
                <button
                  type="button"
                  class="bz-btn bz-btn-primary bz-btn-sm"
                  [disabled]="saving()"
                  (click)="updateStatus(task, 'SubmittedForPMReview')"
                >
                  Submit for PM Review
                </button>
              </div>
            </div>
          </article>
        } @empty {
          <app-empty-state
            icon="clipboard"
            title="No Matching Field Tasks"
            description="Adjust your site or status filter to view assigned field work items."
          />
        }
      </div>
    }
  `,
  styles: [
    `
      .st-toolbar {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        flex-wrap: wrap;
        margin-bottom: 16px;
      }
      .st-select {
        max-width: 280px;
      }
      .st-list {
        display: grid;
        gap: 14px;
      }
      .st-card-head {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 12px;
        flex-wrap: wrap;
        margin-bottom: 10px;
      }
      .st-site-label {
        display: block;
        font-size: 0.72rem;
        font-weight: 700;
        color: var(--bz-text-secondary);
        margin-bottom: 2px;
      }
      .st-badges {
        display: flex;
        gap: 6px;
      }
      .st-defect {
        margin-bottom: 12px;
      }
      .st-update-grid {
        display: grid;
        grid-template-columns: 1.4fr 1fr;
        gap: 12px;
        @media (max-width: 760px) {
          grid-template-columns: 1fr;
        }
      }
      .st-actions {
        margin-top: 12px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
      }
      .st-photo-count {
        font-size: 0.75rem;
        color: var(--bz-info-text);
        font-weight: 600;
      }
      .st-btn-group {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
      }
    `,
  ],
})
export class SupervisorTasksComponent implements OnInit {
  private readonly supervisorService = inject(SiteSupervisorService);
  private readonly toast = inject(ToastService);

  readonly scopedProjectId = input<string>('');
  readonly projectId = input<string>('');

  readonly loading = signal<boolean>(true);
  readonly saving = signal<boolean>(false);
  readonly sites = signal<readonly SupervisorSiteSummary[]>([]);
  readonly tasks = signal<readonly ProjectTask[]>([]);
  readonly selectedSiteId = signal<string>('');
  readonly statusFilter = signal<string>('All');
  readonly draftNotes = signal<Record<string, string>>({});
  readonly draftPhotos = signal<Record<string, string>>({});

  readonly statusFilters = ['All', 'InProgress', 'Blocked', 'DefectFlagged', 'SubmittedForPMReview'];

  readonly filteredTasks = computed(() => {
    const siteId = this.scopedProjectId() || this.selectedSiteId();
    const status = this.statusFilter();
    return this.tasks().filter((t) => {
      if (siteId && t.projectId !== siteId) return false;
      if (status !== 'All' && t.status !== status) return false;
      return true;
    });
  });

  ngOnInit(): void {
    const preselected = this.scopedProjectId() || this.projectId();
    if (preselected) {
      this.selectedSiteId.set(preselected);
    }

    this.supervisorService.getAssignedSites().subscribe((list) => this.sites.set(list));
    this.loadTasks();
  }

  siteNameFor(projectId: string): string {
    return this.sites().find((s) => s.projectId === projectId)?.title ?? projectId;
  }

  setDraftNote(taskId: string, val: string): void {
    this.draftNotes.update((prev) => ({ ...prev, [taskId]: val }));
  }

  onPhotoPicked(taskId: string, event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (file) {
      this.draftPhotos.update((prev) => ({ ...prev, [taskId]: file.name }));
    }
  }

  updateStatus(
    task: ProjectTask,
    status: SupervisorTaskUpdatePayload['status'],
  ): void {
    this.saving.set(true);
    this.supervisorService
      .updateTaskStatus(task.id, {
        status,
        completionNotes: this.draftNotes()[task.id] || task.completionNotes || '',
        evidencePhotoName: this.draftPhotos()[task.id],
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.toast.success(`Task marked ${status}.`);
          this.loadTasks();
        },
        error: (err) => {
          this.saving.set(false);
          this.toast.error(err?.message || 'Failed to update task.');
        },
      });
  }

  private loadTasks(): void {
    this.supervisorService.getProjectTasks(this.scopedProjectId() || undefined).subscribe({
      next: (list) => {
        this.tasks.set(list);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.toast.error(err?.message || 'Unable to load field tasks.');
      },
    });
  }
}
