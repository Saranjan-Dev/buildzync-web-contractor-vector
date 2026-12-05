import { Observable } from 'rxjs';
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

/**
 * Injectable Tenders, Quotations & Dual Agreements contract aligned to BuildZync API v2.4.
 *
 * Swap `TenderQuotationStubService` for the .NET `TenderQuotationApiService` in `app.config.ts`
 * with a single provider line change.
 */
export abstract class TenderQuotationService {
  /** GET /v1/contractor/tenders */
  abstract getTenderBundles(): Observable<readonly TenderWorkspaceBundle[]>;

  /** POST /v1/contractor/tenders/{tenderId}/accept */
  abstract acceptInvitation(invitationId: string): Observable<TenderInvitation>;

  /** POST /v1/contractor/tenders/{tenderId}/decline */
  abstract declineInvitation(
    invitationId: string,
    payload: TenderDeclinePayload,
  ): Observable<TenderInvitation>;

  /** POST /v1/contractor/tenders/{tenderId}/acknowledge-addendum */
  abstract acknowledgeAddendum(
    invitationId: string,
    scopeVersion: number,
  ): Observable<TenderInvitation>;

  /** POST /v1/contractor/tenders/{tenderId}/quotes (Draft or Submitted) */
  abstract saveOrSubmitQuotation(payload: QuotationUpsertPayload): Observable<Quotation>;

  /** POST /v1/contractor/quotations/{quotationId}/revisions */
  abstract reviseQuotation(
    previousQuotationId: string,
    payload: QuotationUpsertPayload,
  ): Observable<Quotation>;

  /** POST /v1/contractor/quotations/{quotationId}/clarifications */
  abstract postClarification(
    payload: ClarificationPostPayload,
  ): Observable<QuotationClarification>;

  /** POST /v1/contractor/agreements/{agreementId}/confirm */
  abstract confirmAgreement(agreementId: string): Observable<Agreement>;

  /** POST /v1/contractor/agreements/{agreementId}/return */
  abstract returnAgreementForAmendment(payload: AgreementReturnPayload): Observable<Agreement>;
}
