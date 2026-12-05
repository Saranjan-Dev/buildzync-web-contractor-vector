import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SiteSupervisorService } from '../../../../core/services/site-supervisor.service';
import { ToastService } from '../../../../core/services/toast.service';
import type {
  AttendanceStatus,
  SupervisorAttendanceEntryPayload,
  SupervisorSiteSummary,
} from '../../../../data/models';
import { EmptyStateComponent, StatusBadgeComponent } from '../../../../shared/components';

interface RollCallRowState {
  readonly workforceMemberId: string;
  readonly workerName: string;
  readonly trade: string;
  readonly status: AttendanceStatus;
  readonly hoursWorked: number;
  readonly auditReason: string;
}

@Component({
  selector: 'app-supervisor-attendance',
  standalone: true,
  imports: [FormsModule, StatusBadgeComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="bz-page-header">
      <div>
        <h1 class="bz-page-title">Workforce Roll Call & Morning Muster</h1>
        <p class="bz-page-subtitle">
          Log daily crew attendance per assigned site. Wage rates and payroll values are strictly hidden from Field Staff.
        </p>
      </div>
    </div>

    <div class="bz-card att-controls">
      <div>
        <label class="bz-label" for="att-site">Assigned Site</label>
        <select
          id="att-site"
          class="bz-select"
          [ngModel]="activeSiteId()"
          (ngModelChange)="onSiteChange($event)"
        >
          @for (site of sites(); track site.projectId) {
            <option [value]="site.projectId">{{ site.title }}</option>
          }
        </select>
      </div>
      <div>
        <label class="bz-label" for="att-date">Roll Call Date</label>
        <input
          id="att-date"
          type="date"
          class="bz-input"
          [ngModel]="selectedDate()"
          (ngModelChange)="onDateChange($event)"
        />
      </div>
      <div class="att-summary">
        <span>Present: <strong>{{ presentCount() }}</strong></span>
        <span>Half-Day: <strong>{{ halfDayCount() }}</strong></span>
        <span>Absent: <strong>{{ absentCount() }}</strong></span>
      </div>
    </div>

    <section class="bz-card att-table-card">
      @if (loading()) {
        <p>Loading workforce roster...</p>
      } @else if (rows().length > 0) {
        <div class="att-table-wrap">
          <table class="bz-table">
            <thead>
              <tr>
                <th>Worker</th>
                <th>Trade</th>
                <th>Attendance</th>
                <th>Hours</th>
                <th>Audit Note (Optional)</th>
              </tr>
            </thead>
            <tbody>
              @for (row of rows(); track row.workforceMemberId) {
                <tr>
                  <td><strong>{{ row.workerName }}</strong></td>
                  <td>{{ row.trade }}</td>
                  <td>
                    <div class="att-status-cell">
                      <select
                        class="bz-select"
                        [ngModel]="row.status"
                        (ngModelChange)="updateRow(row.workforceMemberId, { status: $event, hoursWorked: defaultHours($event) })"
                      >
                        <option value="Present">Present</option>
                        <option value="HalfDay">HalfDay</option>
                        <option value="Absent">Absent</option>
                      </select>
                      <app-status-badge [status]="row.status" />
                    </div>
                  </td>
                  <td>
                    <input
                      type="number"
                      min="0"
                      max="16"
                      class="bz-input att-hours"
                      [ngModel]="row.hoursWorked"
                      (ngModelChange)="updateRow(row.workforceMemberId, { hoursWorked: +$event })"
                    />
                  </td>
                  <td>
                    <input
                      type="text"
                      class="bz-input"
                      [ngModel]="row.auditReason"
                      (ngModelChange)="updateRow(row.workforceMemberId, { auditReason: $event })"
                      placeholder="Shift note or leave reason..."
                    />
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <div class="att-footer">
          <button type="button" class="bz-btn bz-btn-primary" [disabled]="saving()" (click)="saveRollCall()">
            {{ saving() ? 'Saving Roll Call...' : 'Save Daily Roll Call' }}
          </button>
        </div>
      } @else {
        <app-empty-state
          icon="users"
          title="No Workforce Assigned"
          description="Ask your Contractor PM to allocate crew members to this site."
        />
      }
    </section>
  `,
  styles: [
    `
      .att-controls {
        display: grid;
        grid-template-columns: 1.2fr 0.8fr 1fr;
        gap: 14px;
        align-items: end;
        margin-bottom: 16px;
        @media (max-width: 860px) {
          grid-template-columns: 1fr;
        }
      }
      .att-summary {
        display: flex;
        gap: 16px;
        padding: 8px 12px;
        border-radius: var(--bz-radius-xs);
        background: var(--bz-slate-50);
        border: 1px solid var(--bz-border);
      }
      .att-table-wrap {
        overflow-x: auto;
      }
      .att-status-cell {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .att-hours {
        max-width: 80px;
      }
      .att-footer {
        margin-top: 14px;
        display: flex;
        justify-content: flex-end;
      }
    `,
  ],
})
export class SupervisorAttendanceComponent implements OnInit {
  private readonly supervisorService = inject(SiteSupervisorService);
  private readonly toast = inject(ToastService);

  readonly scopedProjectId = input<string>('');
  readonly projectId = input<string>('');

  readonly loading = signal<boolean>(true);
  readonly saving = signal<boolean>(false);
  readonly sites = signal<readonly SupervisorSiteSummary[]>([]);
  readonly activeSiteId = signal<string>('');
  readonly selectedDate = signal<string>('2026-12-05');
  readonly rows = signal<readonly RollCallRowState[]>([]);

  readonly presentCount = computed(() => this.rows().filter((r) => r.status === 'Present').length);
  readonly halfDayCount = computed(() => this.rows().filter((r) => r.status === 'HalfDay').length);
  readonly absentCount = computed(() => this.rows().filter((r) => r.status === 'Absent').length);

  ngOnInit(): void {
    this.supervisorService.getAssignedSites().subscribe({
      next: (list) => {
        this.sites.set(list);
        const initial = this.scopedProjectId() || this.projectId() || list[0]?.projectId || '';
        this.activeSiteId.set(initial);
        if (initial) {
          this.loadRoster(initial, this.selectedDate());
        } else {
          this.loading.set(false);
        }
      },
      error: () => this.loading.set(false),
    });
  }

  onSiteChange(siteId: string): void {
    this.activeSiteId.set(siteId);
    this.loadRoster(siteId, this.selectedDate());
  }

  onDateChange(date: string): void {
    this.selectedDate.set(date);
    if (this.activeSiteId()) {
      this.loadRoster(this.activeSiteId(), date);
    }
  }

  defaultHours(status: AttendanceStatus): number {
    if (status === 'Present') return 8;
    if (status === 'HalfDay') return 4;
    return 0;
  }

  updateRow(memberId: string, patch: Partial<RollCallRowState>): void {
    this.rows.update((list) =>
      list.map((r) => (r.workforceMemberId === memberId ? { ...r, ...patch } : r)),
    );
  }

  saveRollCall(): void {
    const siteId = this.activeSiteId();
    if (!siteId) return;
    this.saving.set(true);
    const payload: SupervisorAttendanceEntryPayload[] = this.rows().map((r) => ({
      workforceMemberId: r.workforceMemberId,
      workerName: r.workerName,
      trade: r.trade,
      status: r.status,
      hoursWorked: r.hoursWorked,
      auditReason: r.auditReason || undefined,
    }));

    this.supervisorService.saveAttendanceBatch(siteId, this.selectedDate(), payload).subscribe({
      next: (receipt) => {
        this.saving.set(false);
        this.toast.success(receipt.message ?? 'Roll call saved.');
      },
      error: (err) => {
        this.saving.set(false);
        this.toast.error(err?.message || 'Unable to save roll call.');
      },
    });
  }

  private loadRoster(projectId: string, date: string): void {
    this.loading.set(true);
    this.supervisorService.getWorkforce(projectId).subscribe({
      next: (workers) => {
        this.supervisorService.getAttendance(projectId, date).subscribe({
          next: (existing) => {
            const mapped: RollCallRowState[] = workers.map((w) => {
              const found = existing.find((e) => e.workforceMemberId === w.id);
              return {
                workforceMemberId: w.id,
                workerName: w.fullName,
                trade: w.trade,
                status: found?.status ?? 'Present',
                hoursWorked: found?.hoursWorked ?? 8,
                auditReason: found?.auditReason ?? '',
              };
            });
            this.rows.set(mapped);
            this.loading.set(false);
          },
          error: () => this.loading.set(false),
        });
      },
      error: () => this.loading.set(false),
    });
  }
}
