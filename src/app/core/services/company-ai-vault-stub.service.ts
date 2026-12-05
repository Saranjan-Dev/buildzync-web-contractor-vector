import { Injectable, inject } from '@angular/core';
import { Observable, delay, of, throwError } from 'rxjs';
import type {
  AiVaultCitation,
  AiVaultDocument,
  AiVaultQueryRequest,
  AiVaultQueryResponse,
  AiVaultStatusSummary,
  AiVaultUploadPayload,
  CommandReceipt,
} from '../../data/models';
import { ApiError } from '../http/api-error';
import { AuthSessionService } from './auth-session.service';
import { CompanyAiVaultService } from './company-ai-vault.service';

const STUB_DELAY_MS = 220;

/**
 * Temporary swappable stub implementation of `CompanyAiVaultService`.
 * Simulates org-scoped RAG indexing and citation-backed responses for ContractorPM.
 */
@Injectable()
export class CompanyAiVaultStubService extends CompanyAiVaultService {
  private readonly session = inject(AuthSessionService);

  private consumedTokens = 184200;
  private readonly tokenBudget = 1000000;

  private docs: AiVaultDocument[] = [
    {
      id: 'vdoc_01',
      orgId: 'org_apex_01',
      title: '2026 Kandy Luxury Residential Winning BOQ & Margin Template',
      category: 'Past Winning BOQ',
      fileName: 'Kandy_Winning_BOQ_2026_v3.xlsx',
      uploadedAt: '2026-11-12T09:15:00Z',
      indexStatus: 'Indexed',
    },
    {
      id: 'vdoc_02',
      orgId: 'org_apex_01',
      title: 'Q4 2026 Colombo & Central Province Subcontractor Rate Card',
      category: 'Rate Card',
      fileName: 'Q4_2026_Trade_Rate_Card.pdf',
      uploadedAt: '2026-11-24T14:40:00Z',
      indexStatus: 'Indexed',
    },
    {
      id: 'vdoc_03',
      orgId: 'org_apex_01',
      title: 'CIDA Grade C4 Scaffolding & Roof Slab Safety SOP',
      category: 'Safety SOP',
      fileName: 'BuildZync_Safety_SOP_Rev2.pdf',
      uploadedAt: '2026-11-29T11:05:00Z',
      indexStatus: 'Indexed',
    },
    {
      id: 'vdoc_04',
      orgId: 'org_apex_01',
      title: 'Coastal Corrosion-Resistant MEP & Earthing Spec',
      category: 'Technical Spec',
      fileName: 'Coastal_MEP_Spec_Galle.pdf',
      uploadedAt: '2026-12-04T08:20:00Z',
      indexStatus: 'Pending',
    },
  ];

  override getVaultStatus(): Observable<AiVaultStatusSummary> {
    const indexedDocCount = this.docs.filter((d) => d.indexStatus === 'Indexed').length;
    const pendingDocCount = this.docs.filter((d) => d.indexStatus === 'Pending').length;
    const orgId = this.session.currentOrg()?.id ?? 'org_apex_01';

    return of<AiVaultStatusSummary>({
      vaultId: `vault_${orgId}`,
      orgId,
      status: pendingDocCount > 0 ? 'Indexing' : 'Active',
      tokenBudget: this.tokenBudget,
      consumedTokens: this.consumedTokens,
      indexedDocCount,
      pendingDocCount,
      embeddingModel: 'text-embedding-3-small (1536d)',
      vectorDimension: 1536,
    }).pipe(delay(160));
  }

  override getDocuments(): Observable<readonly AiVaultDocument[]> {
    return of([...this.docs]).pipe(delay(STUB_DELAY_MS));
  }

  override uploadDocument(payload: AiVaultUploadPayload): Observable<AiVaultDocument> {
    if (!payload.title.trim() || !payload.fileName.trim()) {
      return throwError(
        () =>
          new ApiError('Document title and file name are required.', 400, {
            title: 'Validation Error',
            status: 400,
            detail: 'Document title and file name are required.',
          }),
      );
    }

    const orgId = this.session.currentOrg()?.id ?? 'org_apex_01';
    const created: AiVaultDocument = {
      id: `vdoc_${Date.now()}`,
      orgId,
      title: payload.title.trim(),
      category: payload.category,
      fileName: payload.fileName.trim(),
      uploadedAt: new Date().toISOString(),
      indexStatus: 'Indexed',
    };

    this.docs = [created, ...this.docs];
    return of(created).pipe(delay(STUB_DELAY_MS));
  }

  override reindexDocument(docId: string): Observable<AiVaultDocument> {
    const existing = this.docs.find((d) => d.id === docId);
    if (!existing) {
      return throwError(
        () =>
          new ApiError('Vault document not found.', 404, {
            title: 'Not Found',
            status: 404,
            detail: 'Vault document not found.',
          }),
      );
    }

    const updated: AiVaultDocument = { ...existing, indexStatus: 'Indexed' };
    this.docs = this.docs.map((d) => (d.id === docId ? updated : d));
    return of(updated).pipe(delay(STUB_DELAY_MS));
  }

