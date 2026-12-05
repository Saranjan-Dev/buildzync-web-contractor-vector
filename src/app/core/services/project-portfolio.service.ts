import { Observable } from 'rxjs';
import type {
  CreatePrivateProjectPayload,
  PrivateOwnerInvite,
  Project,
  ProjectStatusHistoryItem,
  SendOwnerInvitePayload,
} from '../../data/models';

/**
 * Injectable Projects Portfolio contract aligned to BuildZync API v2.4.
 */
export abstract class ProjectPortfolioService {
  /** GET /v1/contractor/projects */
  abstract getProjects(): Observable<readonly Project[]>;

  /** GET /v1/contractor/projects/{projectId} */
  abstract getProjectById(projectId: string): Observable<Project>;

  /** GET /v1/projects/{projectId}/status-history */
  abstract getProjectStatusHistory(projectId: string): Observable<readonly ProjectStatusHistoryItem[]>;

  /** POST /v1/contractor/projects (contractor-initiated private draft) */
  abstract createPrivateProject(payload: CreatePrivateProjectPayload): Observable<Project>;

  /** GET /v1/contractor/private-owner-invites */
  abstract getOwnerInvites(): Observable<readonly PrivateOwnerInvite[]>;

  /** POST /v1/contractor/projects/{projectId}/owner-invites */
  abstract sendOwnerInvite(payload: SendOwnerInvitePayload): Observable<PrivateOwnerInvite>;
}
