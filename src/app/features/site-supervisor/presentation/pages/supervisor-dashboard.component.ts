import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SiteSupervisorService } from '../../../../core/services/site-supervisor.service';
import { ToastService } from '../../../../core/services/toast.service';
import type { SupervisorDashboardSnapshot } from '../../../../data/models';
import {
  BzIconComponent,
  EmptyStateComponent,
  StatusBadgeComponent,
} from '../../../../shared/components';

@Component({
  selector: 'app-supervisor-dashboard',
  standalone: true,
  imports: [RouterLink, BzIconComponent, StatusBadgeComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="bz-page-header">
      <div>
        <h1 class="bz-page-title">Field Operations Dashboard</h1>
        <p class="bz-page-subtitle">
          Assigned construction sites only. Commercial values, claims, and supplier pricing are hidden in Field Operations mode.
        </p>
      </div>
      <div class="sup-quick-actions">
        <a class="bz-btn bz-btn-secondary bz-btn-sm" routerLink="/supervisor/attendance">Morning Roll Call</a>
        <a class="bz-btn bz-btn-primary bz-btn-sm" routerLink="/supervisor/reports">Submit Daily Report</a>
      </div>
    </div>

    @if (loading()) {
      <div class="bz-card">Loading field operations overview...</div>
    } @else if (snapshot(); as snap) {
      <div class="sup-kpi-grid">
        <div class="bz-kpi-card">
          <div class="sup-kpi-label">Assigned Sites</div>
          <div class="bz-kpi-value">{{ snap.assignedSites.length }}</div>
        </div>
        <div class="bz-kpi-card">
          <div class="sup-kpi-label">Open Field Tasks</div>
          <div class="bz-kpi-value">{{ snap.tasksDueTodayCount }}</div>
        </div>
        <div class="bz-kpi-card">
          <div class="sup-kpi-label">Attendance Logged</div>
          <div class="bz-kpi-value">{{ snap.attendanceLoggedToday }}</div>
        </div>
        <div class="bz-kpi-card">
          <div class="sup-kpi-label">Open Gate Deliveries</div>
          <div class="bz-kpi-value">{{ snap.openDeliveriesCount }}</div>
        </div>
      </div>

      @if (snap.recentAlerts.length > 0) {
        <section class="bz-card sup-alerts">
          <h2 class="bz-card-title">Today's Field Alerts</h2>
          <ul class="sup-alert-list">
            @for (alert of snap.recentAlerts; track alert) {
              <li>
                <app-bz-icon name="alert-triangle" [size]="15" />
                <span>{{ alert }}</span>
              </li>
            }
          </ul>
        </section>
      }

      <section class="sup-sites-section">
        <div class="sup-section-head">
          <h2 class="bz-card-title">Assigned Construction Sites</h2>
          <a class="bz-btn bz-btn-ghost bz-btn-sm" routerLink="/supervisor/sites">View All Sites</a>
        </div>

        <div class="bz-grid-2">
          @for (site of snap.assignedSites; track site.projectId) {
            <article class="bz-card">
              <div class="sup-site-head">
                <div>
                  <h3 class="bz-card-title">{{ site.title }}</h3>
                  <p class="bz-page-subtitle">{{ site.district }} · {{ site.siteAddress }}</p>
                </div>
                <app-status-badge [status]="site.status" />
              </div>

              <p class="sup-role-tag">{{ site.assignedRoleLabel }}</p>

              <div class="sup-progress-row">
                <span>Physical Field Progress</span>
                <strong>{{ site.reportedProgressPercent }}%</strong>
              </div>
              <div class="sup-bar">
                <div class="sup-bar__fill" [style.width.%]="site.reportedProgressPercent"></div>
              </div>

              <div class="sup-site-footer">
                <span class="sup-meta">{{ site.openTasksCount }} open tasks · {{ site.pendingReportsCount }} report(s) pending review</span>
                <a class="bz-btn bz-btn-primary bz-btn-sm" [routerLink]="['/supervisor/sites', site.projectId]">
                  Open Site Workspace
                </a>
              </div>
            </article>
          } @empty {
            <app-empty-state
              icon="building"
              title="No Assigned Sites"
              description="Ask your Contractor PM to assign you to an active project."
            />
          }
        </div>
      </section>
    }
  `,
  styles: [
    `
      .sup-quick-actions {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
      }
      .sup-kpi-grid {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 14px;
        margin-bottom: 16px;
        @media (max-width: 900px) {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
      .sup-kpi-label {
        font-size: 0.75rem;
        font-weight: 600;
        color: var(--bz-text-secondary);
        margin-bottom: 4px;
      }
      .sup-alerts {
        margin-bottom: 16px;
      }
      .sup-alert-list {
        list-style: none;
        padding: 0;
        margin: 10px 0 0;
        display: grid;
        gap: 8px;
        li {
          display: flex;
          align-items: center;
          gap: 8px;
          color: var(--bz-warning-text);
        }
      }
      .sup-section-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 12px;
      }
      .sup-site-head {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 10px;
      }
      .sup-role-tag {
        margin: 10px 0;
        font-size: 0.75rem;
        font-weight: 600;
        color: var(--bz-orange-hover);
      }
      .sup-progress-row {
        display: flex;
        justify-content: space-between;
        font-size: 0.75rem;
        margin-bottom: 6px;
      }
      .sup-bar {
        height: 8px;
        border-radius: var(--bz-radius-pill);
        background: var(--bz-slate-200);
        overflow: hidden;
      }
      .sup-bar__fill {
        height: 100%;
        background: var(--bz-orange);
      }
      .sup-site-footer {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
        margin-top: 14px;
      }
      .sup-meta {
        font-size: 0.75rem;
        color: var(--bz-text-secondary);
      }
    `,
  ],
})
export class SupervisorDashboardComponent implements OnInit {
  private readonly supervisorService = inject(SiteSupervisorService);
  private readonly toast = inject(ToastService);

  readonly loading = signal<boolean>(true);
  readonly snapshot = signal<SupervisorDashboardSnapshot | null>(null);

  ngOnInit(): void {
    this.supervisorService.getDashboard().subscribe({
      next: (data) => {
        this.snapshot.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.toast.error(err?.message || 'Unable to load field operations dashboard.');
      },
    });
  }
}
