import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { catchError, of } from 'rxjs';
import { ContractorAiService } from '../../../../core/services/contractor-ai.service';
import { SiteSupervisorService } from '../../../../core/services/site-supervisor.service';
import { ToastService } from '../../../../core/services/toast.service';
import type {
  AiVoiceToDailyLogResult,
  DailySiteReport,
  SupervisorSiteSummary,
} from '../../../../data/models';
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
          <button
            type="button"
            class="bz-btn bz-btn-secondary bz-btn-sm"
            (click)="voicePanelOpen.set(!voicePanelOpen())"
          >
            <app-bz-icon name="sparkles" [size]="14" />
            <span>{{ voicePanelOpen() ? 'Close Voice AI' : 'Voice-to-Daily-Log AI (EN / தமிழ் / සිංහල)' }}</span>
          </button>
        </div>

        @if (voicePanelOpen()) {
          <div class="bz-card-compact dr-voice-panel">
            <div class="dr-voice-top">
              <strong>Trilingual Voice-to-Daily-Log Assistant</strong>
              <select
                class="bz-select dr-locale-select"
                [ngModel]="localeHint()"
                (ngModelChange)="localeHint.set($event)"
                name="voiceLocale"
              >
                <option value="en">English (EN)</option>
                <option value="ta">தமிழ் (TA)</option>
                <option value="si">සිංහල (SI)</option>
              </select>
            </div>

            <textarea
              rows="3"
              class="bz-textarea"
              name="voiceTranscript"
              [ngModel]="voiceTranscript()"
              (ngModelChange)="voiceTranscript.set($event)"
              placeholder="Paste or dictate field voice notes in English, Tamil, or Sinhala (monetary values are automatically redacted)..."
            ></textarea>

            <div class="dr-voice-actions">
              <label class="dr-check">
                <input
                  type="checkbox"
                  name="voiceConsent"
                  [ngModel]="voiceConsentGranted()"
                  (ngModelChange)="voiceConsentGranted.set($event)"
                />
                <span>Voice transcription consent granted</span>
              </label>

              <div class="dr-voice-btns">
                @if (speechSupported) {
                  <button
                    type="button"
                    class="bz-btn bz-btn-secondary bz-btn-sm"
                    (click)="toggleSpeechDictation()"
                  >
                    {{ listening() ? 'Stop Dictation' : 'Mic Dictate' }}
                  </button>
                }
                <button
                  type="button"
                  class="bz-btn bz-btn-primary bz-btn-sm"
                  [disabled]="aiBusy() || !voiceConsentGranted() || voiceTranscript().trim().length < 5"
                  (click)="runVoiceToDailyLog()"
                >
                  {{ aiBusy() ? 'Structuring...' : 'Generate Structured Log' }}
                </button>
              </div>
            </div>

            @if (voiceAiResult(); as aiRes) {
              <div class="dr-voice-preview">
                <div class="dr-voice-badges">
                  <app-status-badge status="Accepted" [customLabel]="'Locale: ' + aiRes.detectedLocale" [showDot]="false" />
                  <app-status-badge status="Verified" [customLabel]="'Crew Est: ' + aiRes.estimatedCrewCount" [showDot]="false" />
                  @if (aiRes.monetaryValuesRedacted) {
                    <app-status-badge status="Issued" customLabel="Monetary Values Redacted" [showDot]="false" />
                  }
                </div>
                <p class="dr-voice-summary"><strong>Draft Work:</strong> {{ aiRes.draftDailyReport.workSummary }}</p>
                @if (aiRes.uncertainSpans.length > 0) {
                  <div class="dr-voice-warn">
                    <strong>Check Uncertain Spans:</strong> {{ aiRes.uncertainSpans.join(', ') }}
                  </div>
                }
                <p class="dr-sub">{{ aiRes.disclaimer }}</p>
                <div class="dr-voice-apply">
                  <button type="button" class="bz-btn bz-btn-success bz-btn-sm" (click)="applyVoiceDraft(aiRes)">
                    Apply AI Draft to Form
                  </button>
                </div>
              </div>
            }
          </div>
        }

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
          <div class="dr-row-2">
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
              <label class="bz-label" for="dr-crew">Crew Count</label>
              <input
                id="dr-crew"
                type="number"
                min="0"
                class="bz-input"
                name="crewCount"
                [ngModel]="crewCount()"
                (ngModelChange)="crewCount.set(+$event || 0)"
              />
            </div>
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
            <label class="bz-label" for="dr-materials">Material Usage Notes (Optional)</label>
            <input
              id="dr-materials"
              class="bz-input"
              name="materialUsage"
              [ngModel]="materialUsageNotes()"
              (ngModelChange)="materialUsageNotes.set($event)"
              placeholder="e.g. 25 bags cement, 12 lengths T12 rebar"
            />
          </div>
          <div>
            <label class="bz-label" for="dr-blockers">Site Blockers / Delays (Optional)</label>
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
            <label class="bz-label" for="dr-safety">Safety Notes (Optional)</label>
            <input
              id="dr-safety"
              class="bz-input"
              name="safetyNotes"
              [ngModel]="safetyNotes()"
              (ngModelChange)="safetyNotes.set($event)"
              placeholder="PPE compliance, toolbox talk, scaffolding checks"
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
      .dr-voice-panel {
        background: var(--bz-slate-50);
        margin-bottom: 12px;
        display: grid;
        gap: 8px;
      }
      .dr-voice-top {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .dr-locale-select {
        max-width: 150px;
      }
      .dr-voice-actions {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .dr-voice-btns {
        display: flex;
        gap: 8px;
      }
      .dr-check {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-size: 0.78rem;
      }
      .dr-voice-preview {
        padding-top: 8px;
        border-top: 1px solid var(--bz-border);
        display: grid;
        gap: 6px;
      }
      .dr-voice-badges {
        display: flex;
        gap: 6px;
        flex-wrap: wrap;
      }
      .dr-voice-summary {
        margin: 0;
        font-size: 0.8125rem;
      }
      .dr-voice-warn {
        font-size: 0.78rem;
        color: var(--bz-warning-text);
      }
      .dr-voice-apply {
        display: flex;
        justify-content: flex-end;
      }
      .dr-fields {
        display: grid;
        gap: 10px;
      }
      .dr-row-2 {
        display: grid;
        grid-template-columns: 1fr 120px;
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
  private readonly contractorAiService = inject(ContractorAiService);
  private readonly toast = inject(ToastService);

  readonly scopedProjectId = input<string>('');
  readonly projectId = input<string>('');

  readonly saving = signal<boolean>(false);
  readonly aiBusy = signal<boolean>(false);
  readonly sites = signal<readonly SupervisorSiteSummary[]>([]);
  readonly reports = signal<readonly DailySiteReport[]>([]);

  readonly selectedSiteId = signal<string>('');
  readonly reportDate = signal<string>(new Date().toISOString().slice(0, 10));
  readonly crewCount = signal<number>(0);
  readonly weatherSummary = signal<string>('Sunny morning, dry conditions (29°C)');
  readonly workSummary = signal<string>('');
  readonly materialUsageNotes = signal<string>('');
  readonly blockers = signal<string>('');
  readonly safetyNotes = signal<string>('');
  readonly photoFileName = signal<string>('');

  // Voice-to-Daily-Log AI state
  readonly voicePanelOpen = signal<boolean>(false);
  readonly localeHint = signal<string>('en');
  readonly voiceTranscript = signal<string>('');
  readonly voiceConsentGranted = signal<boolean>(true);
  readonly voiceAiResult = signal<AiVoiceToDailyLogResult | null>(null);
  readonly listening = signal<boolean>(false);

  readonly speechSupported =
    typeof window !== 'undefined' &&
    Boolean(
      (window as unknown as Record<string, unknown>)['SpeechRecognition'] ||
        (window as unknown as Record<string, unknown>)['webkitSpeechRecognition'],
    );

  private activeRecognition: { stop: () => void } | null = null;

  readonly visibleReports = computed(() => {
    const scope = this.scopedProjectId();
    return scope ? this.reports().filter((r) => r.projectId === scope) : this.reports();
  });

  ngOnInit(): void {
    this.supervisorService
      .getAssignedSites()
      .pipe(catchError(() => of([] as readonly SupervisorSiteSummary[])))
      .subscribe((list) => {
        const safe = list ?? [];
        this.sites.set(safe);
        const initial = this.scopedProjectId() || this.projectId() || safe[0]?.projectId || '';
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

  toggleSpeechDictation(): void {
    if (this.listening()) {
      this.activeRecognition?.stop();
      this.listening.set(false);
      return;
    }

    const win = window as unknown as Record<string, unknown>;
    const SpeechRecCtor = (win['SpeechRecognition'] || win['webkitSpeechRecognition']) as
      | (new () => {
          lang: string;
          interimResults: boolean;
          onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
          onerror: (() => void) | null;
          onend: (() => void) | null;
          start: () => void;
          stop: () => void;
        })
      | undefined;

    if (!SpeechRecCtor) return;

    const rec = new SpeechRecCtor();
    const hint = this.localeHint();
    rec.lang = hint === 'ta' ? 'ta-LK' : hint === 'si' ? 'si-LK' : 'en-US';
    rec.interimResults = false;
    rec.onresult = (ev) => {
      const chunk = ev.results?.[0]?.[0]?.transcript?.trim();
      if (chunk) {
        this.voiceTranscript.update((prev) => (prev ? `${prev} ${chunk}` : chunk));
      }
    };
    rec.onerror = () => this.listening.set(false);
    rec.onend = () => this.listening.set(false);
    this.activeRecognition = rec;
    this.listening.set(true);
    rec.start();
  }

  runVoiceToDailyLog(): void {
    const projectId = this.scopedProjectId() || this.selectedSiteId();
    if (!projectId) {
      this.toast.warning('Select an assigned site before running Voice-to-Daily-Log.');
      return;
    }

    this.aiBusy.set(true);
    this.contractorAiService
      .generateVoiceToDailyLog(projectId, {
        transcriptText: this.voiceTranscript(),
        localeHint: this.localeHint(),
        reportDate: this.reportDate(),
        voiceConsentGranted: this.voiceConsentGranted(),
        evidencePhotos: this.photoFileName() ? [this.photoFileName()] : [],
      })
      .subscribe({
        next: (res) => {
          this.voiceAiResult.set(res);
          this.aiBusy.set(false);
          this.toast.success('Structured daily log draft generated.');
        },
        error: (err) => {
          this.aiBusy.set(false);
          this.toast.error(err?.message || 'Unable to process Voice-to-Daily-Log.');
        },
      });
  }

  applyVoiceDraft(res: AiVoiceToDailyLogResult): void {
    const draft = res.draftDailyReport;
    if (draft.reportDate) {
      this.reportDate.set(draft.reportDate);
    }
    if (draft.weatherSummary) {
      this.weatherSummary.set(draft.weatherSummary);
    }
    if (draft.workSummary) {
      this.workSummary.set(draft.workSummary);
    }
    this.crewCount.set(draft.crewCount ?? res.estimatedCrewCount ?? 0);
    if (draft.materialUsageNotes) {
      this.materialUsageNotes.set(draft.materialUsageNotes);
    }
    if (draft.delayNotes) {
      this.blockers.set(draft.delayNotes);
    }
    if (draft.safetyNotes) {
      this.safetyNotes.set(draft.safetyNotes);
    }
    this.voicePanelOpen.set(false);
    this.toast.info('AI draft applied to report form. Review and submit to PM.');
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
        crewCount: this.crewCount(),
        materialUsageNotes: this.materialUsageNotes() || undefined,
        blockers: this.blockers(),
        safetyNotes: this.safetyNotes() || undefined,
        photoFileName: this.photoFileName() || undefined,
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.workSummary.set('');
          this.materialUsageNotes.set('');
          this.blockers.set('');
          this.safetyNotes.set('');
          this.crewCount.set(0);
          this.photoFileName.set('');
          this.voiceAiResult.set(null);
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
    this.supervisorService
      .getDailyReports(this.scopedProjectId() || undefined)
      .pipe(catchError(() => of([] as readonly DailySiteReport[])))
      .subscribe((list) => {
        this.reports.set(list ?? []);
      });
  }
}
