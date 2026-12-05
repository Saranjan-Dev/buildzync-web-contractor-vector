import { Injectable, inject } from '@angular/core';
import { Observable, catchError, forkJoin, map, of, switchMap, throwError } from 'rxjs';
import { ApiService } from '../../core/http/api.service';
import type {
  BackendClaimDetail,
  BackendContractorProjectDetail,
  BackendContractorProjectSummary,
  BackendListEnvelope,
} from '../../core/http/backend-dtos';
import { mapProjectStatus, minorUnitsToLkr } from '../../core/http/backend-mappers';
import { ClientDirectoryService } from '../../core/services/client-directory.service';
import type {
  ClientDirectoryEntry,
  ClientDirectorySnapshot,
  ClientLinkedProject,
} from '../models';

@Injectable()
export class HttpClientDirectoryService extends ClientDirectoryService {
  private readonly api = inject(ApiService);

  override getClientDirectory(): Observable<ClientDirectorySnapshot> {
    return this.api
      .get<BackendListEnvelope<BackendContractorProjectSummary>>('/contractor/projects', {
        params: { page: 1, pageSize: 100 },
      })
      .pipe(
        switchMap((envelope) => {
          const summaries = envelope?.items ?? [];
          if (summaries.length === 0) {
            return of<ClientDirectorySnapshot>({
              verifiedClientsCount: 0,
              activeClientSitesCount: 0,
              completedHandedOverCount: 0,
              clients: [],
            });
          }

          return forkJoin(
            summaries.map((sum) =>
              forkJoin({
                detail: this.api
                  .get<BackendContractorProjectDetail>(`/contractor/projects/${sum.id}`)
                  .pipe(catchError(() => of(null))),
                claims: this.api
                  .get<readonly BackendClaimDetail[]>(`/projects/${sum.id}/claims`)
                  .pipe(catchError(() => of([] as readonly BackendClaimDetail[]))),
              }),
            ),
          ).pipe(
            map((bundles) => {
              const clientMap = new Map<
                string,
                {
                  id: string;
                  fullName: string;
                  districts: Set<string>;
                  mobileAppSynced: boolean;
                  totalContract: number;
                  verifiedCash: number;
                  pendingClaim: number;
                  activeCount: number;
                  completedCount: number;
                  projects: ClientLinkedProject[];
                }
              >();

              let activeClientSitesCount = 0;
              let completedHandedOverCount = 0;

              for (let i = 0; i < summaries.length; i++) {
                const sum = summaries[i];
                const { detail, claims } = bundles[i];
                const ownerId = detail?.ownerUserId ?? `owner_${sum.id}`;
                const ownerName = detail?.ownerName ?? `Project Owner (${sum.projectCode})`;
                const status = mapProjectStatus(detail?.status ?? sum.status);

                if (status === 'Active' || status === 'HandoverPending') {
                  activeClientSitesCount++;
                } else if (status === 'Completed') {
                  completedHandedOverCount++;
                }

                const contractLkr = minorUnitsToLkr(
                  detail?.approvedContractMinorUnits ?? sum.approvedContractMinorUnits,
                );
                const verifiedCashLkr = detail
                  ? minorUnitsToLkr(detail.totalPaidMinorUnits)
                  : claims.reduce(
                      (acc, c) => acc + minorUnitsToLkr(c.paidAmountMinorUnits),
                      0,
                    );
                const pendingClaimLkr = claims
                  .filter(
                    (c) =>
                      c.status !== 'Reconciled' &&
                      c.status !== 'Rejected' &&
                      c.status !== 'Cancelled',
                  )
                  .reduce(
                    (acc, c) =>
                      acc +
                      Math.max(
                        0,
                        minorUnitsToLkr(c.totalAmountMinorUnits) -
                          minorUnitsToLkr(c.paidAmountMinorUnits),
                      ),
                    0,
                  );

                const linkedProject: ClientLinkedProject = {
                  projectId: sum.id,
                  title: sum.title,
                  category: sum.projectType,
                  district: sum.district,
                  status,
                  contractValueLkr: contractLkr,
                  verifiedCashReceivedLkr: verifiedCashLkr,
                  pendingClaimLkr,
                  reportedProgressPercent: status === 'Completed' ? 100 : 0,
                  acceptedProgressPercent: status === 'Completed' ? 100 : 0,
                  agreementVersion: detail?.activeAgreementId ? 1 : 0,
                  lastUpdatedAt: detail?.updatedAt ?? sum.updatedAt,
                };

                let entry = clientMap.get(ownerId);
                if (!entry) {
                  entry = {
                    id: ownerId,
                    fullName: ownerName,
                    districts: new Set<string>(),
                    mobileAppSynced: Boolean(detail?.ownerUserId),
                    totalContract: 0,
                    verifiedCash: 0,
                    pendingClaim: 0,
                    activeCount: 0,
                    completedCount: 0,
                    projects: [],
                  };
                  clientMap.set(ownerId, entry);
                }

                entry.districts.add(sum.district);
                entry.totalContract += contractLkr;
                entry.verifiedCash += verifiedCashLkr;
                entry.pendingClaim += pendingClaimLkr;
                if (status === 'Active' || status === 'HandoverPending') {
                  entry.activeCount++;
                } else if (status === 'Completed') {
                  entry.completedCount++;
                }
                entry.projects.push(linkedProject);
              }

              const clients: ClientDirectoryEntry[] = Array.from(clientMap.values()).map(
                (c) => ({
                  id: c.id,
                  fullName: c.fullName,
                  email: '',
                  phone: '',
                  districts: Array.from(c.districts),
                  mobileAppSynced: c.mobileAppSynced,
                  syncStatusLabel: c.mobileAppSynced
                    ? 'Mobile App Verified'
                    : 'Invitation Pending',
                  totalContractPortfolioLkr: c.totalContract,
                  verifiedCashReceivedLkr: c.verifiedCash,
                  pendingClaimValueLkr: c.pendingClaim,
                  activeProjectsCount: c.activeCount,
                  completedProjectsCount: c.completedCount,
                  projects: c.projects,
                }),
              );

              return {
                verifiedClientsCount: clients.filter((c) => c.mobileAppSynced).length,
                activeClientSitesCount,
                completedHandedOverCount,
                clients,
              };
            }),
          );
        }),
        catchError((err: unknown) => {
          const status = (err as { status?: number } | null)?.status;
          if (status === 403 || status === 404) {
            return of<ClientDirectorySnapshot>({
              verifiedClientsCount: 0,
              activeClientSitesCount: 0,
              completedHandedOverCount: 0,
              clients: [],
            });
          }
          return throwError(() => err);
        }),
      );
  }
}
