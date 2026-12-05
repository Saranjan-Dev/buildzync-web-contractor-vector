import { Injectable, inject } from '@angular/core';
import { Observable, catchError, forkJoin, map, of, switchMap, throwError } from 'rxjs';
import { ApiService } from '../../core/http/api.service';
import type {
  BackendAgreementDetail,
  BackendAgreementSummary,
  BackendChatMessage,
  BackendCommandReceipt,
  BackendContractorTenderPackage,
  BackendContractorTenderSummary,
  BackendListEnvelope,
  BackendQuotationDetail,
} from '../../core/http/backend-dtos';
import {
  lkrToMinorUnits,
  mapAgreementDetail,
  mapAgreementSummary,
  mapChatSenderRole,
  mapQuotationDetail,
  mapTenderPackageToInvitation,
  mapTenderSummaryToInvitation,
  nullableLkrToMinorUnits,
} from '../../core/http/backend-mappers';
import { AuthSessionService } from '../../core/services/auth-session.service';
import { TenderQuotationService } from '../../core/services/tender-quotation.service';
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
} from '../models';

@Injectable()
export class HttpTenderQuotationService extends TenderQuotationService {
  private readonly api = inject(ApiService);
  private readonly session = inject(AuthSessionService);

  private readonly tenderByInvitation = new Map<string, string>();
  private readonly draftQuotationByTender = new Map<string, string>();
  private readonly projectByQuotation = new Map<string, string>();

  override getTenderBundles(): Observable<readonly TenderWorkspaceBundle[]> {
    if (!this.session.isVerified()) {
      return of([] as readonly TenderWorkspaceBundle[]);
    }

    const org = this.session.currentOrg();
    const orgId = org?.id ?? '';
    const orgName = org?.tradingName ?? org?.legalName ?? 'Contracting Firm';

    return this.api
      .get<BackendListEnvelope<BackendContractorTenderSummary>>('/contractor/tenders', {
        params: { page: 1, pageSize: 100 },
      })
      .pipe(
        switchMap((envelope) => {
          const items = envelope?.items ?? [];
          if (items.length === 0) {
            return of([] as readonly TenderWorkspaceBundle[]);
          }

          return forkJoin(
            items.map((summary) => this.loadBundleForTender(summary, orgId, orgName)),
          );
        }),
        catchError((err: unknown) => {
          const status = (err as { status?: number } | null)?.status;
          if (status === 403 || status === 404) {
            return of([] as readonly TenderWorkspaceBundle[]);
          }
          return throwError(() => err);
        }),
      );
  }

  override acceptInvitation(invitationId: string): Observable<TenderInvitation> {
    const tenderId = this.resolveTenderId(invitationId);
    return this.api
      .post<BackendCommandReceipt>(`/contractor/tenders/${tenderId}/accept`, {})
      .pipe(switchMap(() => this.fetchMappedInvitation(tenderId)));
  }

  override declineInvitation(
    invitationId: string,
    payload: TenderDeclinePayload,
  ): Observable<TenderInvitation> {
    const tenderId = this.resolveTenderId(invitationId);
    return this.api
      .post<BackendCommandReceipt>(`/contractor/tenders/${tenderId}/decline`, {
        reasonCode: payload.reasonCode,
        explanation: payload.explanation.trim(),
      })
      .pipe(switchMap(() => this.fetchMappedInvitation(tenderId)));
  }

  override acknowledgeAddendum(
    invitationId: string,
    scopeVersion: number,
  ): Observable<TenderInvitation> {
    const tenderId = this.resolveTenderId(invitationId);
    return this.api
      .post<BackendCommandReceipt>(`/contractor/tenders/${tenderId}/acknowledge-addendum`, {
        version: Math.max(1, scopeVersion),
      })
      .pipe(switchMap(() => this.fetchMappedInvitation(tenderId)));
  }

