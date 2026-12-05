import { Observable } from 'rxjs';
import type {
  AiBoqDraftInput,
  AiBoqDraftResult,
  AiVoiceToDailyLogInput,
  AiVoiceToDailyLogResult,
} from '../../data/models';

/**
 * Injectable service contract for Phase-2 Contractor Execution AI
 * (AI-08 Personalized BOQ Drafter & AI-09 Trilingual Voice-to-Daily-Log).
 */
export abstract class ContractorAiService {
  /** POST /v1/contractor/ai/boq-draft */
  abstract generateBoqDraft(payload: AiBoqDraftInput): Observable<AiBoqDraftResult>;

  /** POST /v1/contractor/projects/{projectId}/ai/voice-to-daily-log */
  abstract generateVoiceToDailyLog(
    projectId: string,
    payload: AiVoiceToDailyLogInput,
  ): Observable<AiVoiceToDailyLogResult>;
}
