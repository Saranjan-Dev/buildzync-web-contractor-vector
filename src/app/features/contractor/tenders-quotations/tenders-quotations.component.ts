import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthSessionService } from '../../../core/services/auth-session.service';
import { TenderQuotationService } from '../../../core/services/tender-quotation.service';
import { ToastService } from '../../../core/services/toast.service';
import type {
  AiBoqDraftResult,
  Quotation,
  QuotationLineItem,
  TenderDeclinePayload,
  TenderWorkspaceBundle,
} from '../../../data/models';
import {
  BzIconComponent,
  EmptyStateComponent,
  StatusBadgeComponent,
} from '../../../shared/components';
import { AiBoqDraftPanelComponent } from './ai-boq-draft-panel.component';

type TenderFilter = 'ALL' | 'TENDER' | 'DIRECT';

interface EditableLineItem {
  id: string;
  title: string;
  description: string;
  amountText: string;
}

@Component({
  selector: 'app-tenders-quotations',
  standalone: true,
  imports: [
    DecimalPipe,
    FormsModule,
    RouterLink,
    BzIconComponent,
    StatusBadgeComponent,
    EmptyStateComponent,
    AiBoqDraftPanelComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './tenders-quotations.component.html',
  styleUrl: './tenders-quotations.component.scss',
})
export class TendersQuotationsComponent implements OnInit {
  private readonly tenderService = inject(TenderQuotationService);
  private readonly toast = inject(ToastService);
  private readonly route = inject(ActivatedRoute);
  readonly session = inject(AuthSessionService);

  readonly loading = signal<boolean>(true);
  readonly saving = signal<boolean>(false);
  readonly bundles = signal<readonly TenderWorkspaceBundle[]>([]);
  readonly filter = signal<TenderFilter>('ALL');
  readonly searchQuery = signal<string>('');
  readonly selectedInvitationId = signal<string>('');

  // Decline sub-panel
  readonly declinePanelOpen = signal<boolean>(false);
  readonly declineReasonCode = signal<TenderDeclinePayload['reasonCode']>('CapacityFull');
  readonly declineExplanation = signal<string>('');

  // Quotation composer state
  readonly composerOpen = signal<boolean>(false);
  readonly aiBoqPanelOpen = signal<boolean>(false);
  readonly revisingQuotationId = signal<string | null>(null);
  readonly durationDays = signal<number>(180);
  readonly validityDays = signal<number>(30);
  readonly inclusionsText = signal<string>('');
  readonly exclusionsText = signal<string>('');
  readonly editableLines = signal<EditableLineItem[]>([]);

  // Clarifications composer
  readonly clarificationMessage = signal<string>('');

  // Agreement return sub-panel
  readonly returnAgreementOpen = signal<boolean>(false);
  readonly agreementReturnReason = signal<string>('');

  readonly filteredBundles = computed(() => {
    const typeFilter = this.filter();
    const q = this.searchQuery().trim().toLowerCase();
    return (this.bundles() ?? []).filter((b) => {
      if (typeFilter === 'TENDER' && b.invitation.isDirectRequest) return false;
      if (typeFilter === 'DIRECT' && !b.invitation.isDirectRequest) return false;
      if (!q) return true;
      return (
        (b.invitation.projectTitle ?? '').toLowerCase().includes(q) ||
        (b.invitation.projectDistrict ?? '').toLowerCase().includes(q) ||
        (b.invitation.projectCategory ?? '').toLowerCase().includes(q)
      );
    });
  });

  readonly selectedBundle = computed<TenderWorkspaceBundle | null>(() => {
    const id = this.selectedInvitationId();
    const all = this.bundles() ?? [];
    return all.find((b) => b.invitation.id === id) ?? all[0] ?? null;
  });

  readonly latestQuotation = computed<Quotation | null>(() => {
    const bundle = this.selectedBundle();
    if (!bundle || bundle.quotations.length === 0) return null;
    return bundle.quotations[0];
  });

  readonly needsAddendumAck = computed(() => {
    const inv = this.selectedBundle()?.invitation;
    if (!inv) return false;
    return inv.acknowledgedScopeVersion < inv.scopeVersion;
  });

  readonly currentLifecycleStep = computed<1 | 2 | 3 | 4>(() => {
    const bundle = this.selectedBundle();
    if (!bundle) return 1;
    if (bundle.agreement?.status === 'DualConfirmed') return 4;
    if (bundle.agreement !== null) return 3;
    if (bundle.invitation.status === 'Accepted') return 2;
    return 1;
  });

  readonly composerTotalLkr = computed(() =>
    this.editableLines().reduce((sum, line) => {
      const parsed = this.parseAmount(line.amountText);
      return sum + (parsed ?? 0);
    }, 0),
  );

  readonly composerUnpricedCount = computed(
    () => this.editableLines().filter((line) => this.parseAmount(line.amountText) === null).length,
  );

  ngOnInit(): void {
    const queryTenderId = this.route.snapshot.queryParamMap.get('tenderId');
    this.loadTenders(queryTenderId);
  }

  loadTenders(preferredInvitationId?: string | null): void {
    this.loading.set(true);
    this.tenderService.getTenderBundles().subscribe({
      next: (data) => {
        const safeData = data ?? [];
        this.bundles.set(safeData);
        const targetId =
          preferredInvitationId && safeData.some((b) => b.invitation.id === preferredInvitationId)
            ? preferredInvitationId
            : safeData[0]?.invitation.id ?? '';
        this.selectedInvitationId.set(targetId);
        this.loading.set(false);
        this.syncComposerFromSelection();
      },
      error: () => {
        this.bundles.set([]);
        this.selectedInvitationId.set('');
        this.loading.set(false);
        this.toast.error('Load Failed', 'Could not fetch tender invitations.');
      },
    });
  }

  selectTender(invitationId: string): void {
    this.selectedInvitationId.set(invitationId);
    this.declinePanelOpen.set(false);
    this.returnAgreementOpen.set(false);
    this.composerOpen.set(false);
    this.aiBoqPanelOpen.set(false);
    this.revisingQuotationId.set(null);
    this.syncComposerFromSelection();
  }

  acceptInvitation(): void {
    const bundle = this.selectedBundle();
    if (!bundle) return;

    this.saving.set(true);
    this.tenderService.acceptInvitation(bundle.invitation.id).subscribe({
      next: (updated) => {
        this.patchBundle(updated.id, (b) => ({ ...b, invitation: updated }));
        this.saving.set(false);
        this.toast.success(
          'Invitation Accepted',
          'You can now compose your BOQ quotation. Acceptance does not constitute contract award.',
        );
        this.openNewQuotationComposer();
      },
      error: (err: Error) => {
        this.saving.set(false);
        this.toast.error('Action Failed', err.message || 'Unable to accept invitation.');
      },
    });
  }

  submitDecline(): void {
    const bundle = this.selectedBundle();
    if (!bundle) return;

    this.saving.set(true);
    this.tenderService
      .declineInvitation(bundle.invitation.id, {
        reasonCode: this.declineReasonCode(),
        explanation: this.declineExplanation(),
      })
      .subscribe({
        next: (updated) => {
          this.patchBundle(updated.id, (b) => ({ ...b, invitation: updated }));
          this.declinePanelOpen.set(false);
          this.declineExplanation.set('');
          this.saving.set(false);
          this.toast.info('Invitation Declined', 'The Project Owner has been notified.');
        },
        error: (err: Error) => {
          this.saving.set(false);
          this.toast.error('Decline Failed', err.message || 'Check your decline reason.');
        },
      });
  }

  acknowledgeAddendum(): void {
    const bundle = this.selectedBundle();
    if (!bundle) return;

    this.saving.set(true);
    this.tenderService
      .acknowledgeAddendum(bundle.invitation.id, bundle.invitation.scopeVersion)
      .subscribe({
        next: (updated) => {
          this.patchBundle(updated.id, (b) => ({ ...b, invitation: updated }));
          this.saving.set(false);
          this.toast.success(
            'Addendum Acknowledged',
            `Scope v${updated.scopeVersion} acknowledged. Quotation submission unlocked.`,
          );
        },
        error: () => {
          this.saving.set(false);
          this.toast.error('Error', 'Unable to acknowledge addendum.');
        },
      });
  }

  openNewQuotationComposer(): void {
    const existing = this.latestQuotation();
    if (existing && existing.status === 'Draft') {
      this.hydrateComposerFromQuotation(existing, null);
    } else if (!existing) {
      this.revisingQuotationId.set(null);
      this.durationDays.set(180);
      this.validityDays.set(this.selectedBundle()?.invitation.acceptanceValidityDays ?? 30);
      this.inclusionsText.set('Full-time site supervision\n12-month defects liability period');
      this.exclusionsText.set('Utility connection deposits (CEB / NWSDB)');
      this.editableLines.set([
        {
          id: `li_${Date.now()}_1`,
          title: 'Preliminaries & Site Mobilisation',
          description: 'Site setup, hoarding, temporary utilities, and statutory permits.',
          amountText: '2500000',
        },
        {
          id: `li_${Date.now()}_2`,
          title: 'Civil & Structural Works',
          description: 'Foundation, RCC frame, masonry, and waterproofing.',
          amountText: '18500000',
        },
        {
          id: `li_${Date.now()}_3`,
          title: 'MEP & Architectural Finishes',
          description: 'Electrical, plumbing, tiling, joinery, and painting.',
          amountText: '',
        },
      ]);
    }
    this.composerOpen.set(true);
  }

  startRevision(quotation: Quotation): void {
    this.hydrateComposerFromQuotation(quotation, quotation.id);
    this.composerOpen.set(true);
  }

  addLineItem(): void {
    this.editableLines.update((lines) => [
      ...lines,
      {
        id: `li_${Date.now()}_${lines.length + 1}`,
        title: '',
        description: '',
        amountText: '',
      },
    ]);
  }

  removeLineItem(id: string): void {
    this.editableLines.update((lines) => lines.filter((line) => line.id !== id));
  }

  updateLineField(id: string, field: keyof Omit<EditableLineItem, 'id'>, value: string): void {
    this.editableLines.update((lines) =>
      lines.map((line) => (line.id === id ? { ...line, [field]: value } : line)),
    );
  }

  onApplyAiBoqDraft(draft: AiBoqDraftResult): void {
    const lines = draft.lineItems ?? [];
    if (lines.length === 0) {
      this.toast.warning('Empty Draft', 'The AI BOQ draft contained no line items.');
      return;
    }

    this.editableLines.set(
      lines.map((li, idx) => ({
        id: `ai_${Date.now()}_${idx}`,
        title: `${li.itemCode ? li.itemCode + ' — ' : ''}${li.stage || li.description}`.trim(),
        description: `${li.description} (${li.quantity} ${li.unit})`.trim(),
        amountText:
          li.isUnpriced || li.amountLkr === null ? '' : String(Math.round(li.amountLkr)),
      })),
    );
    this.durationDays.set(Math.max(30, (draft.recommendedDurationMonths || 6) * 30));
    if ((draft.inclusions ?? []).length > 0) {
      this.inclusionsText.set(draft.inclusions.join('\n'));
    }
    if ((draft.exclusions ?? []).length > 0) {
      this.exclusionsText.set(draft.exclusions.join('\n'));
    }
    this.aiBoqPanelOpen.set(false);
    this.composerOpen.set(true);
    this.toast.info(
      'AI BOQ Draft Applied',
      'Review and adjust all AI-proposed rates before saving or submitting.',
    );
  }

  saveQuotation(submitImmediately: boolean): void {
    const bundle = this.selectedBundle();
    if (!bundle) return;

    const validLines: QuotationLineItem[] = this.editableLines()
      .filter((l) => l.title.trim().length > 0)
      .map((l) => ({
        id: l.id,
        title: l.title.trim(),
        description: l.description.trim(),
        amountLkr: this.parseAmount(l.amountText),
      }));

    if (validLines.length === 0) {
      this.toast.warning('BOQ Required', 'Add at least one BOQ line item with a title.');
      return;
    }

    const payload = {
      invitationId: bundle.invitation.id,
      projectId: bundle.invitation.projectId,
      durationDays: Math.max(1, Number(this.durationDays()) || 90),
      validityDays: Math.max(7, Number(this.validityDays()) || 30),
      lineItems: validLines,
      inclusions: this.splitLines(this.inclusionsText()),
      exclusions: this.splitLines(this.exclusionsText()),
      submitImmediately,
    };

    const reviseId = this.revisingQuotationId();
    this.saving.set(true);

    const request$ = reviseId
      ? this.tenderService.reviseQuotation(reviseId, payload)
      : this.tenderService.saveOrSubmitQuotation(payload);

    request$.subscribe({
      next: (saved) => {
        this.patchBundle(bundle.invitation.id, (b) => {
          if (reviseId) {
            return {
              ...b,
              quotations: [
                saved,
                ...b.quotations.map((q) =>
                  q.id === reviseId ? { ...q, status: 'Superseded' as const } : q,
                ),
              ],
            };
          }
          const exists = b.quotations.some((q) => q.id === saved.id);
          return {
            ...b,
            quotations: exists
              ? b.quotations.map((q) => (q.id === saved.id ? saved : q))
              : [saved, ...b.quotations],
          };
        });
        this.saving.set(false);
        this.composerOpen.set(false);
        this.revisingQuotationId.set(null);
        this.toast.success(
          submitImmediately ? `Quotation v${saved.version} Submitted` : 'Draft Saved',
          submitImmediately
            ? 'Immutable quotation revision dispatched to Project Owner.'
            : 'Draft BOQ saved locally to your tender workspace.',
        );
      },
      error: (err: Error) => {
        this.saving.set(false);
        this.toast.error('Quotation Error', err.message || 'Unable to save quotation.');
      },
    });
  }

  sendClarification(): void {
    const quote = this.latestQuotation();
    const bundle = this.selectedBundle();
    const text = this.clarificationMessage().trim();
    if (!quote || !bundle || !text) return;

    this.saving.set(true);
    this.tenderService.postClarification({ quotationId: quote.id, message: text }).subscribe({
      next: (msg) => {
        this.patchBundle(bundle.invitation.id, (b) => ({
          ...b,
          quotations: b.quotations.map((q) =>
            q.id === quote.id ? { ...q, clarifications: [...q.clarifications, msg] } : q,
          ),
        }));
        this.clarificationMessage.set('');
        this.saving.set(false);
        this.toast.success('Clarification Sent', 'Message logged against current quotation version.');
      },
      error: () => {
        this.saving.set(false);
        this.toast.error('Send Failed', 'Could not post clarification.');
      },
    });
  }

  confirmAgreement(): void {
    const bundle = this.selectedBundle();
    if (!bundle?.agreement) return;

    this.saving.set(true);
    this.tenderService.confirmAgreement(bundle.agreement.id).subscribe({
      next: (updated) => {
        this.patchBundle(bundle.invitation.id, (b) => ({ ...b, agreement: updated }));
        this.saving.set(false);
        this.toast.success(
          updated.status === 'DualConfirmed'
            ? 'Agreement Dual-Confirmed!'
            : 'Contractor Confirmation Recorded',
          updated.status === 'DualConfirmed'
            ? 'Project is now ACTIVE and ready for execution in your workspace.'
            : 'Awaiting Project Owner digital confirmation.',
        );
      },
      error: () => {
        this.saving.set(false);
        this.toast.error('Confirmation Failed', 'Unable to confirm agreement.');
      },
    });
  }

  submitAgreementReturn(): void {
    const bundle = this.selectedBundle();
    if (!bundle?.agreement) return;

    this.saving.set(true);
    this.tenderService
      .returnAgreementForAmendment({
        agreementId: bundle.agreement.id,
        reason: this.agreementReturnReason(),
      })
      .subscribe({
        next: (updated) => {
          this.patchBundle(bundle.invitation.id, (b) => ({ ...b, agreement: updated }));
          this.returnAgreementOpen.set(false);
          this.agreementReturnReason.set('');
          this.saving.set(false);
          this.toast.warning('Returned for Amendment', 'Owner notified with your amendment notes.');
        },
        error: (err: Error) => {
          this.saving.set(false);
          this.toast.error('Return Failed', err.message || 'Enter at least 5 characters.');
        },
      });
  }

  private syncComposerFromSelection(): void {
    const existing = this.latestQuotation();
    if (existing) {
      this.hydrateComposerFromQuotation(existing, null);
    }
  }

  private hydrateComposerFromQuotation(quotation: Quotation, revisingId: string | null): void {
    this.revisingQuotationId.set(revisingId);
    this.durationDays.set(quotation.durationDays);
    this.validityDays.set(quotation.validityDays);
    this.inclusionsText.set(quotation.inclusions.join('\n'));
    this.exclusionsText.set(quotation.exclusions.join('\n'));
    this.editableLines.set(
      quotation.lineItems.map((li) => ({
        id: li.id,
        title: li.title,
        description: li.description,
        amountText: li.amountLkr === null ? '' : String(li.amountLkr),
      })),
    );
  }

  private parseAmount(raw: string): number | null {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const num = Number(trimmed);
    return Number.isFinite(num) && num >= 0 ? Math.round(num) : null;
  }

  private splitLines(raw: string): string[] {
    return raw
      .split('\n')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
  }

  private patchBundle(
    invitationId: string,
    updater: (bundle: TenderWorkspaceBundle) => TenderWorkspaceBundle,
  ): void {
    this.bundles.update((items) =>
      items.map((item) => (item.invitation.id === invitationId ? updater(item) : item)),
    );
  }
}