  override saveOrSubmitQuotation(payload: QuotationUpsertPayload): Observable<Quotation> {
    const tenderId = this.resolveTenderId(payload.invitationId);
    const existingDraftId = this.draftQuotationByTender.get(tenderId);
    const boqLines = payload.lineItems.map((line, index) => ({
      itemCode: `BOQ-${String(index + 1).padStart(2, '0')}`,
      description: line.title.trim(),
      unit: 'Lot',
      quantity: 1,
      rateMinorUnits: nullableLkrToMinorUnits(line.amountLkr),
      isOptional: false,
      sortOrder: index + 1,
    }));

    const proposedDurationMonths = Math.max(1, Math.round(payload.durationDays / 30));

    const save$ = existingDraftId
      ? this.api.patch<BackendQuotationDetail>(`/contractor/quotations/${existingDraftId}`, {
          boqLines,
          proposedDurationMonths,
          validityDays: payload.validityDays,
          inclusions: payload.inclusions,
          exclusions: payload.exclusions,
        })
      : this.api.post<BackendQuotationDetail>(`/contractor/tenders/${tenderId}/quotes`, {
          boqLines,
          proposedDurationMonths,
          validityDays: payload.validityDays,
          inclusions: payload.inclusions,
          exclusions: payload.exclusions,
        });

    return save$.pipe(
      switchMap((saved) => {
        this.projectByQuotation.set(saved.id, saved.projectId);
        if (saved.status === 'Draft') {
          this.draftQuotationByTender.set(tenderId, saved.id);
        }

        if (!payload.submitImmediately) {
          return of(mapQuotationDetail(saved));
        }

        return this.api
          .post<BackendQuotationDetail>(`/contractor/quotations/${saved.id}/submit`, {
            expectedVersion: saved.versionNo,
          })
          .pipe(
            map((submitted) => {
              this.draftQuotationByTender.delete(tenderId);
              this.projectByQuotation.set(submitted.id, submitted.projectId);
              return mapQuotationDetail(submitted);
            }),
          );
      }),
    );
  }

  override reviseQuotation(
    previousQuotationId: string,
    payload: QuotationUpsertPayload,
  ): Observable<Quotation> {
    const tenderId = this.resolveTenderId(payload.invitationId);
    const boqLines = payload.lineItems.map((line, index) => ({
      itemCode: `BOQ-${String(index + 1).padStart(2, '0')}`,
      description: line.title.trim(),
      unit: 'Lot',
      quantity: 1,
      rateMinorUnits: nullableLkrToMinorUnits(line.amountLkr),
      isOptional: false,
      sortOrder: index + 1,
    }));

    return this.api
      .post<BackendQuotationDetail>(
        `/contractor/quotations/${previousQuotationId}/revisions`,
        {
          reason: 'Revised quotation submitted by Contractor PM',
          boqLines,
          proposedDurationMonths: Math.max(1, Math.round(payload.durationDays / 30)),
          validityDays: payload.validityDays,
          inclusions: payload.inclusions,
          exclusions: payload.exclusions,
        },
      )
      .pipe(
        switchMap((revised) => {
          this.projectByQuotation.set(revised.id, revised.projectId);
          if (!payload.submitImmediately) {
            this.draftQuotationByTender.set(tenderId, revised.id);
            return of(mapQuotationDetail(revised));
          }
          return this.api
            .post<BackendQuotationDetail>(`/contractor/quotations/${revised.id}/submit`, {
              expectedVersion: revised.versionNo,
            })
            .pipe(
              map((submitted) => {
                this.draftQuotationByTender.delete(tenderId);
                return mapQuotationDetail(submitted);
              }),
            );
        }),
      );
  }

  override postClarification(
    payload: ClarificationPostPayload,
  ): Observable<QuotationClarification> {
    const projectId = this.projectByQuotation.get(payload.quotationId);
    const resolveProject$ = projectId
      ? of(projectId)
      : this.api
          .get<BackendQuotationDetail>(`/contractor/quotations/${payload.quotationId}`)
          .pipe(map((q) => q.projectId));

    return resolveProject$.pipe(
      switchMap((pid) =>
        this.api.post<BackendChatMessage>(`/projects/${pid}/messages`, {
          text: payload.message.trim(),
          attachmentUrl: payload.attachmentName ?? null,
        }),
      ),
      map((msg) => ({
        id: msg.id,
        senderRole: mapChatSenderRole(msg.senderRole) === 'Owner' ? 'Owner' : 'ContractorPM',
        senderName: msg.senderName,
        message: msg.text,
        attachmentName: msg.attachmentUrl ?? undefined,
        scopeVersion: 1,
        timestamp: msg.sentAt,
      })),
    );
  }