  override deleteDocument(docId: string): Observable<CommandReceipt> {
    this.docs = this.docs.filter((d) => d.id !== docId);
    return of<CommandReceipt>({
      status: 'Deleted',
      message: 'Document and associated pgvector chunks purged from your organisation vault.',
      timestampUtc: new Date().toISOString(),
    }).pipe(delay(STUB_DELAY_MS));
  }

  override queryVault(request: AiVaultQueryRequest): Observable<AiVaultQueryResponse> {
    const prompt = request.prompt.trim();
    if (!prompt) {
      return throwError(
        () =>
          new ApiError('Enter a question to query your company vault.', 400, {
            title: 'Validation Error',
            status: 400,
            detail: 'Enter a question to query your company vault.',
          }),
      );
    }

    const indexed = this.docs.filter((d) => d.indexStatus === 'Indexed');
    if (indexed.length === 0) {
      return of<AiVaultQueryResponse>({
        jobId: `aijob_${Date.now()}`,
        answer:
          'Insufficient indexed evidence in your organisation vault. Upload or index at least one BOQ, rate card, or SOP before querying.',
        citations: [],
        tokensUsed: 120,
      }).pipe(delay(STUB_DELAY_MS));
    }

    const lower = prompt.toLowerCase();
    const citations: AiVaultCitation[] = [];
    let answer = '';

    if (lower.includes('boq') || lower.includes('margin') || lower.includes('rate') || lower.includes('waterproof')) {
      const boqDoc = indexed.find((d) => d.category === 'Past Winning BOQ') ?? indexed[0];
      const rateDoc = indexed.find((d) => d.category === 'Rate Card') ?? indexed[0];
      citations.push(
        {
          docId: boqDoc.id,
          docTitle: boqDoc.title,
          revision: 'Indexed v3',
          pageOrSection: 'Section 04 · Wet Area Finishes & Margin Summary',
          excerpt: 'Internal concrete & waterproofing markup benchmarked at 14.5% net overhead + profit.',
        },
        {
          docId: rateDoc.id,
          docTitle: rateDoc.title,
          revision: 'Q4-2026',
          pageOrSection: 'Table 2.1 · Central & Western Trade Rates',
          excerpt: 'SikaTop Seal-107 2-coat application labour + supply rate: LKR 4,850/sq.m.',
        },
      );
      answer =
        'Based on your organisation’s indexed winning BOQ and Q4 2026 rate card, 2-coat wet-area membrane waterproofing is benchmarked at LKR 4,850/sq.m (supply & apply) with a historical winning overhead/margin band of 14.5%. Verify site-specific substrate prep before locking any tender submission.';
    } else if (lower.includes('safety') || lower.includes('scaffold') || lower.includes('sop')) {
      const sopDoc = indexed.find((d) => d.category === 'Safety SOP') ?? indexed[0];
      citations.push({
        docId: sopDoc.id,
        docTitle: sopDoc.title,
        revision: 'Rev 2',
        pageOrSection: 'Clause 6.3 · Elevated Slab & Edge Protection',
        excerpt: 'Double guardrails (1.0m & 0.5m) + toe boards mandatory prior to slab rebar placement.',
      });
      answer =
        'Per your CIDA Grade C4 Safety SOP (Rev 2), double guardrails, toe boards, and daily Supervisor morning muster checks are mandatory before elevated formwork or concrete pours proceed.';
    } else {
      const topDoc = indexed[0];
      citations.push({
        docId: topDoc.id,
        docTitle: topDoc.title,
        revision: 'Current',
        pageOrSection: 'Executive Summary',
        excerpt: `Org-isolated retrieval across ${indexed.length} indexed corporate records.`,
      });
      answer = `Retrieved grounded context from ${indexed.length} indexed documents in your private Company AI Vault. For "${prompt}", cross-reference your latest winning BOQ and Q4 rate card before finalizing any commercial commitment.`;
    }

    const tokensUsed = 980;
    this.consumedTokens += tokensUsed;

    return of<AiVaultQueryResponse>({
      jobId: `aijob_${Date.now()}`,
      answer,
      citations,
      tokensUsed,
    }).pipe(delay(STUB_DELAY_MS));
  }

  override recordFeedback(
    jobId: string,
    decision: 'accepted' | 'rejected',
  ): Observable<CommandReceipt> {
    return of<CommandReceipt>({
      status: 'Recorded',
      message: `AI response feedback (${decision}) logged for job ${jobId}.`,
      timestampUtc: new Date().toISOString(),
    }).pipe(delay(120));
  }
}
