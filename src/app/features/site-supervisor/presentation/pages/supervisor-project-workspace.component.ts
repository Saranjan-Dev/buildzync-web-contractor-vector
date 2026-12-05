import { ChangeDetectionStrategy, Component, OnInit, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SiteSupervisorService } from '../../../../core/services/site-supervisor.service';
import type { SupervisorSiteSummary, SupervisorTabKey } from '../../../../data/models';
import { BzIconComponent, StatusBadgeComponent } from '../../../../shared/components';
import { WorkspaceProcurementTabComponent } from '../../../contractor/project-workspace/tabs/workspace-procurement-tab.component';
import { SupervisorAttendanceComponent } from './supervisor-attendance.component';
import { SupervisorDailyReportsComponent } from './supervisor-daily-reports.component';
import { SupervisorDrawingsViewComponent } from './supervisor-drawings.component';
import { SupervisorGateReceiptsComponent } from './supervisor-gate-receipts.component';
import { SupervisorTasksComponent } from './supervisor-tasks.component';
import { SupervisorTeamChatComponent } from './supervisor-team-chat.component';

const SUPERVISOR_TABS: readonly { key: SupervisorTabKey; label: string }[] = [
  { key: 'tasks', label: 'Tasks' },
  { key: 'attendance', label: 'Attendance' },
  { key: 'reports', label: 'Daily Reports' },
  { key: 'materials', label: 'Material Requests' },
  { key: 'receipts', label: 'Gate Receipts' },
  { key: 'drawings', label: 'Drawings' },
  { key: 'chat', label: 'Team Chat' },
];

@Component({
  selector: 'app-supervisor-project-workspace',
  standalone: true,
  imports: [
    RouterLink,
    BzIconComponent,
    StatusBadgeComponent,
    SupervisorTasksComponent,
    SupervisorAttendanceComponent,
    SupervisorDailyReportsComponent,
    WorkspaceProcurementTabComponent,
    SupervisorGateReceiptsComponent,
    SupervisorDrawingsViewComponent,
    SupervisorTeamChatComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="spw-page">
      <div>
        <a class="bz-btn bz-btn-ghost bz-btn-sm" routerLink="/supervisor/sites">
          <app-bz-icon name="arrow-left" [size]="15" />
          <span>Back to Assigned Sites</span>
        </a>
      </div>

      @if (site(); as current) {
        <header class="bz-card spw-hero">
          <div>
            <div class="spw-badges">
              <app-status-badge [status]="current.status" />
              <span class="spw-chip">{{ current.category }} · {{ current.district }}</span>
            </div>
            <h1 class="bz-page-title">{{ current.title }}</h1>
            <p class="bz-page-subtitle">{{ current.siteAddress }} · {{ current.assignedRoleLabel }}</p>
          </div>
          <div class="spw-progress">
            <span>Physical Progress</span>
            <strong class="bz-kpi-value">{{ current.reportedProgressPercent }}%</strong>
          </div>
        </header>
      }

      <nav class="spw-tabs" aria-label="Site Execution Tabs">
        @for (item of tabs; track item.key) {
          <button
            type="button"
            class="spw-tab-btn"
            [class.is-active]="activeTab() === item.key"
            (click)="activeTab.set(item.key)"
          >
            {{ item.label }}
          </button>
        }
      </nav>

      <section>
        @switch (activeTab()) {
          @case ('tasks') {
            <app-supervisor-tasks [scopedProjectId]="projectId()" />
          }
          @case ('attendance') {
            <app-supervisor-attendance [scopedProjectId]="projectId()" />
          }
          @case ('reports') {
            <app-supervisor-daily-reports [scopedProjectId]="projectId()" />
          }
          @case ('materials') {
            <app-workspace-procurement-tab [projectId]="projectId()" [isPm]="false" />
          }
          @case ('receipts') {
            <app-supervisor-gate-receipts [scopedProjectId]="projectId()" />
          }
          @case ('drawings') {
            <app-supervisor-drawings [scopedProjectId]="projectId()" />
          }
          @case ('chat') {
            <app-supervisor-team-chat [scopedProjectId]="projectId()" />
          }
        }
      </section>
    </div>
  `,
  styles: [
    `
      .spw-page {
        display: flex;
        flex-direction: column;
        gap: 16px;
      }
      .spw-hero {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 16px;
        flex-wrap: wrap;
      }
      .spw-badges {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 6px;
      }
      .spw-chip {
        padding: 2px 10px;
        border-radius: var(--bz-radius-pill);
        background: var(--bz-slate-100);
        font-size: 0.72rem;
        font-weight: 700;
      }
      .spw-progress {
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        font-size: 0.75rem;
      }
      .spw-tabs {
        display: flex;
        gap: 6px;
        flex-wrap: wrap;
        border-bottom: 1px solid var(--bz-border);
        padding-bottom: 8px;
      }
      .spw-tab-btn {
        padding: 8px 14px;
        border-radius: var(--bz-radius-xs);
        border: 1px solid var(--bz-slate-200);
        background: var(--bz-surface);
        color: var(--bz-text-secondary);
        font-size: 0.8125rem;
        font-weight: 600;
        cursor: pointer;
        &.is-active {
          background: var(--bz-slate-900);
          border-color: var(--bz-slate-900);
          color: #ffffff;
        }
      }
    `,
  ],
})
export class SupervisorProjectWorkspaceComponent implements OnInit {
  private readonly supervisorService = inject(SiteSupervisorService);

  readonly projectId = input<string>('');
  readonly tabs = SUPERVISOR_TABS;
  readonly activeTab = signal<SupervisorTabKey>('tasks');
  readonly site = signal<SupervisorSiteSummary | null>(null);

  ngOnInit(): void {
    this.supervisorService.getAssignedSites().subscribe((list) => {
      this.site.set(list.find((s) => s.projectId === this.projectId()) ?? null);
    });
  }
}
