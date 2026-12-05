import { Observable } from 'rxjs';
import type {
  AddDocumentCommentPayload,
  ChatMessage,
  CommandReceipt,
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

/**
 * Injectable service contract for the Contractor Project Workspace (`CON-SCR-017..024`).
 * Swap `ProjectWorkspaceStubService` for an `HttpClient` implementation in `app.config.ts`.
 */
export abstract class ProjectWorkspaceService {
  abstract getWorkspace(projectId: string): Observable<ProjectWorkspaceBundle>;

  abstract createTask(projectId: string, payload: CreateTaskPayload): Observable<ProjectTask>;
  abstract publishTaskToOwner(projectId: string, taskId: string): Observable<ProjectTask>;
  abstract submitMilestoneForAcceptance(
    projectId: string,
    milestoneId: string,
  ): Observable<Milestone>;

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

  abstract proposeVariation(
    projectId: string,
    payload: ProposeVariationPayload,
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