  override confirmAgreement(agreementId: string): Observable<Agreement> {
    const signatoryName =
      this.session.currentUser()?.fullName ?? 'Authorized Contractor PM';

    return this.api
      .post(`/contractor/agreements/${agreementId}/sign`, {
        signatoryName,
        acceptedTerms: true,
      })
      .pipe(
        switchMap(() =>
          this.api
            .get<BackendAgreementDetail>(`/agreements/${agreementId}`)
            .pipe(map(mapAgreementDetail)),
        ),
      );
  }

  override returnAgreementForAmendment(
    payload: AgreementReturnPayload,
  ): Observable<Agreement> {
    return this.api
      .post<BackendAgreementDetail>(
        `/agreements/${payload.agreementId}/return-for-amendment`,
        {
          reason: payload.reason.trim(),
        },
      )
      .pipe(map(mapAgreementDetail));
  }

  private loadBundleForTender(
    summary: BackendContractorTenderSummary,
    orgId: string,
    orgName: string,
  ): Observable<TenderWorkspaceBundle> {
    this.tenderByInvitation.set(summary.invitationId, summary.tenderRoundId);
    this.tenderByInvitation.set(summary.tenderRoundId, summary.tenderRoundId);

    const quotationId =
      summary.submittedQuotationId ??
      this.draftQuotationByTender.get(summary.tenderRoundId) ??
      null;

    return forkJoin({
      pkg: this.api
        .get<BackendContractorTenderPackage>(
          `/contractor/tenders/${summary.tenderRoundId}`,
        )
        .pipe(catchError(() => of(null))),
      quotation: quotationId
        ? this.api
            .get<BackendQuotationDetail>(`/contractor/quotations/${quotationId}`)
            .pipe(catchError(() => of(null)))
        : of(null),
      agreements: this.api
        .get<readonly BackendAgreementSummary[]>(
          `/projects/${summary.projectId}/agreements`,
        )
        .pipe(catchError(() => of([] as readonly BackendAgreementSummary[]))),
    }).pipe(
      map(({ pkg, quotation, agreements }) => {
        const invitation = pkg
          ? mapTenderPackageToInvitation(pkg, orgId, orgName)
          : mapTenderSummaryToInvitation(summary, orgId, orgName);

        const mappedQuotes: Quotation[] = [];
        if (quotation) {
          this.projectByQuotation.set(quotation.id, quotation.projectId);
          if (quotation.status === 'Draft') {
            this.draftQuotationByTender.set(summary.tenderRoundId, quotation.id);
          }
          mappedQuotes.push(mapQuotationDetail(quotation));
        }

        const relevantAgreement =
          agreements.find((a) => a.orgId === orgId) ?? agreements[0] ?? null;

        return {
          invitation,
          quotations: mappedQuotes,
          agreement: relevantAgreement ? mapAgreementSummary(relevantAgreement) : null,
        };
      }),
    );
  }

  private fetchMappedInvitation(tenderId: string): Observable<TenderInvitation> {
    const org = this.session.currentOrg();
    const orgId = org?.id ?? '';
    const orgName = org?.tradingName ?? org?.legalName ?? 'Contracting Firm';
    return this.api
      .get<BackendContractorTenderPackage>(`/contractor/tenders/${tenderId}`)
      .pipe(map((pkg) => mapTenderPackageToInvitation(pkg, orgId, orgName)));
  }

  private resolveTenderId(invitationOrTenderId: string): string {
    return this.tenderByInvitation.get(invitationOrTenderId) ?? invitationOrTenderId;
  }
}
