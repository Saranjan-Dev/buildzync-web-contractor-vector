import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CompanyAiVaultService } from '../../../core/services/company-ai-vault.service';
import { ToastService } from '../../../core/services/toast.service';
import type {
  AiVaultCategory,
  AiVaultChatMessage,
  AiVaultDocument,
  AiVaultStatusSummary,
} from '../../../data/models';
import { BzIconComponent, EmptyStateComponent, StatusBadgeComponent } from '../../../shared/components';

const QUICK_PROMPTS: readonly string[] = [
  'What is our benchmark rate and margin for 2-coat wet-area waterproofing?',
  'Summarize scaffolding & elevated slab safety SOP requirements.',
  'Cross-check BOQ overhead assumptions from past winning residential tenders.',
];

@Component({
  selector: 'app-company-ai-vault',
  standalone: true,
  imports: [DatePipe, DecimalPipe, FormsModule, BzIconComponent, StatusBadgeComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './company-ai-vault.component.html',
  styleUrl: './company-ai-vault.component.scss',
})
export class CompanyAiVaultComponent implements OnInit {
  private readonly vaultService = inject(CompanyAiVaultService);
  private readonly toast = inject(ToastService);

  readonly loading = signal<boolean>(true);
  readonly querying = signal<boolean>(false);
  readonly uploading = signal<boolean>(false);

  readonly status = signal<AiVaultStatusSummary | null>(null);
  readonly documents = signal<readonly AiVaultDocument[]>([]);

  readonly docTitle = signal<string>('');
  readonly docCategory = signal<AiVaultCategory>('Past Winning BOQ');
  readonly docFileName = signal<string>('');

  readonly promptDraft = signal<string>('');
  readonly quickPrompts = QUICK_PROMPTS;
  readonly messages = signal<readonly AiVaultChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Company AI Vault is active and org-isolated. Upload past winning BOQs, subcontractor rate cards, or safety SOPs on the left, then ask grounded commercial or technical questions here.',
      timestamp: new Date().toISOString(),
    },
  ]);

  readonly tokenUsagePercent = computed(() => {
    const s = this.status();
    if (!s || s.tokenBudget <= 0) return 0;
    return Math.min(100, Math.round((s.consumedTokens / s.tokenBudget) * 100));
  });

  ngOnInit(): void {
    this.refreshVault();
  }

  onFilePicked(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (file) {
      this.docFileName.set(file.name);
      if (!this.docTitle().trim()) {
        this.docTitle.set(file.name.replace(/\.[^.]+$/, ''));
      }
    }
  }

  uploadDocument(): void {
    const title = this.docTitle().trim();
    const fileName = this.docFileName().trim();
    if (!title || !fileName) return;

    this.uploading.set(true);
    this.vaultService
      .uploadDocument({
        title,
        category: this.docCategory(),
        fileName,
      })
      .subscribe({
        next: () => {
          this.uploading.set(false);
          this.docTitle.set('');
          this.docFileName.set('');
          this.toast.success('Document uploaded and indexed into your private pgvector vault.');
          this.refreshVault();
        },
        error: (err) => {
          this.uploading.set(false);
          this.toast.error(err?.message || 'Unable to upload vault document.');
        },
      });
  }

  reindexDoc(docId: string): void {
    this.vaultService.reindexDocument(docId).subscribe({
      next: () => {
        this.toast.success('Document re-indexed.');
        this.refreshVault();
      },
      error: (err) => this.toast.error(err?.message || 'Unable to re-index document.'),
    });
  }

  deleteDoc(docId: string): void {
    this.vaultService.deleteDocument(docId).subscribe({
      next: (receipt) => {
        this.toast.info(receipt.message ?? 'Document purged from vault.');
        this.refreshVault();
      },
      error: (err) => this.toast.error(err?.message || 'Unable to purge document.'),
    });
  }

  useQuickPrompt(prompt: string): void {
    this.promptDraft.set(prompt);
    this.sendQuery();
  }

  sendQuery(): void {
    const prompt = this.promptDraft().trim();
    if (!prompt || this.querying()) return;

    const userMsg: AiVaultChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: prompt,
      timestamp: new Date().toISOString(),
    };
    this.messages.update((prev) => [...prev, userMsg]);
    this.promptDraft.set('');
    this.querying.set(true);

    this.vaultService.queryVault({ prompt }).subscribe({
      next: (res) => {
        const assistantMsg: AiVaultChatMessage = {
          id: `a_${Date.now()}`,
          role: 'assistant',
          content: res.answer,
          timestamp: new Date().toISOString(),
          citations: res.citations,
          jobId: res.jobId,
          feedback: null,
        };
        this.messages.update((prev) => [...prev, assistantMsg]);
        this.querying.set(false);
        this.vaultService.getVaultStatus().subscribe((s) => this.status.set(s));
      },
      error: (err) => {
        this.querying.set(false);
        this.toast.error(err?.message || 'Unable to query Company AI Vault.');
      },
    });
  }

  submitFeedback(msg: AiVaultChatMessage, decision: 'accepted' | 'rejected'): void {
    if (!msg.jobId) return;
    this.vaultService.recordFeedback(msg.jobId, decision).subscribe({
      next: () => {
        this.messages.update((list) =>
          list.map((m) => (m.id === msg.id ? { ...m, feedback: decision } : m)),
        );
      },
    });
  }

  private refreshVault(): void {
    this.vaultService.getVaultStatus().subscribe({
      next: (s) => this.status.set(s),
      error: () => {
        // Vault status may be unavailable for unverified or empty orgs.
      },
    });
    this.vaultService.getDocuments().subscribe({
      next: (docs) => {
        this.documents.set(docs ?? []);
        this.loading.set(false);
      },
      error: () => {
        this.documents.set([]);
        this.loading.set(false);
      },
    });
  }
}
