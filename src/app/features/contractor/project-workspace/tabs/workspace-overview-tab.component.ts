import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type {
  Agreement,
  ChatMessage,
  DailySiteReport,
  PostProjectChatPayload,
  Project,
  ReviewDailyReportPayload,
} from '../../../../data/models';
import { BzIconComponent, EmptyStateComponent, StatusBadgeComponent } from '../../../../shared/components';

@Component({
  selector: 'app-workspace-overview-tab',
  standalone: true,
  imports: [DatePipe, DecimalPipe, FormsModule, BzIconComponent, StatusBadgeComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="bz-grid-2">
      <!-- Contract & Agreement Summary -->
      <section class="bz-card">
        <div class="ws-section-head">
          <div>
            <h2 class="bz-card-title">Agreement & Scope Summary</h2>
            <p class="bz-page-subtitle">Dual-confirmed legal baseline & site envelope</p>
          </div>
          @if (agreement()) {
            <app-status-badge [status]="agreement()!.status" />
          }
        </div>

        <dl class="ws-kv-list">
          <div class="ws-kv-row">
            <dt>Site Location</dt>
            <dd>{{ project().unlockedSiteAddress || project().privateSiteAddress }} ({{ project().district }})</dd>
          </div>
          <div class="ws-kv-row">
            <dt>Owner / Client</dt>
            <dd>{{ project().ownerName || 'Private Client (Pending Link)' }}</dd>
          </div>
          @if (isPm()) {
            <div class="ws-kv-row">
              <dt>Approved Contract Sum</dt>
              <dd class="bz-money">LKR {{ (project().approvedContractLkr ?? project().originalContractLkr ?? 0) | number: '1.0-0' }}</dd>
            </div>
          }
          <div class="ws-kv-row">
            <dt>Target Schedule</dt>
            <dd>{{ project().requestedStartDate }} → {{ project().targetCompletionDate }}</dd>
          </div>
          @if (agreement()) {
            <div class="ws-kv-row">
              <dt>Agreement Baseline</dt>
              <dd>v{{ agreement()!.version }} · {{ agreement()!.durationDays }} Days</dd>
            </div>
          }
        </dl>

        <div class="ws-scope-box">
          <strong>Scope Envelope (v{{ project().scopeVersion }}):</strong>
          <p>{{ project().scopeSummary }}</p>
        </div>
      </section>

      <!-- Owner-Contractor Communication Thread (PM only) or Internal Note -->
      <section class="bz-card">
        <div class="ws-section-head">
          <div>
            <h2 class="bz-card-title">{{ isPm() ? 'Owner–Contractor Project Thread' : 'Internal Field Coordination' }}</h2>
            <p class="bz-page-subtitle">
              {{ isPm() ? 'Auditable client communication (chat messages never constitute variation approval)' : 'Private Contractor PM & Site Supervisor coordination thread' }}
            </p>
          </div>
          <app-bz-icon name="message-square" [size]="18" />
        </div>

        <div class="ws-chat-feed">
          @for (msg of visibleMessages(); track msg.id) {
            <article class="ws-chat-bubble" [class.is-self]="msg.senderRole !== 'Owner'">
              <header class="ws-chat-meta">
                <strong>{{ msg.senderName }}</strong>
                <span>{{ msg.senderRole }} · {{ msg.timestamp | date: 'MMM d, HH:mm' }}</span>
              </header>
              <p>{{ msg.text }}</p>
            </article>
          } @empty {
            <app-empty-state
              icon="message-square"
              title="No Messages Yet"
              description="Start a documented project clarification thread below."
            />
          }
        </div>

        <form class="ws-chat-form" (ngSubmit)="submitChat()">
          <input
            type="text"
            class="bz-input"
            name="chatDraft"
            [ngModel]="chatDraft()"
            (ngModelChange)="chatDraft.set($event)"
            placeholder="Write a project update or clarification..."
          />
          <button type="submit" class="bz-btn bz-btn-primary" [disabled]="busy() || !chatDraft().trim()">
            Send
          </button>
        </form>
      </section>
    </div>

    <!-- Daily Site Logs & PM Review Queue -->
    <section class="bz-card ws-mt">
      <div class="ws-section-head">
        <div>
          <h2 class="bz-card-title">Daily Site Logs & PM Publication Queue</h2>
          <p class="bz-page-subtitle">
            Site Supervisors submit logs; only Contractor PMs may publish approved logs to the Owner Mobile App.
          </p>
        </div>
      </div>

      <div class="ws-stack">
        @for (report of dailyReports(); track report.id) {
          <article class="bz-card-compact ws-log-card">
            <div class="ws-log-head">
              <div>
                <strong>{{ report.reportDate }}</strong>
                <span class="ws-muted"> · {{ report.submittedByName }} · {{ report.weatherSummary }}</span>
              </div>
              <app-status-badge [status]="report.status" />
            </div>

            <p class="ws-log-body">{{ report.workSummary }}</p>
            @if (report.blockers) {
              <p class="ws-log-blocker"><strong>Blocker:</strong> {{ report.blockers }}</p>
            }
            @if (report.pmReviewNote) {
              <p class="ws-log-note"><strong>PM Review Note:</strong> {{ report.pmReviewNote }}</p>
            }

            @if (isPm() && report.status === 'Submitted') {
              <div class="ws-review-bar">
                <input
                  type="text"
                  class="bz-input"
                  [ngModel]="reviewNotes()[report.id] || ''"
                  (ngModelChange)="setReviewNote(report.id, $event)"
                  placeholder="Optional PM review note or return reason..."
                />
                <button
                  type="button"
                  class="bz-btn bz-btn-success bz-btn-sm"
                  [disabled]="busy()"
                  (click)="onReview(report.id, 'Publish')"
                >
                  Publish to Owner
                </button>
                <button
                  type="button"
                  class="bz-btn bz-btn-danger bz-btn-sm"
                  [disabled]="busy()"
                  (click)="onReview(report.id, 'Return')"
                >
                  Return for Edit
                </button>
              </div>
            }
          </article>
        } @empty {
          <app-empty-state
            icon="clipboard"
            title="No Daily Logs Logged"
            description="Field daily site reports submitted by Site Supervisors will appear here for PM review."
          />
        }
      </div>
    </section>
  `,
  styles: [
    `
      .ws-section-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
        margin-bottom: 14px;
      }
      .ws-mt {
        margin-top: 16px;
      }
      .ws-kv-list {
        margin: 0;
        display: grid;
        gap: 10px;
      }
      .ws-kv-row {
        display: flex;
        justify-content: space-between;
        gap: 12px;
        padding-bottom: 8px;
        border-bottom: 1px solid var(--bz-slate-200);
        dt {
          color: var(--bz-text-secondary);
          font-weight: 600;
        }
        dd {
          margin: 0;
          text-align: right;
          font-weight: 600;
          color: var(--bz-slate-900);
        }
      }
      .ws-scope-box {
        margin-top: 12px;
        padding: 12px;
        border-radius: var(--bz-radius-sm);
        background: var(--bz-slate-50);
        border: 1px solid var(--bz-border);
        p {
          margin: 6px 0 0;
          color: var(--bz-text-secondary);
        }
      }
      .ws-chat-feed {
        display: flex;
        flex-direction: column;
        gap: 10px;
        max-height: 280px;
        overflow-y: auto;
        margin-bottom: 12px;
      }
      .ws-chat-bubble {
        padding: 10px 12px;
        border-radius: var(--bz-radius-sm);
        border: 1px solid var(--bz-border);
        background: var(--bz-slate-50);
        &.is-self {
          background: var(--bz-orange-soft);
          border-color: rgba(255, 122, 0, 0.25);
        }
        p {
          margin: 4px 0 0;
        }
      }
      .ws-chat-meta {
        display: flex;
        justify-content: space-between;
        gap: 8px;
        font-size: 0.72rem;
        color: var(--bz-text-secondary);
      }
      .ws-chat-form {
        display: flex;
        gap: 8px;
      }
      .ws-stack {
        display: grid;
        gap: 12px;
      }
      .ws-log-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        margin-bottom: 6px;
      }
      .ws-muted {
        color: var(--bz-text-secondary);
        font-size: 0.75rem;
      }
      .ws-log-body {
        margin: 0 0 6px;
      }
      .ws-log-blocker {
        margin: 4px 0;
        color: var(--bz-warning-text);
      }
      .ws-log-note {
        margin: 4px 0;
        color: var(--bz-info-text);
      }
      .ws-review-bar {
        display: flex;
        gap: 8px;
        margin-top: 10px;
        flex-wrap: wrap;
      }
    `,
  ],
})
export class WorkspaceOverviewTabComponent {
  readonly project = input.required<Project>();
  readonly agreement = input<Agreement | null>(null);
  readonly dailyReports = input<readonly DailySiteReport[]>([]);
  readonly chatMessages = input<readonly ChatMessage[]>([]);
  readonly isPm = input<boolean>(false);
  readonly busy = input<boolean>(false);

  readonly reviewDailyReport = output<{ reportId: string; payload: ReviewDailyReportPayload }>();
  readonly postChat = output<PostProjectChatPayload>();

  readonly chatDraft = signal<string>('');
  readonly reviewNotes = signal<Record<string, string>>({});

  readonly visibleMessages = computed(() => {
    const channel = this.isPm() ? 'OwnerContractor' : 'InternalTeam';
    return this.chatMessages().filter((m) => m.channel === channel);
  });

  setReviewNote(reportId: string, value: string): void {
    this.reviewNotes.update((prev) => ({ ...prev, [reportId]: value }));
  }

  onReview(reportId: string, decision: 'Publish' | 'Return'): void {
    this.reviewDailyReport.emit({
      reportId,
      payload: {
        decision,
        pmReviewNote: this.reviewNotes()[reportId] ?? '',
      },
    });
  }

  submitChat(): void {
    const text = this.chatDraft().trim();
    if (!text) return;
    this.postChat.emit({
      channel: this.isPm() ? 'OwnerContractor' : 'InternalTeam',
      text,
    });
    this.chatDraft.set('');
  }
}
