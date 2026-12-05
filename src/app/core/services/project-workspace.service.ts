import { Observable } from 'rxjs';
import type {
  AddDocumentCommentPayload,
  Agreement,
  ChatMessage,
  CreateClaimPayload,
  CreateTaskPayload,
  DailySiteReport,
  DigitalHandover,
  Milestone,
  MilestoneClaim,
  PostProjectChatPayload,
  ProjectDocument,
  ProjectTask,
  ProjectWorkspaceBundle,
  ProposeVariationPayload,
  PublishHandoverPayload,
  ReviewDailyReportPayload,
  UploadDocumentRevisionPayload,
  VariationRequest,
  VerifyExternalPaymentPayload,
} from '../../data/models';

export interface CreateMilestonePayload {
  readonly title: string;
  readonly description?: string;
  readonly sequenceOrder?: number;
  readonly weightPercentage: number;
  readonly targetDate: string;
  readonly plannedAmountLkr: number;
}

export interface UpdateMilestoneProgressPayload {
  readonly progressPercentage: number;
  readonly status?: string;
  readonly revisedTargetDate?: string;
  readonly progressNotes?: string;
}

export interface EstimateVariationPayload {
  readonly costImpactLkr: number;
  readonly daysImpact: number;
  readonly lineItems?: readonly { description: string; costDeltaLkr: number }[];
}

/**
 * Injectable service contract for the Contractor Project Workspace (`CON-SCR-017..024`).
 */
export abstract class ProjectWorkspaceService {
  abstract getWorkspace(projectId: string): Observable<ProjectWorkspaceBundle>;

  abstract createTask(projectId: string, payload: CreateTaskPayload): Observable<ProjectTask>;
  abstract publishTaskToOwner(projectId: string, taskId: string): Observable<ProjectTask>;
  abstract createMilestone(
    projectId: string,
    payload: CreateMilestonePayload,
  ): Observable<Milestone>;
  abstract updateMilestoneProgress(
    projectId: string,
    milestoneId: string,
    payload: UpdateMilestoneProgressPayload,
  ): Observable<Milestone>;
  abstract submitMilestoneForAcceptance(
    projectId: string,
    milestoneId: string,
  ): Observable<Milestone>;

  abstract signAgreement(agreementId: string, signatoryName: string): Observable<Agreement>;
  abstract returnAgreementForAmendment(
    agreementId: string,
    reason: string,
  ): Observable<Agreement>;

  abstract reviewDailyReport(
    projectId: string,
    reportId: string,
    payload: ReviewDailyReportPayload,
  ): Observable<DailySiteReport>;

  abstract createClaim(projectId: string, payload: CreateClaimPayload): Observable<MilestoneClaim>;
  abstract submitClaim(projectId: string, claimId: string): Observable<MilestoneClaim>;
  abstract verifyExternalPayment(
    projectId: string,
    claimId: string,
    payload: VerifyExternalPaymentPayload,
  ): Observable<MilestoneClaim>;
  abstract disputeClaim(
    projectId: string,
    claimId: string,
    disputeReason: string,
    paymentEventId?: string,
  ): Observable<MilestoneClaim>;

  abstract proposeVariation(
    projectId: string,
    payload: ProposeVariationPayload,
  ): Observable<VariationRequest>;
  abstract estimateVariation(
    projectId: string,
    variationId: string,
    payload: EstimateVariationPayload,
  ): Observable<VariationRequest>;
  abstract approveVariation(
    projectId: string,
    variationId: string,
  ): Observable<VariationRequest>;
  abstract rejectVariation(
    projectId: string,
    variationId: string,
    rejectionReason: string,
  ): Observable<VariationRequest>;
  abstract submitVariationToOwner(
    projectId: string,
    variationId: string,
  ): Observable<VariationRequest>;

  abstract uploadDocumentRevision(
    projectId: string,
    payload: UploadDocumentRevisionPayload,
  ): Observable<ProjectDocument>;
  abstract techCheckRevision(
    projectId: string,
    docId: string,
    revId: string,
  ): Observable<ProjectDocument>;
  abstract publishRevisionToOwner(
    projectId: string,
    docId: string,
    revId: string,
  ): Observable<ProjectDocument>;
  abstract withdrawRevision(
    projectId: string,
    docId: string,
    revId: string,
  ): Observable<ProjectDocument>;
  abstract addDocumentComment(
    projectId: string,
    docId: string,
    payload: AddDocumentCommentPayload,
  ): Observable<ProjectDocument>;

  abstract toggleHandoverChecklist(
    projectId: string,
    itemLabel: string,
  ): Observable<DigitalHandover>;
  abstract publishHandover(
    projectId: string,
    payload: PublishHandoverPayload,
  ): Observable<DigitalHandover>;

  abstract postChatMessage(
    projectId: string,
    payload: PostProjectChatPayload,
  ): Observable<ChatMessage>;
}
