import { Injectable, inject } from '@angular/core';
import { Observable, delay, of, throwError } from 'rxjs';
import type {
  Agreement,
  AgreementReturnPayload,
  ClarificationPostPayload,
  Quotation,
  QuotationClarification,
  QuotationUpsertPayload,
  TenderDeclinePayload,
  TenderInvitation,
  TenderWorkspaceBundle,
} from '../../data/models';
import { ApiError } from '../http/api-error';
import { AuthSessionService } from './auth-session.service';
import { TenderQuotationService } from './tender-quotation.service';

const STUB_DELAY_MS = 240;

/**
 * Temporary swappable stub implementation of `TenderQuotationService`.
 * Enforces BuildZync status transition rules:
 * - Accepting an invitation does NOT award a contract.
 * - Quote submission is blocked until latest scope addendum is acknowledged.
 * - Unpriced BOQ lines remain strictly `null` (never coerced to 0).
 * - Agreement requires dual confirmation (`OwnerConfirmed` + `ContractorConfirmed` -> `DualConfirmed`).
 */
@Injectable()
export class TenderQuotationStubService extends TenderQuotationService {
  private readonly session = inject(AuthSessionService);

  private bundles: TenderWorkspaceBundle[] = [
    {
      invitation: {
        id: 'tinv_2026_101',
        projectId: 'prj_tnd_101',
        projectTitle: 'Horton Place Luxury Penthouse Renovation',
        projectDistrict: 'Colombo',
        projectCategory: 'Renovations',
        contractorOrgId: 'org_apex_01',
        contractorName: 'BuildZync Contracting Firm',
        isDirectRequest: false,
        scopeVersion: 2,
        acknowledgedScopeVersion: 1,
        submissionWindowDays: 10,
        acceptanceValidityDays: 30,
        sentAt: '2026-11-29T08:30:00Z',
        expiresAt: '2026-12-09T17:00:00Z',
        awardClosesAt: '2026-12-20T17:00:00Z',
        status: 'PendingResponse',
        ownerBudgetDisclosedLkr: 36000000,
        addendumNotes: [
          {
            version: 2,
            note: 'Updated acoustic double-glazing specification for living room balcony doors and added concealed VRV ducting allowance.',
            issuedAt: '2026-12-02T11:20:00Z',
          },
        ],
      },
      quotations: [],
      agreement: null,
    },
    {
      invitation: {
        id: 'tinv_2026_102',
        projectId: 'prj_tnd_102',
        projectTitle: 'Mount Lavinia Beachfront Villa Build',
        projectDistrict: 'Colombo',
        projectCategory: 'Residential',
        contractorOrgId: 'org_apex_01',
        contractorName: 'BuildZync Contracting Firm',
        isDirectRequest: true,
        scopeVersion: 2,
        acknowledgedScopeVersion: 2,
        submissionWindowDays: 14,
        acceptanceValidityDays: 45,
        sentAt: '2026-11-21T09:00:00Z',
        expiresAt: '2026-12-12T17:00:00Z',
        awardClosesAt: '2026-12-28T17:00:00Z',
        status: 'Accepted',
        ownerBudgetDisclosedLkr: 62000000,
        addendumNotes: [
          {
            version: 2,
            note: 'Marine-grade 316 stainless steel railings required for all coastal balconies.',
            issuedAt: '2026-11-25T15:10:00Z',
          },
        ],
      },
      quotations: [
        {
          id: 'qt_2026_201',
          projectId: 'prj_tnd_102',
          invitationId: 'tinv_2026_102',
          contractorOrgId: 'org_apex_01',
          contractorName: 'BuildZync Contracting Firm',
          version: 1,
          scopeVersion: 2,
          totalAmountLkr: 58450000,
          durationDays: 320,
          validityDays: 45,
          status: 'Submitted',
          lineItems: [
            {
              id: 'li_1',
              title: 'Preliminaries & Coastal Site Mobilisation',
              description: 'Hoarding, soil dewatering, site office, insurance, and statutory approvals.',
              amountLkr: 4250000,
            },
            {
              id: 'li_2',
              title: 'Substructure & Piling Foundation',
              description: 'Reinforced concrete pile caps, tie beams, and waterproofing membrane.',
              amountLkr: 14800000,
            },
            {
              id: 'li_3',
              title: 'Superstructure, Roof & Marine 316 Railings',
              description: 'RCC frame, block masonry, treated timber roof deck, and 316 SS balustrades.',
              amountLkr: 24900000,
            },
            {
              id: 'li_4',
              title: 'MEP Installations & Architectural Finishes',
              description: 'Three-phase electrical, plumbing, sanitaryware, and coastal-grade exterior coatings.',
              amountLkr: 14500000,
            },
            {
              id: 'li_5',
              title: 'Smart Home Automation & AV Fit-Out',
              description: 'Excluded from base BOQ pending Owner specialist vendor nomination.',
              amountLkr: null,
            },
          ],
          inclusions: [
            'CIDA Grade C4 full-time site supervision',
            'Material testing certificates for concrete cube strength',
            '12-month defects liability period',
          ],
          exclusions: [
            'Smart home automation hardware (left unpriced)',
            'Utility connection deposits (CEB / NWSDB)',
          ],
          clarifications: [
            {
              id: 'clr_1',
              senderRole: 'Owner',
              senderName: 'Rohan Wijesekera',
              message:
                'Does the Substructure line include anti-termite treatment prior to ground slab concreting?',
              scopeVersion: 2,
              timestamp: '2026-12-01T14:20:00Z',
            },
            {
              id: 'clr_2',
              senderRole: 'ContractorPM',
              senderName: 'Project Manager',
              message:
                'Yes, full pre-construction soil anti-termite treatment with a 10-year warranty certificate is included under Substructure.',
              scopeVersion: 2,
              timestamp: '2026-12-01T16:05:00Z',
            },
          ],
          submittedAt: '2026-11-30T11:45:00Z',
          updatedAt: '2026-11-30T11:45:00Z',
        },
      ],
      agreement: null,
    },
    {
      invitation: {
        id: 'tinv_2026_103',
        projectId: 'prj_tnd_103',
        projectTitle: 'Kotte Medical Diagnostics Wing',
        projectDistrict: 'Colombo',
        projectCategory: 'Commercial',
        contractorOrgId: 'org_apex_01',
        contractorName: 'BuildZync Contracting Firm',
        isDirectRequest: false,
        scopeVersion: 1,
        acknowledgedScopeVersion: 1,
        submissionWindowDays: 12,
        acceptanceValidityDays: 30,
        sentAt: '2026-11-05T08:00:00Z',
        expiresAt: '2026-11-17T17:00:00Z',
        awardClosesAt: '2026-11-30T17:00:00Z',
        status: 'Accepted',
        ownerBudgetDisclosedLkr: 49500000,
        addendumNotes: [],
      },
      quotations: [
        {
          id: 'qt_2026_301',
          projectId: 'prj_tnd_103',
          invitationId: 'tinv_2026_103',
          contractorOrgId: 'org_apex_01',
          contractorName: 'BuildZync Contracting Firm',
          version: 2,
          scopeVersion: 1,
          totalAmountLkr: 47900000,
          durationDays: 240,
          validityDays: 30,
          status: 'Selected',
          lineItems: [
            {
              id: 'li_301',
              title: 'Civil Structure & Radiation-Shielded Imaging Suite',
              description: 'Barium-plastered walls, reinforced floor slab for CT scanner load.',
              amountLkr: 26400000,
            },
            {
              id: 'li_302',
              title: 'HVAC Clean-Zone & Medical Gas Piping',
              description: 'HEPA filtration zones, positive pressure ducting, and copper medical gas lines.',
              amountLkr: 13200000,
            },
            {
              id: 'li_303',
              title: 'Interior Partitioning, Vinyl Flooring & Lighting',
              description: 'Anti-bacterial seamless vinyl flooring, modular reception, and LED panels.',
              amountLkr: 8300000,
            },
          ],
          inclusions: [
            'As-built MEP drawings on handover',
            'Night-shift quiet construction window compliance',
          ],
          exclusions: ['Diagnostic imaging equipment supply'],
          clarifications: [],
          submittedAt: '2026-11-15T10:00:00Z',
          updatedAt: '2026-11-18T14:00:00Z',
        },
      ],
      agreement: {
        id: 'agr_2026_301',
        projectId: 'prj_tnd_103',
        quotationId: 'qt_2026_301',
        version: 1,
        originalAgreedContractLkr: 47900000,
        durationDays: 240,
        status: 'PendingContractorConfirmation',
        contractorConfirmedAt: null,
        ownerConfirmedAt: '2026-12-03T16:15:00Z',
        returnReason: null,
        documentUrl: 'BuildZync_Agreement_Kotte_Diagnostics_v1.pdf',
      },
    },
  ];

