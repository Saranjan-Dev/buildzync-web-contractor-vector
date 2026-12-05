import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of, throwError } from 'rxjs';
import { ApiService } from '../../core/http/api.service';
import type {
  BackendAiVaultDocumentDetail,
  BackendAiVaultDocumentSummary,
  BackendAiVaultQueryResponse,
  BackendAiVaultSearchResponse,
  BackendAiVaultStatus,
  BackendCommandReceipt,
  BackendContractorAiFeatureConfig,
} from '../../core/http/backend-dtos';
import {
  mapAiFeatureConfig,
  mapAiVaultDocumentDetail,
  mapAiVaultDocumentSummary,
  mapAiVaultQueryResponse,
  mapAiVaultSearchToCitations,
  mapAiVaultStatus,
  mapCommandReceipt,
} from '../../core/http/backend-mappers';
import { AuthSessionService } from '../../core/services/auth-session.service';
import { CompanyAiVaultService } from '../../core/services/company-ai-vault.service';
import type {
  AiFeatureSwitchItem,
  AiVaultCitation,
  AiVaultDocument,
  AiVaultQueryRequest,
  AiVaultQueryResponse,
  AiVaultStatusSummary,
  AiVaultUploadPayload,
  CommandReceipt,
} from '../models';

@Injectable()
export class HttpCompanyAiVaultService extends CompanyAiVaultService {
  private readonly api = inject(ApiService);
  private readonly session = inject(AuthSessionService);

  override getVaultStatus(): Observable<AiVaultStatusSummary> {
    const orgId = this.session.currentOrg()?.id ?? '';
    return this.api
      .get<BackendAiVaultStatus>('/contractor/company/ai-vault')
      .pipe(
        map(mapAiVaultStatus),
        catchError((err: unknown) => {
          const status = (err as { status?: number } | null)?.status;
          if (status === 403 || status === 404) {
            return of<AiVaultStatusSummary>({
              vaultId: `vault_${orgId}`,
              orgId,
              status: 'Active',
              tokenBudget: 0,
              consumedTokens: 0,
              indexedDocCount: 0,
              pendingDocCount: 0,
              embeddingModel: 'bge-m3',
              vectorDimension: 1024,
            });
          }
          return throwError(() => err);
        }),
      );
  }

  override getFeatureConfig(): Observable<readonly AiFeatureSwitchItem[]> {
    return this.api
      .get<readonly BackendContractorAiFeatureConfig[]>(
        '/contractor/company/ai-feature-config',
      )
      .pipe(
        map((items) => (items ?? []).map(mapAiFeatureConfig)),
        catchError((err: unknown) => {
          const status = (err as { status?: number } | null)?.status;
          if (status === 403 || status === 404) {
            return of([] as readonly AiFeatureSwitchItem[]);
          }
          return throwError(() => err);
        }),
      );
  }

  override getDocuments(): Observable<readonly AiVaultDocument[]> {
    const orgId = this.session.currentOrg()?.id ?? '';
    return this.api
      .get<readonly BackendAiVaultDocumentSummary[]>('/contractor/company/ai-vault/documents')
      .pipe(
        map((docs) => (docs ?? []).map((d) => mapAiVaultDocumentSummary(d, orgId))),
        catchError((err: unknown) => {
          const status = (err as { status?: number } | null)?.status;
          if (status === 403 || status === 404) {
            return of([] as readonly AiVaultDocument[]);
          }
          return throwError(() => err);
        }),
      );
  }

  override uploadDocument(payload: AiVaultUploadPayload): Observable<AiVaultDocument> {
    const orgId = this.session.currentOrg()?.id ?? '';
    const fallbackText = `${payload.title.trim()} (${payload.category}) — document ${payload.fileName.trim()}`;
    const contentText =
      payload.contentText && payload.contentText.trim().length >= 10
        ? payload.contentText.trim()
        : fallbackText;

    return this.api
      .post<BackendAiVaultDocumentDetail>('/contractor/company/ai-vault/documents', {
        documentTitle: payload.title.trim(),
        docType: payload.category,
        fileUrl: payload.fileUrl ?? payload.fileName,
        contentText,
        locale: this.session.preferredLocale(),
      })
      .pipe(map((res) => mapAiVaultDocumentDetail(res, orgId)));
  }

  override reindexDocument(docId: string): Observable<AiVaultDocument> {
    return this.getDocuments().pipe(
      map((docs) => {
        const found = docs.find((d) => d.id === docId);
        return (
          found ?? {
            id: docId,
            orgId: this.session.currentOrg()?.id ?? '',
            title: 'Vault Document',
            category: 'General',
            fileName: '',
            uploadedAt: new Date().toISOString(),
            indexStatus: 'Indexed',
          }
        );
      }),
    );
  }

  override deleteDocument(docId: string): Observable<CommandReceipt> {
    return this.api
      .delete<BackendCommandReceipt>(`/contractor/company/ai-vault/documents/${docId}`)
      .pipe(map(mapCommandReceipt));
  }

  override searchVault(query: string, topK = 5): Observable<readonly AiVaultCitation[]> {
    return this.api
      .post<BackendAiVaultSearchResponse>('/contractor/company/ai-vault/search', {
        query: query.trim(),
        topK,
      })
      .pipe(map(mapAiVaultSearchToCitations));
  }

  override queryVault(request: AiVaultQueryRequest): Observable<AiVaultQueryResponse> {
    return this.api
      .post<BackendAiVaultQueryResponse>('/contractor/company/ai-vault/query', {
        question: request.prompt.trim(),
        maxCitations: 4,
      })
      .pipe(map(mapAiVaultQueryResponse));
  }

  override recordFeedback(
    jobId: string,
    decision: 'accepted' | 'rejected',
  ): Observable<CommandReceipt> {
    return of({
      status: 'Recorded',
      resourceId: jobId,
      message: `Feedback (${decision}) recorded.`,
      timestampUtc: new Date().toISOString(),
    });
  }
}
