import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SiteSupervisorService } from '../../../../core/services/site-supervisor.service';
import { ToastService } from '../../../../core/services/toast.service';
import type { DailySiteReport, SupervisorSiteSummary } from '../../../../data/models';
import { BzIconComponent, EmptyStateComponent, StatusBadgeComponent } from '../../../../shared/components';

@Component({
  selector: 'app-supervisor-daily-reports',
  standalone: true,
  imports: [FormsModule, BzIconComponent, StatusBadgeComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="bz-page-header">
      <div>
        <h1 class="bz-page-title">Daily Site Reports</h1>
        <p class="bz-page-subtitle">
          Submit daily progress logs and site photos to your Contractor PM. Supervisors cannot publish logs directly to the Owner.
        </p>
      </div>
    </div>

    <div class="bz-grid-2">
      <!-- Composer -->
      <form class="bz-card" (ngSubmit)="submitReport()">
        <div class="dr-head">
          <h2 class="bz-card-title">Submit Daily Site Report</h2>
          <button type="button" class="bz-btn bz-btn-secondary bz-btn-sm" (click)="applyVoiceBridgeSample()">
            <app-bz-icon name="sparkles" [size]="14" />
            <span>Voice-to-Log Bridge (EN / தமிழ் / සිංහල)</span>
          </button>
        </div>

        <div class="dr-fields">
          <div>
            <label class="bz-label" for="dr-site">Assigned Site</label>
            <select
              id="dr-site"
              class="bz-select"
              name="projectId"
              [ngModel]="selectedSiteId()"
              (ngModelChange)="selectedSiteId.set($event)"
            >
              @for (site of sites(); track site.projectId) {
                <option [value]="site.projectId">{{ site.title }}</option>
              }
            </select>
          </div>
          <div>
            <label class="bz-label" for="dr-date">Report Date</label>
            <input
              id="dr-date"
              type="date"
              class="bz-input"
              name="reportDate"
              [ngModel]="reportDate()"
              (ngModelChange)="reportDate.set($event)"
            />
          </div>
          <div>
            <label class="bz-label" for="dr-weather">Weather Conditions</label>
            <input
              id="dr-weather"
              class="bz-input"
              name="weather"
              [ngModel]="weatherSummary()"
              (ngModelChange)="weatherSummary.set($event)"
              placeholder="e.g. Clear morning, 29°C, dry site"
            />
          </div>
          <div>
            <label class="bz-label" for="dr-work">Work Completed Today</label>
            <textarea
              id="dr-work"
              class="bz-textarea"
              rows="3"
              name="workSummary"
              [ngModel]="workSummary()"
              (ngModelChange)="workSummary.set($event)"
              placeholder="Summarize trades active, areas completed, and inspections..."
              required
            ></textarea>
          </div>
          <div>
            <label class="bz-label" for="dr-blockers">Site Blockers / Material Needs (Optional)</label>
            <input
              id="dr-blockers"
              class="bz-input"
              name="blockers"
              [ngModel]="blockers()"
              (ngModelChange)="blockers.set($event)"
              placeholder="Note any access, weather, or material delays..."
            />
          </div>
          <div>
            <label class="bz-label" for="dr-photo">Site Photo Evidence</label>
            <input id="dr-photo" type="file" accept="image/*" class="bz-input" (change)="onPhotoPicked($event)" />
          </div>
        </div>

        <div class="dr-footer">
          <button type="submit" class="bz-btn bz-btn-primary" [disabled]="saving() || !workSummary().trim()">
            {{ saving() ? 'Submitting...' : 'Submit to PM for Review' }}
          </button>
        </div>
      </form>

      <!-- Submission History -->
      <section class="bz-card">
        <h2 class="bz-card-title">Recent Submissions</h2>
        <p class="bz-page-subtitle">Status updates as your PM reviews or returns logs</p>

        <div class="dr-list">
          @for (rep of visibleReports(); track rep.id) {
            <article class="bz-card-compact">
              <div class="dr-item-head">
                <div>
                  <strong>{{ rep.reportDate }}</strong>
                  <span class="dr-sub"> · {{ siteNameFor(rep.projectId) }}</span>
                </div>
                <app-status-badge [status]="rep.status" />
              </div>
              <p class="dr-body">{{ rep.workSummary }}</p>
              @if (rep.pmReviewNote) {
                <p class="dr-note"><strong>PM Note:</strong> {{ rep.pmReviewNote }}</p>
              }
            </article>
          } @empty {
            <app-empty-state
              icon="clipboard"
              title="No Reports Submitted"
              description="Submitted daily reports will appear here."
            />
          }
        </div>
      </section>
    </div>
  `,
  styles: [
    `
      .dr-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
        margin-bottom: 12px;
      }
      .dr-fields {
        display: grid;
        gap: 10px;
      }
      .dr-footer {
        margin-top: 14px;
        display: flex;
        justify-content: flex-end;
      }
      .dr-list {
        display: grid;
        gap: 10px;
        margin-top: 12px;
      }
      .dr-item-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        margin-bottom: 6px;
      }
      .dr-sub {
        font-size: 0.75rem;
        color: var(--bz-text-secondary);
      }
      .dr-body {
        margin: 0;
      }
      .dr-note {
        margin: 6px 0 0;
        font-size: 0.75rem;
        color: var(--bz-info-text);
      }
    `,
  ],
})
export class SupervisorDailyReportsComponent implements OnInit {
  private readonly supervisorService = inject(SiteSupervisorService);
  private readonly toast = inject(ToastService);

  readonly scopedProjectId = input<string>('');
  readonly projectId = input<string>('');

  readonly saving = signal<boolean>(false);
  readonly sites = signal<readonly SupervisorSiteSummary[]>([]);
  readonly reports = signal<readonly DailySiteReport[]>([]);

  readonly selectedSiteId = signal<string>('');
  readonly reportDate = signal<string>('2026-12-05');
  readonly weatherSummary = signal<string>('Sunny morning, dry conditions (29°C)');
  readonly workSummary = signal<string>('');
  readonly blockers = signal<string>('');
  readonly photoFileName = signal<string>('');

  readonly visibleReports = computed(() => {
    const scope = this.scopedProjectId();
    return scope ? this.reports().filter((r) => r.projectId === scope) : this.reports();
  });

  ngOnInit(): void {
    this.supervisorService.getAssignedSites().subscribe((list) => {
      this.sites.set(list);
      const initial = this.scopedProjectId() || this.projectId() || list[0]?.projectId || '';
      this.selectedSiteId.set(initial);
    });
    this.loadReports();
  }

  siteNameFor(projectId: string): string {
    return this.sites().find((s) => s.projectId === projectId)?.title ?? projectId;
  }

  onPhotoPicked(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (file) {
      this.photoFileName.set(file.name);
    }
  }

  applyVoiceBridgeSample(): void {
    this.workSummary.set(
      'Completed upper-floor electrical conduit chasing across Bedrooms 2 & 3; 4 crew present; waterproofing primer applied to utility balcony.',
    );
    this.toast.info('Structured draft populated via advisory Voice-to-Log Bridge (no financial values emitted).');
  }

  submitReport(): void {
    const projectId = this.scopedProjectId() || this.selectedSiteId();
    if (!projectId || !this.workSummary().trim()) return;

    this.saving.set(true);
    this.supervisorService
      .submitDailyReport({
        projectId,
        reportDate: this.reportDate(),
        weatherSummary: this.weatherSummary(),
        workSummary: this.workSummary(),
        blockers: this.blockers(),
        photoFileName: this.photoFileName() || undefined,
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.workSummary.set('');
          this.blockers.set('');
          this.photoFileName.set('');
          this.toast.success('Daily site report submitted for PM review.');
          this.loadReports();
        },
        error: (err) => {
          this.saving.set(false);
          this.toast.error(err?.message || 'Unable to submit daily report.');
        },
      });
  }

  private loadReports(): void {
    this.supervisorService.getDailyReports(this.scopedProjectId() || undefined).subscribe((list) => {
      this.reports.set(list);
    });
  }
}