  override getTenderBundles(): Observable<readonly TenderWorkspaceBundle[]> {
    return of([...this.bundles]).pipe(delay(STUB_DELAY_MS));
  }

  override acceptInvitation(invitationId: string): Observable<TenderInvitation> {
    const bundle = this.findBundle(invitationId);
    if (!bundle) {
      return this.notFound('Tender invitation not found.');
    }

    const updated: TenderInvitation = {
      ...bundle.invitation,
      status: 'Accepted',
    };
    this.replaceBundle(invitationId, { ...bundle, invitation: updated });
    return of(updated).pipe(delay(STUB_DELAY_MS));
  }

  override declineInvitation(
    invitationId: string,
    payload: TenderDeclinePayload,
  ): Observable<TenderInvitation> {
    const bundle = this.findBundle(invitationId);
    if (!bundle) {
      return this.notFound('Tender invitation not found.');
    }
    if (payload.explanation.trim().length < 5) {
      return throwError(
        () =>
          new ApiError('Please provide a brief decline explanation (minimum 5 characters).', 400, {
            title: 'Validation Error',
            status: 400,
            detail: 'Decline explanation must be at least 5 characters.',
          }),
      );
    }

    const updated: TenderInvitation = {
      ...bundle.invitation,
      status: 'Declined',
      declineReason: `${payload.reasonCode}: ${payload.explanation.trim()}`,
    };
    this.replaceBundle(invitationId, { ...bundle, invitation: updated });
    return of(updated).pipe(delay(STUB_DELAY_MS));
  }

