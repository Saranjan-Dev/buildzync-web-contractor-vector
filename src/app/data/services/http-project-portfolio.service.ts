import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of, throwError } from 'rxjs';
import { ApiError } from '../../core/http/api-error';
import { ApiService } from '../../core/http/api.service';
import type {
  BackendContractorProjectDetail,
  BackendContractorProjectSummary,
  BackendListEnvelope,
  BackendProjectStatusHistoryItem,
} from '../../core/http/backend-dtos';
import {
  mapContractorProjectDetail,
  mapContractorProjectSummary,
  mapProjectStatusHistory,
} from '../../core/http/backend-mappers';
import { AuthSessionService } from '../../core/services/auth-session.service';
import { ProjectPortfolioService } from '../../core/services/project-portfolio.service';
import type {
  CreatePrivateProjectPayload,
  PrivateOwnerInvite,
  Project,
  ProjectStatusHistoryItem,
  SendOwnerInvitePayload,
} from '../models';

@Injectable()
export class HttpProjectPortfolioService extends ProjectPortfolioService {
  private readonly api = inject(ApiService);
  private readonly session = inject(AuthSessionService);

  override getProjects(): Observable<readonly Project[]> {
    const org = this.session.currentOrg();
    return this.api
      .get<BackendListEnvelope<BackendContractorProjectSummary>>('/contractor/projects', {
        params: { page: 1, pageSize: 100 },
      })
      .pipe(
        map((envelope) => {
          const projects = (envelope?.items ?? []).map((item) =>
            mapContractorProjectSummary(
              item,
              org?.id ?? null,
              org?.tradingName ?? org?.legalName ?? null,
            ),
          );
          this.session.setActiveProjectsSummary(
            projects.map((p) => ({
              id: p.id,
              title: p.title,
              status: p.status,
            })),
          );
          return projects;
        }),
        catchError((err: unknown) => {
          const status = (err as { status?: number } | null)?.status;
          if (status === 403 || status === 404) {
            this.session.setActiveProjectsSummary([]);
            return of([] as readonly Project[]);
          }
          return throwError(() => err);
        }),
      );
  }

  override getProjectById(projectId: string): Observable<Project> {
    const org = this.session.currentOrg();
    return this.api
      .get<BackendContractorProjectDetail>(`/contractor/projects/${projectId}`)
      .pipe(
        map((detail) =>
          mapContractorProjectDetail(detail, org?.tradingName ?? org?.legalName ?? null),
        ),
      );
  }

  override getProjectStatusHistory(
    projectId: string,
  ): Observable<readonly ProjectStatusHistoryItem[]> {
    return this.api
      .get<readonly BackendProjectStatusHistoryItem[]>(
        `/projects/${projectId}/status-history`,
      )
      .pipe(
        map((items) => (items ?? []).map(mapProjectStatusHistory)),
        catchError((err: unknown) => {
          const status = (err as { status?: number } | null)?.status;
          if (status === 403 || status === 404) {
            return of([] as readonly ProjectStatusHistoryItem[]);
          }
          return throwError(() => err);
        }),
      );
  }

  override createPrivateProject(
    _payload: CreatePrivateProjectPayload,
  ): Observable<Project> {
    return throwError(
      () =>
        new ApiError(
          'Projects are initiated by Project Owners via Tender Invitations on the live BuildZync API.',
          501,
          {
            title: 'Owner-Initiated Projects Only',
            status: 501,
          },
        ),
    );
  }

  override getOwnerInvites(): Observable<readonly PrivateOwnerInvite[]> {
    return of([]);
  }

  override sendOwnerInvite(_payload: SendOwnerInvitePayload): Observable<PrivateOwnerInvite> {
    return throwError(
      () =>
        new ApiError(
          'Contractor-initiated private owner invites are not enabled in this API release.',
          501,
          {
            title: 'Not Supported',
            status: 501,
          },
        ),
    );
  }
}
