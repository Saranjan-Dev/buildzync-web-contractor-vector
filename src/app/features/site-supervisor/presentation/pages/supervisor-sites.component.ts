import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SiteSupervisorService } from '../../../../core/services/site-supervisor.service';
import { ToastService } from '../../../../core/services/toast.service';
import type { SupervisorSiteSummary } from '../../../../data/models';
import { EmptyStateComponent, StatusBadgeComponent } from '../../../../shared/components';

@Component({
  selector: 'app-supervisor-sites',
  standalone: true,
  imports: [RouterLink, StatusBadgeComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="bz-page-header">
      <div>
        <h1 class="bz-page-title">Assigned Construction Sites</h1>
        <p class="bz-page-subtitle">
          Projects explicitly assigned to your field account. Commercial contract sums and claims remain hidden.
        </p>
      </div>
    </div>

    @if (loading()) {
      <div class="bz-card">Loading assigned sites...</div>
    } @else {
      <div class="bz-grid-2">
        @for (site of sites(); track site.projectId) {
          <article class="bz-card">
            <div class="ss-head">
              <div>
                <span class="ss-cat">{{ site.category }} · {{ site.district }}</span>
                <h2 class="bz-card-title">{{ site.title }}</h2>
                <p class="bz-page-subtitle">{{ site.siteAddress }}</p>
              </div>
              <app-status-badge [status]="site.status" />
            </div>

            <div class="ss-meta">{{ site.assignedRoleLabel }}</div>

            <div class="ss-progress">
              <div class="ss-progress__row">
                <span>Physical Progress</span>
                <strong>{{ site.reportedProgressPercent }}%</strong>
              </div>
              <div class="ss-bar">
                <div class="ss-bar__fill" [style.width.%]="site.reportedProgressPercent"></div>
              </div>
            </div>

            <div class="ss-actions">
              <a class="bz-btn bz-btn-primary bz-btn-sm" [routerLink]="['/supervisor/sites', site.projectId]">
                Open Site Workspace
              </a>
              <a class="bz-btn bz-btn-secondary bz-btn-sm" [routerLink]="['/supervisor/tasks']" [queryParams]="{ projectId: site.projectId }">
                Tasks ({{ site.openTasksCount }})
              </a>
              <a class="bz-btn bz-btn-secondary bz-btn-sm" [routerLink]="['/supervisor/attendance']" [queryParams]="{ projectId: site.projectId }">
                Roll Call
              </a>
            </div>
          </article>
        } @empty {
          <app-empty-state
            icon="building"
            title="No Assigned Sites"
            description="Your account currently has no active site assignments."
          />
        }
      </div>
    }
  `,
  styles: [
    `
      .ss-head {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 10px;
      }
      .ss-cat {
        font-size: 0.7rem;
        font-weight: 700;
        text-transform: uppercase;
        color: var(--bz-orange-hover);
      }
      .ss-meta {
        margin: 10px 0;
        font-size: 0.8125rem;
        font-weight: 600;
        color: var(--bz-slate-700);
      }
      .ss-progress {
        margin: 10px 0 14px;
      }
      .ss-progress__row {
        display: flex;
        justify-content: space-between;
        font-size: 0.75rem;
        margin-bottom: 6px;
      }
      .ss-bar {
        height: 8px;
        border-radius: var(--bz-radius-pill);
        background: var(--bz-slate-200);
        overflow: hidden;
      }
      .ss-bar__fill {
        height: 100%;
        background: var(--bz-emerald);
      }
      .ss-actions {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
      }
    `,
  ],
})
export class SupervisorSitesComponent implements OnInit {
  private readonly supervisorService = inject(SiteSupervisorService);
  private readonly toast = inject(ToastService);

  readonly loading = signal<boolean>(true);
  readonly sites = signal<readonly SupervisorSiteSummary[]>([]);

  ngOnInit(): void {
    this.supervisorService.getAssignedSites().subscribe({
      next: (list) => {
        this.sites.set(list);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.toast.error(err?.message || 'Unable to load assigned sites.');
      },
    });
  }
}