  override acknowledgeAddendum(
    invitationId: string,
    scopeVersion: number,
  ): Observable<TenderInvitation> {
    const bundle = this.findBundle(invitationId);
    if (!bundle) {
      return this.notFound('Tender invitation not found.');
    }

    const updated: TenderInvitation = {
      ...bundle.invitation,
      acknowledgedScopeVersion: Math.max(bundle.invitation.acknowledgedScopeVersion, scopeVersion),
    };
    this.replaceBundle(invitationId, { ...bundle, invitation: updated });
    return of(updated).pipe(delay(STUB_DELAY_MS));
  }

  override saveOrSubmitQuotation(payload: QuotationUpsertPayload): Observable<Quotation> {
    const bundle = this.findBundle(payload.invitationId);
    if (!bundle) {
      return this.notFound('Tender invitation not found.');
    }

    if (
      payload.submitImmediately &&
      bundle.invitation.acknowledgedScopeVersion < bundle.invitation.scopeVersion
    ) {
      return throwError(
        () =>
          new ApiError(
            'Acknowledge the latest scope addendum before submitting your quotation.',
            409,
            {
              title: 'Scope Addendum Required',
              status: 409,
              detail: 'Cannot submit quotation until the latest scope addendum is acknowledged.',
            },
          ),
      );
    }

    const nowIso = new Date().toISOString();
    const totalAmountLkr = this.computeTotal(payload.lineItems);
    const existingDraft = bundle.quotations.find((q) => q.status === 'Draft');
    const org = this.session.currentOrg();

    const saved: Quotation = {
      id: existingDraft?.id ?? `qt_${Date.now()}`,
      projectId: payload.projectId,
      invitationId: payload.invitationId,
      contractorOrgId: org?.id ?? bundle.invitation.contractorOrgId,
      contractorName: org?.tradingName ?? bundle.invitation.contractorName,
      version: existingDraft?.version ?? bundle.quotations.length + 1,
      scopeVersion: bundle.invitation.scopeVersion,
      totalAmountLkr,
      durationDays: payload.durationDays,
      validityDays: payload.validityDays,
      status: payload.submitImmediately ? 'Submitted' : 'Draft',
      lineItems: payload.lineItems.map((li) => ({
        ...li,
        amountLkr: li.amountLkr === null ? null : Math.max(0, Math.round(li.amountLkr)),
      })),
      inclusions: [...payload.inclusions],
      exclusions: [...payload.exclusions],
      clarifications: existingDraft?.clarifications ?? [],
      submittedAt: payload.submitImmediately ? nowIso : null,
      updatedAt: nowIso,
    };

    const nextQuotes = existingDraft
      ? bundle.quotations.map((q) => (q.id === existingDraft.id ? saved : q))
      : [saved, ...bundle.quotations];

    this.replaceBundle(payload.invitationId, { ...bundle, quotations: nextQuotes });
    return of(saved).pipe(delay(STUB_DELAY_MS));
  }

