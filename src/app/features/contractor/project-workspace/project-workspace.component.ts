import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, effect, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthSessionService } from '../../../core/services/auth-session.service';
import { ProjectWorkspaceService } from '../../../core/services/project-workspace.service';
import { ToastService } from '../../../core/services/toast.service';
import type {
  AddDocumentCommentPayload,
  CreateClaimPayload,
  CreateTaskPayload,
  PostProjectChatPayload,
  ProjectWorkspaceBundle,
  ProposeVariationPayload,
  PublishHandoverPayload,
  ReviewDailyReportPayload,
  UploadDocumentRevisionPayload,
  VerifyExternalPaymentPayload,
  WorkspaceTabKey,
} from '../../../data/models';
import {
  BzIconComponent,
  DualProgressBarComponent,
  EmptyStateComponent,
  StatusBadgeComponent,
} from '../../../shared/components';
import { WorkspaceClaimsTabComponent } from './tabs/workspace-claims-tab.component';
import { WorkspaceCostingTabComponent } from './tabs/workspace-costing-tab.component';
import { WorkspaceDecisionsTabComponent } from './tabs/workspace-decisions-tab.component';
import { WorkspaceDocumentsTabComponent } from './tabs/workspace-documents-tab.component';
import { WorkspaceHandoverTabComponent } from './tabs/workspace-handover-tab.component';
import { WorkspaceMilestonesTabComponent } from './tabs/workspace-milestones-tab.component';
import { WorkspaceOverviewTabComponent } from './tabs/workspace-overview-tab.component';
import { WorkspaceProcurementTabComponent } from './tabs/workspace-procurement-tab.component';
import { WorkspaceVariationsTabComponent } from './tabs/workspace-variations-tab.component';

interface WorkspaceTabDef {
  readonly key: WorkspaceTabKey;
  readonly label: string;
  readonly pmOnly: boolean;
}

const WORKSPACE_TABS: readonly WorkspaceTabDef[] = [
  { key: 'overview', label: 'Overview & Logs', pmOnly: false },
  { key: 'milestones', label: 'Milestones & Progress', pmOnly: false },
  { key: 'procurement', label: 'Procurement', pmOnly: false },
  { key: 'costing', label: 'Internal Costing', pmOnly: true },
  { key: 'decisions', label: 'Finish Decisions', pmOnly: true },
  { key: 'claims', label: 'Claims & Payments', pmOnly: true },
  { key: 'variations', label: 'Variations', pmOnly: true },
  { key: 'documents', label: 'Documents & Drawings', pmOnly: false },
  { key: 'handover', label: 'Handover & Closeout', pmOnly: false },
];

