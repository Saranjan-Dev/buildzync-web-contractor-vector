import { Injectable, inject } from '@angular/core';
import { Observable, catchError, forkJoin, map, of, switchMap } from 'rxjs';
import { ApiService } from '../../core/http/api.service';
import type { BackendContractorProjectDetail } from '../../core/http/backend-dtos';
import { minorUnitsToLkr } from '../../core/http/backend-mappers';
import { AuthSessionService } from '../../core/services/auth-session.service';
import { DashboardService } from '../../core/services/dashboard.service';
import { ProjectPortfolioService } from '../../core/services/project-portfolio.service';
import { StaffManagementService } from '../../core/services/staff-management.service';
import { TenderQuotationService } from '../../core/services/tender-quotation.service';
import type {
  ContractorDashboardSnapshot,
  DashboardActionItem,
  StaffDirectorySnapshot,
} from '../models';

@Injectable()
export class HttpDashboardService extends DashboardService {
  private readonly api = inject(ApiService);
  private readonly session = inject(AuthSessionService);
  private readonly projectPortfolio = inject(ProjectPortfolioService);
  private readonly tenderService = inject(TenderQuotationService);
  private readonly staffService = inject(StaffManagementService);

  override getDashboardSnapshot(): Observable<ContractorDashboardSnapshot> {
    const emptyStaff: StaffDirectorySnapshot = {
      invitations: [],
      assignments: [],
      availableProjects: [],
    };

    return forkJoin({
      projects: this.projectPortfolio.getProjects().pipe(catchError(() => of([]))),
      tenders: this.tenderService.getTenderBundles().pipe(catchError(() => of([]))),
      staff: this.staffService.getStaffDirectory().pipe(catchError(() => of(emptyStaff))),
    }).pipe(
      switchMap(({ projects, tenders, staff }) => {
        const detailRequests =
          projects.length > 0
            ? forkJoin(
                projects.map((p) =>
                  this.api
                    .get<BackendContractorProjectDetail>(`/contractor/projects/${p.id}`)
                    .pipe(catchError(() => of(null))),
                ),
              )
            : of([] as readonly (BackendContractorProjectDetail | null)[]);

        return detailRequests.pipe(
          map((details) => {
            const safeProjects = projects ?? [];
            const safeTenders = tenders ?? [];
            const safeAssignments = staff?.assignments ?? [];
            const safeInvitations = staff?.invitations ?? [];

            const verifiedCashReceivedLkr = (details ?? []).reduce(
              (sum, d) => sum + (d ? minorUnitsToLkr(d.totalPaidMinorUnits) : 0),
              0,
            );

            const activeProjects = safeProjects.filter(
              (p) => p.status === 'Active' || p.status === 'HandoverPending',
            );
            const totalPortfolioValueLkr = activeProjects.reduce(
              (sum, p) => sum + (p.approvedContractLkr ?? p.originalContractLkr ?? 0),
              0,
            );
            const openInvitationsCount = safeTenders.filter(
              (b) =>
                b.invitation.status === 'PendingResponse' ||
                b.invitation.status === 'Accepted',
            ).length;
            const submittedQuotesCount = safeTenders.reduce(
              (sum, b) =>
                sum +
                (b.quotations ?? []).filter(
                  (q) =>
                    q.status === 'Submitted' ||
                    q.status === 'Revised' ||
                    q.status === 'Selected',
                ).length,
              0,
            );
            const pendingAgreementsCount = safeTenders.filter(
              (b) =>
                b.agreement !== null &&
                b.agreement.status !== 'DualConfirmed' &&
                b.agreement.status !== 'Superseded',
            ).length;
            const activeStaffCount = safeAssignments.filter(
              (a) => a.status === 'Active',
            ).length;

            const actionQueue: DashboardActionItem[] = [];

            for (const bundle of safeTenders) {
              const dueDate = (bundle.invitation.expiresAt ?? '').slice(0, 10) || 'TBD';
              if (bundle.invitation.status === 'PendingResponse') {
                actionQueue.push({
                  id: `act_inv_${bundle.invitation.id}`,
                  category: 'Tender',
                  title: `Respond to ${bundle.invitation.isDirectRequest ? 'Direct Request' : 'Tender'}: ${bundle.invitation.projectTitle}`,
                  subtitle:
                    bundle.invitation.acknowledgedScopeVersion < bundle.invitation.scopeVersion
                      ? `Scope Addendum v${bundle.invitation.scopeVersion} requires acknowledgement`
                      : `${bundle.invitation.projectDistrict} · Closes ${dueDate}`,
                  priority: 'high',
                  dueLabel: `Due ${dueDate}`,
                  targetRoute: '/contractor/tenders',
                  queryParams: { tenderId: bundle.invitation.id },
                });
              } else if (
                bundle.agreement &&
                bundle.agreement.status === 'PendingContractorConfirmation'
              ) {
                actionQueue.push({
                  id: `act_agr_${bundle.agreement.id}`,
                  category: 'Agreement',
                  title: `Counter-Confirm Agreement: ${bundle.invitation.projectTitle}`,
                  subtitle:
                    'Owner has digitally confirmed. Review contract terms and counter-confirm to activate site.',
                  priority: 'high',
                  dueLabel: 'Awaiting PM Sign-Off',
                  targetRoute: '/contractor/tenders',
                  queryParams: { tenderId: bundle.invitation.id },
                });
              }
            }

            const handoverProject = safeProjects.find((p) => p.status === 'HandoverPending');
            if (handoverProject) {
              actionQueue.push({
                id: `act_ho_${handoverProject.id}`,
                category: 'SiteOps',
                title: `Complete Digital Handover: ${handoverProject.title}`,
                subtitle: `${handoverProject.acceptedProgressPercent}% Owner accepted · Final closeout package review`,
                priority: 'medium',
                dueLabel: handoverProject.targetCompletionDate
                  ? `Target ${handoverProject.targetCompletionDate}`
                  : 'Pending Closeout',
                targetRoute: `/contractor/projects/${handoverProject.id}`,
                queryParams: { tab: 'handover' },
              });
            }

            const pendingStaffCount = safeInvitations.filter(
              (i) => i.status === 'PendingInvite',
            ).length;
            if (pendingStaffCount > 0) {
              actionQueue.push({
                id: 'act_staff_pending',
                category: 'SiteOps',
                title: `${pendingStaffCount} Pending Staff Onboarding Invite${pendingStaffCount > 1 ? 's' : ''}`,
                subtitle: 'Site staff have not yet accepted their one-time onboarding tokens.',
                priority: 'low',
                dueLabel: 'Track Onboarding',
                targetRoute: '/contractor/staff',
              });
            }

            return {
              verificationState: this.session.verificationState(),
              kpis: {
                activeProjectsCount: activeProjects.length,
                totalPortfolioValueLkr,
                openInvitationsCount,
                submittedQuotesCount,
                pendingAgreementsCount,
                activeStaffCount,
                openSiteIssuesCount: 0,
                verifiedCashReceivedLkr,
              },
              activeProjects,
              actionQueue,
              lastSyncedUtc: new Date().toISOString(),
            };
          }),
        );
      }),
      catchError(() =>
        of<ContractorDashboardSnapshot>({
          verificationState: this.session.verificationState(),
          kpis: {
            activeProjectsCount: 0,
            totalPortfolioValueLkr: 0,
            openInvitationsCount: 0,
            submittedQuotesCount: 0,
            pendingAgreementsCount: 0,
            activeStaffCount: 0,
            openSiteIssuesCount: 0,
            verifiedCashReceivedLkr: 0,
          },
          activeProjects: [],
          actionQueue: [],
          lastSyncedUtc: new Date().toISOString(),
        }),
      ),
    );
  }
}
