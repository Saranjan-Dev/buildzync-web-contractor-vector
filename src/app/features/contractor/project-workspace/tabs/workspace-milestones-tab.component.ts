import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { CreateTaskPayload, Milestone, ProjectTask } from '../../../../data/models';
import {
  BzIconComponent,
  DualProgressBarComponent,
  EmptyStateComponent,
  StatusBadgeComponent,
} from '../../../../shared/components';

@Component({
  selector: 'app-workspace-milestones-tab',
  standalone: true,
  imports: [
    FormsModule,
    BzIconComponent,
    StatusBadgeComponent,
    DualProgressBarComponent,
    EmptyStateComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="ms-header">
      <div>
        <h2 class="bz-card-title">WBS Milestones & Field Execution Tasks</h2>
        <p class="bz-page-subtitle">
          Track physical vs. Owner-accepted progress and publish verified task evidence prior to milestone sign-off.
        </p>
      </div>
      @if (isPm()) {
        <button
          type="button"
          class="bz-btn bz-btn-primary bz-btn-sm"
          (click)="showTaskForm.set(!showTaskForm())"
        >
          <app-bz-icon name="plus" [size]="15" />
          <span>{{ showTaskForm() ? 'Close Task Form' : 'New Field Task' }}</span>
        </button>
      }
    </div>

    @if (showTaskForm() && isPm()) {
      <form class="bz-card ms-form" (ngSubmit)="submitTask()">
        <h3 class="bz-card-title">Assign New Site Task</h3>
        <div class="ms-form-grid">
          <div>
            <label class="bz-label" for="new-task-ms">Target Milestone</label>
            <select
              id="new-task-ms"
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
            <label class="bz-label" for="new-task-title">Task Title</label>
            <input
              id="new-task-title"
              class="bz-input"
              name="title"
              [ngModel]="taskTitle()"
              (ngModelChange)="taskTitle.set($event)"
              placeholder="e.g. Balcony Waterproofing & Screed Check"
              required
            />
          </div>
          <div>
            <label class="bz-label" for="new-task-staff">Assigned Supervisor</label>
            <input
              id="new-task-staff"
              class="bz-input"
              name="staff"
              [ngModel]="assignedStaffName()"
              (ngModelChange)="assignedStaffName.set($event)"
            />
          </div>
          <div>
            <label class="bz-label" for="new-task-priority">Priority</label>
            <select
              id="new-task-priority"
              class="bz-select"
              name="priority"
              [ngModel]="priority()"
              (ngModelChange)="priority.set($event)"
            >
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Critical">Critical</option>
            </select>
          </div>
          <div>
            <label class="bz-label" for="new-task-due">Due Date</label>
            <input
              id="new-task-due"
              type="date"
              class="bz-input"
              name="dueDate"
              [ngModel]="dueDate()"
              (ngModelChange)="dueDate.set($event)"
            />
          </div>
        </div>
        <div class="ms-form-actions">
          <button type="submit" class="bz-btn bz-btn-primary" [disabled]="busy() || !taskTitle().trim()">
            Create Task
          </button>
        </div>
      </form>
    }

    <!-- Milestones Grid -->
    <section class="ms-grid">
      @for (ms of milestones(); track ms.id) {
        <article class="bz-card ms-card">
          <div class="ms-card-head">
            <div>
              <span class="ms-seq">MILESTONE {{ ms.sequenceNo }} · {{ ms.weightPercent }}% WEIGHT</span>
              <h3 class="bz-card-title">{{ ms.title }}</h3>
              <p class="bz-page-subtitle">{{ ms.plannedStartDate }} → {{ ms.plannedEndDate }}</p>
            </div>
            <app-status-badge [status]="ms.status" />
          </div>

          <app-dual-progress-bar
            [reportedPercent]="ms.reportedProgressPercent"
            [acceptedPercent]="ms.acceptedProgressPercent"
          />

          <div class="ms-card-footer">
            <span class="ms-meta">
              {{ tasksForMilestone(ms.id).length }} linked task(s)
            </span>
            @if (isPm() && (ms.status === 'InProgress' || ms.status === 'Planned')) {
              <button
                type="button"
                class="bz-btn bz-btn-secondary bz-btn-sm"
                [disabled]="busy()"
                (click)="submitMilestone.emit(ms.id)"
              >
                Submit for Owner Sign-Off
              </button>
            }
          </div>
        </article>
      } @empty {
        <app-empty-state
          icon="layers"
          title="No Milestones Defined"
          description="Milestones are initialized from the dual-confirmed agreement."
        />
      }
    </section>

    <!-- Tasks Execution Table -->
    <section class="bz-card ms-tasks-card">
      <div class="ms-header">
        <div>
          <h3 class="bz-card-title">Execution Tasks & AI Photo Readiness Pre-Check</h3>
          <p class="bz-page-subtitle">
            Tasks submitted by Supervisors require PM verification before Owner publication.
          </p>
        </div>
      </div>

      <div class="ms-table-wrap">
        <table class="bz-table">
          <thead>
            <tr>
              <th>Task & Evidence</th>
              <th>Assignee</th>
              <th>Due Date</th>
              <th>AI Pre-Check</th>
              <th>Status</th>
              @if (isPm()) {
                <th>Action</th>
              }
            </tr>
          </thead>
          <tbody>
            @for (task of tasks(); track task.id) {
              <tr>
                <td>
                  <strong>{{ task.title }}</strong>
                  @if (task.completionNotes) {
                    <div class="ms-sub">{{ task.completionNotes }}</div>
                  }
                  @if (task.evidencePhotoUrls.length > 0) {
                    <div class="ms-photos">{{ task.evidencePhotoUrls.length }} photo(s) attached</div>
                  }
                </td>
                <td>{{ task.assignedStaffName || 'Unassigned' }}</td>
                <td>{{ task.dueDate }}</td>
                <td>
                  @if (task.evidencePhotoUrls.length > 0) {
                    <span class="ms-ai-pill">
                      <app-bz-icon name="sparkles" [size]="12" />
                      Advisory: {{ task.defects.length > 0 ? '68% Check' : '92% Ready' }}
                    </span>
                  } @else {
                    <span class="ms-sub">No photos yet</span>
                  }
                </td>
                <td><app-status-badge [status]="task.status" /></td>
                @if (isPm()) {
                  <td>
                    @if (task.status === 'SubmittedForPMReview') {
                      <button
                        type="button"
                        class="bz-btn bz-btn-success bz-btn-sm"
                        [disabled]="busy()"
                        (click)="publishTask.emit(task.id)"
                      >
                        Publish to Owner
                      </button>
                    } @else {
                      <span class="ms-sub">—</span>
                    }
                  </td>
                }
              </tr>
            } @empty {
              <tr>
                <td [attr.colspan]="isPm() ? 6 : 5">No tasks created for this project yet.</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </section>
  `,
  styles: [
    `
      .ms-header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 12px;
        margin-bottom: 14px;
      }
      .ms-form {
        margin-bottom: 16px;
      }
      .ms-form-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
        gap: 12px;
        margin-top: 12px;
      }
      .ms-form-actions {
        margin-top: 12px;
        display: flex;
        justify-content: flex-end;
      }
      .ms-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 14px;
        margin-bottom: 16px;
        @media (max-width: 900px) {
          grid-template-columns: 1fr;
        }
      }
      .ms-card-head {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 10px;
        margin-bottom: 12px;
      }
      .ms-seq {
        display: block;
        font-size: 0.6875rem;
        font-weight: 700;
        color: var(--bz-orange-hover);
        letter-spacing: 0.04em;
        margin-bottom: 2px;
      }
      .ms-card-footer {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        margin-top: 12px;
      }
      .ms-meta,
      .ms-sub {
        font-size: 0.75rem;
        color: var(--bz-text-secondary);
      }
      .ms-photos {
        font-size: 0.72rem;
        color: var(--bz-info-text);
        font-weight: 600;
        margin-top: 2px;
      }
      .ms-ai-pill {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 3px 8px;
        border-radius: var(--bz-radius-pill);
        background: var(--bz-purple-soft);
        color: var(--bz-purple-text);
        font-size: 0.7rem;
        font-weight: 700;
      }
      .ms-table-wrap {
        overflow-x: auto;
      }
    `,
  ],
})
export class WorkspaceMilestonesTabComponent {
  readonly milestones = input<readonly Milestone[]>([]);
  readonly tasks = input<readonly ProjectTask[]>([]);
  readonly isPm = input<boolean>(false);
  readonly busy = input<boolean>(false);

  readonly createTask = output<CreateTaskPayload>();
  readonly publishTask = output<string>();
  readonly submitMilestone = output<string>();

  readonly showTaskForm = signal<boolean>(false);
  readonly milestoneOverrideId = signal<string>('');
  readonly taskTitle = signal<string>('');
  readonly assignedStaffName = signal<string>('Ruwan Jayawardena');
  readonly priority = signal<ProjectTask['priority']>('High');
  readonly dueDate = signal<string>('2026-12-18');

  readonly selectedMilestoneId = computed(
    () => this.milestoneOverrideId() || this.milestones()[0]?.id || '',
  );

  tasksForMilestone(milestoneId: string): readonly ProjectTask[] {
    return this.tasks().filter((t) => t.milestoneId === milestoneId);
  }

  submitTask(): void {
    const msId = this.selectedMilestoneId();
    const title = this.taskTitle().trim();
    if (!msId || !title) return;

    this.createTask.emit({
      milestoneId: msId,
      title,
      assignedStaffName: this.assignedStaffName(),
      priority: this.priority(),
      dueDate: this.dueDate(),
    });
    this.taskTitle.set('');
    this.showTaskForm.set(false);
  }
}