  override reviseQuotation(
    previousQuotationId: string,
    payload: QuotationUpsertPayload,
  ): Observable<Quotation> {
    const bundle = this.findBundle(payload.invitationId);
    if (!bundle) {
      return this.notFound('Tender invitation not found.');
    }

    if (
      payload.submitImmediately &&
      bundle.invitation.acknowledgedScopeVersion < bundle.invitation.scopeVersion
    ) {
      return throwError(
        () =>
          new ApiError(
            'Acknowledge the latest scope addendum before submitting a revised quotation.',
            409,
            {
              title: 'Scope Addendum Required',
              status: 409,
              detail: 'Acknowledge latest addendum first.',
            },
          ),
      );
    }

    const prev = bundle.quotations.find((q) => q.id === previousQuotationId);
    const nowIso = new Date().toISOString();
    const totalAmountLkr = this.computeTotal(payload.lineItems);
    const org = this.session.currentOrg();

    const revised: Quotation = {
      id: `qt_${Date.now()}`,
      projectId: payload.projectId,
      invitationId: payload.invitationId,
      contractorOrgId: org?.id ?? bundle.invitation.contractorOrgId,
      contractorName: org?.tradingName ?? bundle.invitation.contractorName,
      version: (prev?.version ?? bundle.quotations.length) + 1,
      scopeVersion: bundle.invitation.scopeVersion,
      totalAmountLkr,
      durationDays: payload.durationDays,
      validityDays: payload.validityDays,
      status: payload.submitImmediately ? 'Revised' : 'Draft',
      lineItems: payload.lineItems.map((li) => ({
        ...li,
        amountLkr: li.amountLkr === null ? null : Math.max(0, Math.round(li.amountLkr)),
      })),
      inclusions: [...payload.inclusions],
      exclusions: [...payload.exclusions],
      clarifications: prev?.clarifications ?? [],
      submittedAt: payload.submitImmediately ? nowIso : null,
      updatedAt: nowIso,
    };

    const nextQuotes = [
      revised,
      ...bundle.quotations.map((q) =>
        q.id === previousQuotationId ? { ...q, status: 'Superseded' as const } : q,
      ),
    ];

    this.replaceBundle(payload.invitationId, { ...bundle, quotations: nextQuotes });
    return of(revised).pipe(delay(STUB_DELAY_MS));
  }

  override postClarification(
    payload: ClarificationPostPayload,
  ): Observable<QuotationClarification> {
    const bundle = this.bundles.find((b) =>
      b.quotations.some((q) => q.id === payload.quotationId),
    );
    if (!bundle) {
      return this.notFound('Quotation not found.');
    }

    const user = this.session.currentUser();
    const message: QuotationClarification = {
      id: `clr_${Date.now()}`,
      senderRole: 'ContractorPM',
      senderName: user?.fullName ?? 'Project Manager',
      message: payload.message.trim(),
      attachmentName: payload.attachmentName,
      scopeVersion: bundle.invitation.scopeVersion,
      timestamp: new Date().toISOString(),
    };

    const nextQuotes = bundle.quotations.map((q) =>
      q.id === payload.quotationId
        ? { ...q, clarifications: [...q.clarifications, message] }
        : q,
    );
    this.replaceBundle(bundle.invitation.id, { ...bundle, quotations: nextQuotes });

    return of(message).pipe(delay(160));
  }

  override confirmAgreement(agreementId: string): Observable<Agreement> {
    const bundle = this.bundles.find((b) => b.agreement?.id === agreementId);
    if (!bundle || !bundle.agreement) {
      return this.notFound('Agreement not found.');
    }

    const nowIso = new Date().toISOString();
    const isOwnerConfirmed = bundle.agreement.ownerConfirmedAt !== null;
    const updated: Agreement = {
      ...bundle.agreement,
      contractorConfirmedAt: nowIso,
      status: isOwnerConfirmed ? 'DualConfirmed' : 'ContractorConfirmed',
      returnReason: null,
    };

    this.replaceBundle(bundle.invitation.id, { ...bundle, agreement: updated });
    return of(updated).pipe(delay(STUB_DELAY_MS));
  }

  override returnAgreementForAmendment(payload: AgreementReturnPayload): Observable<Agreement> {
    const bundle = this.bundles.find((b) => b.agreement?.id === payload.agreementId);
    if (!bundle || !bundle.agreement) {
      return this.notFound('Agreement not found.');
    }
    if (payload.reason.trim().length < 5) {
      return throwError(
        () =>
          new ApiError('Return reason must be at least 5 characters.', 400, {
            title: 'Validation Error',
            status: 400,
            detail: 'Provide a clear amendment note for the Project Owner.',
          }),
      );
    }

    const updated: Agreement = {
      ...bundle.agreement,
      status: 'ReturnedForAmendment',
      returnReason: payload.reason.trim(),
    };
    this.replaceBundle(bundle.invitation.id, { ...bundle, agreement: updated });
    return of(updated).pipe(delay(STUB_DELAY_MS));
  }

  private computeTotal(items: readonly { amountLkr: number | null }[]): number {
    return items.reduce((sum, item) => sum + (item.amountLkr ?? 0), 0);
  }

  private findBundle(invitationId: string): TenderWorkspaceBundle | undefined {
    return this.bundles.find((b) => b.invitation.id === invitationId);
  }

  private replaceBundle(invitationId: string, updated: TenderWorkspaceBundle): void {
    this.bundles = this.bundles.map((b) => (b.invitation.id === invitationId ? updated : b));
  }

  private notFound(detail: string): Observable<never> {
    return throwError(
      () =>
        new ApiError(detail, 404, {
          title: 'Not Found',
          status: 404,
          detail,
        }),
    );
  }
}
