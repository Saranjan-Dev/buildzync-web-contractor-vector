import { Observable } from 'rxjs';
import type {
  AiFeatureSwitchItem,
  AiVaultCitation,
  AiVaultDocument,
  AiVaultQueryRequest,
  AiVaultQueryResponse,
  AiVaultStatusSummary,
  AiVaultUploadPayload,
  CommandReceipt,
} from '../../data/models';

/**
 * Injectable service contract for the PM-only Company AI Pricing & Knowledge Vault (`CON-SCR-031`).
 * Never calls external AI providers directly from Angular; routes through the .NET RAG gateway.
 */
export abstract class CompanyAiVaultService {
  abstract getVaultStatus(): Observable<AiVaultStatusSummary>;
  abstract getFeatureConfig(): Observable<readonly AiFeatureSwitchItem[]>;
  abstract getDocuments(): Observable<readonly AiVaultDocument[]>;
  abstract uploadDocument(payload: AiVaultUploadPayload): Observable<AiVaultDocument>;
  abstract reindexDocument(docId: string): Observable<AiVaultDocument>;
  abstract deleteDocument(docId: string): Observable<CommandReceipt>;
  abstract searchVault(query: string, topK?: number): Observable<readonly AiVaultCitation[]>;
  abstract queryVault(request: AiVaultQueryRequest): Observable<AiVaultQueryResponse>;
  abstract recordFeedback(
    jobId: string,
    decision: 'accepted' | 'rejected',
  ): Observable<CommandReceipt>;
}
