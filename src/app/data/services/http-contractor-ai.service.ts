import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from '../../core/http/api.service';
import type {
  BackendAiBoqDraftResponse,
  BackendAiVoiceToDailyLogResponse,
} from '../../core/http/backend-dtos';
import {
  mapAiBoqDraftResponse,
  mapAiVoiceToDailyLogResponse,
} from '../../core/http/backend-mappers';
import { ContractorAiService } from '../../core/services/contractor-ai.service';
import type {
  AiBoqDraftInput,
  AiBoqDraftResult,
  AiVoiceToDailyLogInput,
  AiVoiceToDailyLogResult,
} from '../models';

@Injectable()
export class HttpContractorAiService extends ContractorAiService {
  private readonly api = inject(ApiService);

  override generateBoqDraft(payload: AiBoqDraftInput): Observable<AiBoqDraftResult> {
    return this.api
      .post<BackendAiBoqDraftResponse>('/contractor/ai/boq-draft', {
        projectId: payload.projectId || null,
        tenderId: payload.tenderId || null,
        projectTitle: payload.projectTitle?.trim() || null,
        projectType: payload.projectType ?? null,
        district: payload.district?.trim() || null,
        areaSqFt: payload.areaSqFt ?? null,
        scopeText: payload.scopeText?.trim() || null,
        finishTier: payload.finishTier || 'Standard',
        bidStrategy: payload.bidStrategy || 'StandardVault',
        overheadPct: payload.overheadPct,
        targetMarginPct: payload.targetMarginPct,
        markUnclearFixturesUnpriced: payload.markUnclearFixturesUnpriced,
        useCompanyAiVault: payload.useCompanyAiVault,
      })
      .pipe(map(mapAiBoqDraftResponse));
  }

  override generateVoiceToDailyLog(
    projectId: string,
    payload: AiVoiceToDailyLogInput,
  ): Observable<AiVoiceToDailyLogResult> {
    return this.api
      .post<BackendAiVoiceToDailyLogResponse>(
        `/contractor/projects/${projectId}/ai/voice-to-daily-log`,
        {
          transcriptText: payload.transcriptText?.trim() || null,
          audioFileUrl: payload.audioFileUrl?.trim() || null,
          audioDurationSeconds: payload.audioDurationSeconds ?? null,
          localeHint: payload.localeHint || null,
          reportDate: payload.reportDate || null,
          voiceConsentGranted: payload.voiceConsentGranted,
          evidencePhotos: payload.evidencePhotos ?? [],
        },
      )
      .pipe(map(mapAiVoiceToDailyLogResponse));
  }
}
