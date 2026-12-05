import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SiteSupervisorService } from '../../../../core/services/site-supervisor.service';
import { ToastService } from '../../../../core/services/toast.service';
import type { ChatMessage, SupervisorSiteSummary } from '../../../../data/models';
import { BzIconComponent, EmptyStateComponent } from '../../../../shared/components';

@Component({
  selector: 'app-supervisor-team-chat',
  standalone: true,
  imports: [DatePipe, FormsModule, BzIconComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="bz-page-header">
      <div>
        <h1 class="bz-page-title">Internal Team Chat (PM ↔ Field Staff)</h1>
        <p class="bz-page-subtitle">
          Private internal site coordination channel. Messages here are strictly invisible to the Project Owner.
        </p>
      </div>
    </div>

    <div class="bz-card">
      <div class="tc-toolbar">
        <div>
          <label class="bz-label" for="tc-site">Active Project Channel</label>
          <select
            id="tc-site"
            class="bz-select"
            [ngModel]="activeSiteId()"
            (ngModelChange)="onSiteChange($event)"
          >
            @for (site of sites(); track site.projectId) {
              <option [value]="site.projectId">{{ site.title }}</option>
            }
          </select>
        </div>

        <button type="button" class="bz-btn bz-btn-secondary bz-btn-sm" (click)="formalizeDraft()">
          <app-bz-icon name="sparkles" [size]="14" />
          <span>Formalize EN Draft</span>
        </button>
      </div>

      <div class="tc-feed">
        @for (msg of messages(); track msg.id) {
          <article class="tc-bubble" [class.is-supervisor]="msg.senderRole !== 'ContractorPM'">
            <header class="tc-meta">
              <strong>{{ msg.senderName }} ({{ msg.senderRole }})</strong>
              <span>{{ msg.timestamp | date: 'MMM d, HH:mm' }}</span>
            </header>
            <p>{{ msg.text }}</p>
          </article>
        } @empty {
          <app-empty-state
            icon="message-square"
            title="No Internal Messages"
            description="Coordinate site readiness, deliveries, and inspection schedules with your PM."
          />
        }
      </div>

      <form class="tc-form" (ngSubmit)="sendMessage()">
        <input
          type="text"
          class="bz-input"
          name="draft"
          [ngModel]="draft()"
          (ngModelChange)="draft.set($event)"
          placeholder="Write an internal site message to your Contractor PM..."
        />
        <button type="submit" class="bz-btn bz-btn-primary" [disabled]="sending() || !draft().trim()">
          Send
        </button>
      </form>
    </div>
  `,
  styles: [
    `
      .tc-toolbar {
        display: flex;
        justify-content: space-between;
        align-items: flex-end;
        gap: 12px;
        flex-wrap: wrap;
        margin-bottom: 14px;
      }
      .tc-feed {
        display: flex;
        flex-direction: column;
        gap: 10px;
        max-height: 360px;
        overflow-y: auto;
        margin-bottom: 14px;
      }
      .tc-bubble {
        padding: 10px 12px;
        border-radius: var(--bz-radius-sm);
        border: 1px solid var(--bz-border);
        background: var(--bz-slate-50);
        &.is-supervisor {
          background: var(--bz-orange-soft);
          border-color: rgba(255, 122, 0, 0.25);
        }
        p {
          margin: 4px 0 0;
        }
      }
      .tc-meta {
        display: flex;
        justify-content: space-between;
        font-size: 0.72rem;
        color: var(--bz-text-secondary);
      }
      .tc-form {
        display: flex;
        gap: 8px;
      }
    `,
  ],
})
export class SupervisorTeamChatComponent implements OnInit {
  private readonly supervisorService = inject(SiteSupervisorService);
  private readonly toast = inject(ToastService);

  readonly scopedProjectId = input<string>('');

  readonly sites = signal<readonly SupervisorSiteSummary[]>([]);
  readonly activeSiteId = signal<string>('');
  readonly messages = signal<readonly ChatMessage[]>([]);
  readonly draft = signal<string>('');
  readonly sending = signal<boolean>(false);

  ngOnInit(): void {
    this.supervisorService.getAssignedSites().subscribe((list) => {
      this.sites.set(list);
      const initial = this.scopedProjectId() || list[0]?.projectId || '';
      this.activeSiteId.set(initial);
      if (initial) {
        this.loadMessages(initial);
      }
    });
  }

  onSiteChange(siteId: string): void {
    this.activeSiteId.set(siteId);
    this.loadMessages(siteId);
  }

  formalizeDraft(): void {
    const raw = this.draft().trim();
    if (!raw) {
      this.draft.set(
        'Please confirm morning material gate delivery window and inspection availability for today.',
      );
      return;
    }
    this.draft.set(`Site Update: ${raw.charAt(0).toUpperCase()}${raw.slice(1)}`);
    this.toast.info('Draft formatted for clear PM review.');
  }

  sendMessage(): void {
    const siteId = this.activeSiteId();
    const text = this.draft().trim();
    if (!siteId || !text) return;

    this.sending.set(true);
    this.supervisorService.postTeamChat({ projectId: siteId, text }).subscribe({
      next: () => {
        this.sending.set(false);
        this.draft.set('');
        this.loadMessages(siteId);
      },
      error: (err) => {
        this.sending.set(false);
        this.toast.error(err?.message || 'Unable to send message.');
      },
    });
  }

  private loadMessages(projectId: string): void {
    this.supervisorService.getTeamChat(projectId).subscribe((list) => this.messages.set(list));
  }
}
