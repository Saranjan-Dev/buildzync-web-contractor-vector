import { Observable } from 'rxjs';
import type {
  CreateOwnerFinishDecisionPayload,
  OwnerFinishDecision,
  OwnerFinishDecisionStatus,
} from '../../data/models';

/**
 * Injectable service contract for Phase-2 Owner Finish Decisions (Contractor side).
 */
export abstract class OwnerDecisionsService {
  /** GET /v1/projects/{projectId}/decisions */
  abstract listDecisions(
    projectId: string,
    status?: OwnerFinishDecisionStatus,
  ): Observable<readonly OwnerFinishDecision[]>;

  /** POST /v1/contractor/projects/{projectId}/decisions */
  abstract createDecision(
    projectId: string,
    payload: CreateOwnerFinishDecisionPayload,
  ): Observable<OwnerFinishDecision>;
}
