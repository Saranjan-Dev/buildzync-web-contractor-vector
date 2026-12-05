import { Injectable, inject } from '@angular/core';
import { Observable, combineLatest, map } from 'rxjs';
import type {
  ContractorDashboardSnapshot,
  DashboardActionItem,
} from '../../data/models';
import { AuthSessionService } from './auth-session.service';
import { ClientDirectoryService } from './client-directory.service';
import { DashboardService } from './dashboard.service';
import { ProjectPortfolioService } from './project-portfolio.service';
import { StaffManagementService } from './staff-management.service';
import { TenderQuotationService } from './tender-quotation.service';

/**
 * Temporary swappable stub implementation of `DashboardService`.
 * Aggregates live state from the other swappable domain services so KPIs and action queue
 * reflect real user mutations across Tenders, Projects, Clients, and Staff.
 */
@Injectable()
export class DashboardStubService extends DashboardService {
  private readonly session = inject(AuthSessionService);
  private readonly projectPortfolio = inject(ProjectPortfolioService);
  private readonly tenderService = inject(TenderQuotationService);
  private readonly staffService = inject(StaffManagementService);
  private readonly clientService = inject(ClientDirectoryService);

  override getDashboardSnapshot(): Observable<ContractorDashboardSnapshot> {
    return combineLatest([
      this.projectPortfolio.getProjects(),
      this.tenderService.getTenderBundles(),
      this.staffService.getStaffDirectory(),
      this.clientService.getClientDirectory(),
    ]).pipe(
      map(([projects, tenders, staff, clients]) => {
        const activeProjects = projects.filter(
          (p) => p.status === 'Active' || p.status === 'HandoverPending',
        );
        const totalPortfolioValueLkr = activeProjects.reduce(
          (sum, p) => sum + (p.approvedContractLkr ?? p.originalContractLkr ?? 0),
          0,
        );
        const openInvitationsCount = tenders.filter(
          (b) => b.invitation.status === 'PendingResponse' || b.invitation.status === 'Accepted',
        ).length;
        const submittedQuotesCount = tenders.reduce(
          (sum, b) =>
            sum +
            b.quotations.filter(
              (q) => q.status === 'Submitted' || q.status === 'Revised' || q.status === 'Selected',
            ).length,
          0,
        );
        const pendingAgreementsCount = tenders.filter(
          (b) =>
            b.agreement !== null &&
            b.agreement.status !== 'DualConfirmed' &&
            b.agreement.status !== 'Superseded',
        ).length;
        const activeStaffCount = staff.assignments.filter((a) => a.status === 'Active').length;
        const verifiedCashReceivedLkr = clients.clients.reduce(
          (sum, c) => sum + c.verifiedCashReceivedLkr,
          0,
        );

        const actionQueue: DashboardActionItem[] = [];

        for (const bundle of tenders) {
          if (bundle.invitation.status === 'PendingResponse') {
            actionQueue.push({
              id: `act_inv_${bundle.invitation.id}`,
              category: 'Tender',
              title: `Respond to ${bundle.invitation.isDirectRequest ? 'Direct Request' : 'Tender'}: ${bundle.invitation.projectTitle}`,
              subtitle:
                bundle.invitation.acknowledgedScopeVersion < bundle.invitation.scopeVersion
                  ? `Scope Addendum v${bundle.invitation.scopeVersion} requires acknowledgement`
                  : `${bundle.invitation.projectDistrict} · Closes ${bundle.invitation.expiresAt.slice(0, 10)}`,
              priority: 'high',
              dueLabel: `Due ${bundle.invitation.expiresAt.slice(0, 10)}`,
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
              subtitle: 'Owner has digitally confirmed. Review contract terms and counter-confirm to activate site.',
              priority: 'high',
              dueLabel: 'Awaiting PM Sign-Off',
              targetRoute: '/contractor/tenders',
              queryParams: { tenderId: bundle.invitation.id },
            });
          }
        }

        const handoverProject = projects.find((p) => p.status === 'HandoverPending');
        if (handoverProject) {
          actionQueue.push({
            id: `act_ho_${handoverProject.id}`,
            category: 'SiteOps',
            title: `Complete Digital Handover: ${handoverProject.title}`,
            subtitle: `${handoverProject.acceptedProgressPercent}% Owner accepted · Final closeout package review`,
            priority: 'medium',
            dueLabel: `Target ${handoverProject.targetCompletionDate}`,
            targetRoute: `/contractor/projects/${handoverProject.id}`,
            queryParams: { tab: 'quality' },
          });
        }

        const pendingStaffCount = staff.invitations.filter(
          (i) => i.status === 'PendingInvite',
        ).length;
        if (pendingStaffCount > 0) {
          actionQueue.push({
            id: 'act_staff_pending',
            category: 'SiteOps',
            title: `${pendingStaffCount} Pending Staff Onboarding Invite${pendingStaffCount > 1 ? 's' : ''}`,
            subtitle: 'Track site supervisor activation and project-scoped access.',
            priority: 'low',
            dueLabel: 'Team Access',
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
            openSiteIssuesCount: 2,
            verifiedCashReceivedLkr,
          },
          activeProjects,
          actionQueue,
          lastSyncedUtc: new Date().toISOString(),
        };
      }),
    );
  }
}
