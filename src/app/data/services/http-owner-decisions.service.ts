import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of } from 'rxjs';
import { ApiService } from '../../core/http/api.service';
import type { BackendOwnerDecisionDetailResponse } from '../../core/http/backend-dtos';
import {
  lkrToMinorUnits,
  mapOwnerDecisionResponse,
} from '../../core/http/backend-mappers';
import { OwnerDecisionsService } from '../../core/services/owner-decisions.service';
import type {
  CreateOwnerFinishDecisionPayload,
  OwnerFinishDecision,
  OwnerFinishDecisionStatus,
} from '../models';

@Injectable()
export class HttpOwnerDecisionsService extends OwnerDecisionsService {
  private readonly api = inject(ApiService);

  override listDecisions(
    projectId: string,
    status?: OwnerFinishDecisionStatus,
  ): Observable<readonly OwnerFinishDecision[]> {
    return this.api
      .get<readonly BackendOwnerDecisionDetailResponse[]>(
        `/projects/${projectId}/decisions`,
        {
          params: status ? { status } : undefined,
        },
      )
      .pipe(
        map((items) => (items ?? []).map(mapOwnerDecisionResponse)),
        catchError(() => of([] as readonly OwnerFinishDecision[])),
      );
  }

  override createDecision(
    projectId: string,
    payload: CreateOwnerFinishDecisionPayload,
  ): Observable<OwnerFinishDecision> {
    return this.api
      .post<BackendOwnerDecisionDetailResponse>(
        `/contractor/projects/${projectId}/decisions`,
        {
          title: payload.title.trim(),
          category: payload.category.trim(),
          description: payload.description?.trim() || null,
          dueDate: payload.dueDate || null,
          options: payload.options.map((opt) => ({
            label: opt.label.trim(),
            brand: opt.brand?.trim() || null,
            specification: opt.specification?.trim() || null,
            imageUrl: opt.imageUrl?.trim() || null,
            costDeltaMinorUnits: lkrToMinorUnits(opt.costDeltaLkr),
            leadTimeDays: Math.max(0, Math.round(opt.leadTimeDays || 0)),
            isRecommended: opt.isRecommended,
          })),
        },
      )
      .pipe(map(mapOwnerDecisionResponse));
  }
}