@Component({
  selector: 'app-project-workspace',
  standalone: true,
  imports: [
    DecimalPipe,
    RouterLink,
    BzIconComponent,
    StatusBadgeComponent,
    DualProgressBarComponent,
    EmptyStateComponent,
    WorkspaceOverviewTabComponent,
    WorkspaceMilestonesTabComponent,
    WorkspaceProcurementTabComponent,
    WorkspaceCostingTabComponent,
    WorkspaceDecisionsTabComponent,
    WorkspaceClaimsTabComponent,
    WorkspaceVariationsTabComponent,
    WorkspaceDocumentsTabComponent,
    WorkspaceHandoverTabComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './project-workspace.component.html',
  styleUrl: './project-workspace.component.scss',
})
export class ProjectWorkspaceComponent implements OnInit {
  private readonly workspaceService = inject(ProjectWorkspaceService);
  private readonly session = inject(AuthSessionService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly projectId = input<string>('');
  readonly tab = input<string>('overview');

  readonly loading = signal<boolean>(true);
  readonly busy = signal<boolean>(false);
  readonly bundle = signal<ProjectWorkspaceBundle | null>(null);
  readonly activeTab = signal<WorkspaceTabKey>('overview');

  readonly isPm = this.session.isPm;

  readonly visibleTabs = computed(() =>
    WORKSPACE_TABS.filter((item) => (item.pmOnly ? this.isPm() : true)),
  );

  constructor() {
    effect(() => {
      const normalized = this.normalizeTab(this.tab());
      this.activeTab.set(normalized);
    });

    effect(() => {
      const id = this.projectId();
      if (id) {
        this.loadWorkspace(id);
      }
    });
  }

  ngOnInit(): void {
    const id = this.projectId();
    if (id && !this.bundle()) {
      this.loadWorkspace(id);
    }
  }

  selectTab(tabKey: WorkspaceTabKey): void {
    this.activeTab.set(tabKey);
    void this.router.navigate([], {
      queryParams: { tab: tabKey },
      queryParamsHandling: 'merge',
    });
  }

  onCreateTask(payload: CreateTaskPayload): void {
    const id = this.projectId();
    if (!id) return;
    this.runAction(() =>
      this.workspaceService.createTask(id, payload).subscribe({
        next: () => {
          this.toast.success('Field task created and assigned.');
          this.refreshWorkspace(id);
        },
        error: (err) => this.toast.error(err?.message || 'Unable to create task.'),
      }),
    );
  }

  onPublishTask(taskId: string): void {
    const id = this.projectId();
    if (!id) return;
    this.runAction(() =>
      this.workspaceService.publishTaskToOwner(id, taskId).subscribe({
        next: () => {
          this.toast.success('Task evidence published to Owner Mobile App.');
          this.refreshWorkspace(id);
        },
        error: (err) => this.toast.error(err?.message || 'Unable to publish task.'),
      }),
    );
  }

  onSubmitMilestone(milestoneId: string): void {
    const id = this.projectId();
    if (!id) return;
    this.runAction(() =>
      this.workspaceService.submitMilestoneForAcceptance(id, milestoneId).subscribe({
        next: () => {
          this.toast.success('Milestone submitted for Owner quality sign-off.');
          this.refreshWorkspace(id);
        },
        error: (err) => this.toast.error(err?.message || 'Unable to submit milestone.'),
      }),
    );
  }

  onReviewDailyReport(event: { reportId: string; payload: ReviewDailyReportPayload }): void {
    const id = this.projectId();
    if (!id) return;
    this.runAction(() =>
      this.workspaceService.reviewDailyReport(id, event.reportId, event.payload).subscribe({
        next: (rep) => {
          this.toast.success(
            rep.status === 'Published'
              ? 'Daily site report published to Owner timeline.'
              : 'Daily site report returned to Site Supervisor.',
          );
          this.refreshWorkspace(id);
        },
        error: (err) => this.toast.error(err?.message || 'Unable to review daily report.'),
      }),
    );
  }

  onCreateClaim(payload: CreateClaimPayload): void {
    const id = this.projectId();
    if (!id) return;
    this.runAction(() =>
      this.workspaceService.createClaim(id, payload).subscribe({
        next: () => {
          this.toast.success('Draft milestone claim saved.');
          this.refreshWorkspace(id);
        },
        error: (err) => this.toast.error(err?.message || 'Unable to create draft claim.'),
      }),
    );
  }

  onSubmitClaim(claimId: string): void {
    const id = this.projectId();
    if (!id) return;
    this.runAction(() =>
      this.workspaceService.submitClaim(id, claimId).subscribe({
        next: () => {
          this.toast.success('Claim submitted to Owner for review.');
          this.refreshWorkspace(id);
        },
        error: (err) => this.toast.error(err?.message || 'Unable to submit claim.'),
      }),
    );
  }

  onVerifyPayment(event: { claimId: string; payload: VerifyExternalPaymentPayload }): void {
    const id = this.projectId();
    if (!id) return;
    this.runAction(() =>
      this.workspaceService.verifyExternalPayment(id, event.claimId, event.payload).subscribe({
        next: (claim) => {
          this.toast.success(
            claim.status === 'PaymentVerified'
              ? `Bank receipt verified. Official receipt ${claim.receiptNumber} issued.`
              : 'Payment discrepancy flagged for resolution.',
          );
          this.refreshWorkspace(id);
        },
        error: (err) => this.toast.error(err?.message || 'Unable to verify payment.'),
      }),
    );
  }

  onProposeVariation(payload: ProposeVariationPayload): void {
    const id = this.projectId();
    if (!id) return;
    this.runAction(() =>
      this.workspaceService.proposeVariation(id, payload).subscribe({
        next: () => {
          this.toast.success('Assessed variation created.');
          this.refreshWorkspace(id);
        },
        error: (err) => this.toast.error(err?.message || 'Unable to create variation.'),
      }),
    );
  }

  onSubmitVariationToOwner(variationId: string): void {
    const id = this.projectId();
    if (!id) return;
    this.runAction(() =>
      this.workspaceService.submitVariationToOwner(id, variationId).subscribe({
        next: () => {
          this.toast.success('Variation submitted to Owner App for formal approval.');
          this.refreshWorkspace(id);
        },
        error: (err) => this.toast.error(err?.message || 'Unable to submit variation.'),
      }),
    );
  }

  onUploadRevision(payload: UploadDocumentRevisionPayload): void {
    const id = this.projectId();
    if (!id) return;
    this.runAction(() =>
      this.workspaceService.uploadDocumentRevision(id, payload).subscribe({
        next: () => {
          this.toast.success('Controlled document revision appended.');
          this.refreshWorkspace(id);
        },
        error: (err) => this.toast.error(err?.message || 'Unable to upload revision.'),
      }),
    );
  }

  onTechCheck(event: { docId: string; revId: string }): void {
    const id = this.projectId();
    if (!id) return;
    this.runAction(() =>
      this.workspaceService.techCheckRevision(id, event.docId, event.revId).subscribe({
        next: () => {
          this.toast.success('Technical review check recorded.');
          this.refreshWorkspace(id);
        },
        error: (err) => this.toast.error(err?.message || 'Unable to record tech check.'),
      }),
    );
  }

  onPublishRevision(event: { docId: string; revId: string }): void {
    const id = this.projectId();
    if (!id) return;
    this.runAction(() =>
      this.workspaceService.publishRevisionToOwner(id, event.docId, event.revId).subscribe({
        next: () => {
          this.toast.success('Drawing revision published to Owner Mobile App.');
          this.refreshWorkspace(id);
        },
        error: (err) => this.toast.error(err?.message || 'Unable to publish revision.'),
      }),
    );
  }

  onWithdrawRevision(event: { docId: string; revId: string }): void {
    const id = this.projectId();
    if (!id) return;
    this.runAction(() =>
      this.workspaceService.withdrawRevision(id, event.docId, event.revId).subscribe({
        next: () => {
          this.toast.info('Revision withdrawn from Owner view.');
          this.refreshWorkspace(id);
        },
        error: (err) => this.toast.error(err?.message || 'Unable to withdraw revision.'),
      }),
    );
  }

  onAddDocComment(event: { docId: string; payload: AddDocumentCommentPayload }): void {
    const id = this.projectId();
    if (!id) return;
    this.runAction(() =>
      this.workspaceService.addDocumentComment(id, event.docId, event.payload).subscribe({
        next: () => {
          this.toast.success('Document note added.');
          this.refreshWorkspace(id);
        },
        error: (err) => this.toast.error(err?.message || 'Unable to add note.'),
      }),
    );
  }

  onToggleHandoverChecklist(itemLabel: string): void {
    const id = this.projectId();
    if (!id) return;
    this.runAction(() =>
      this.workspaceService.toggleHandoverChecklist(id, itemLabel).subscribe({
        next: () => this.refreshWorkspace(id),
        error: (err) => this.toast.error(err?.message || 'Unable to update checklist.'),
      }),
    );
  }

  onPublishHandover(payload: PublishHandoverPayload): void {
    const id = this.projectId();
    if (!id) return;
    this.runAction(() =>
      this.workspaceService.publishHandover(id, payload).subscribe({
        next: () => {
          this.toast.success('Digital handover package published to Owner App.');
          this.refreshWorkspace(id);
        },
        error: (err) => this.toast.error(err?.message || 'Unable to publish handover.'),
      }),
    );
  }

  onPostChat(payload: PostProjectChatPayload): void {
    const id = this.projectId();
    if (!id) return;
    this.runAction(() =>
      this.workspaceService.postChatMessage(id, payload).subscribe({
        next: () => this.refreshWorkspace(id),
        error: (err) => this.toast.error(err?.message || 'Unable to send message.'),
      }),
    );
  }

  private loadWorkspace(projectId: string): void {
    this.loading.set(true);
    this.workspaceService.getWorkspace(projectId).subscribe({
      next: (data) => {
        this.bundle.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.toast.error(err?.message || 'Unable to load project workspace.');
      },
    });
  }

  private refreshWorkspace(projectId: string): void {
    this.workspaceService.getWorkspace(projectId).subscribe({
      next: (data) => {
        this.bundle.set(data);
        this.busy.set(false);
      },
      error: () => {
        this.busy.set(false);
      },
    });
  }

  private runAction(fn: () => void): void {
    this.busy.set(true);
    fn();
  }

  private normalizeTab(raw: string | undefined): WorkspaceTabKey {
    const value = (raw ?? 'overview').toLowerCase();
    let candidate: WorkspaceTabKey = 'overview';
    if (value === 'milestones' || value === 'siteops' || value === 'progress') {
      candidate = 'milestones';
    } else if (value === 'procurement' || value === 'materials' || value === 'vendors') {
      candidate = 'procurement';
    } else if (value === 'costing' || value === 'cost-plan' || value === 'expenses') {
      candidate = 'costing';
    } else if (value === 'decisions' || value === 'finishes') {
      candidate = 'decisions';
    } else if (value === 'claims' || value === 'finance') {
      candidate = 'claims';
    } else if (value === 'variations') {
      candidate = 'variations';
    } else if (value === 'documents' || value === 'drawings') {
      candidate = 'documents';
    } else if (value === 'handover' || value === 'quality') {
      candidate = 'handover';
    }

    if (
      !this.isPm() &&
      (candidate === 'claims' ||
        candidate === 'variations' ||
        candidate === 'costing' ||
        candidate === 'decisions')
    ) {
      return 'overview';
    }
    return candidate;
  }
}
