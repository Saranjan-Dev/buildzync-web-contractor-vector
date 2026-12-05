import { Injectable, inject } from '@angular/core';
import { Observable, delay, of, throwError } from 'rxjs';
import type {
  AddDocumentCommentPayload,
  Agreement,
  ChatMessage,
  ContractorCostPlanLine,
  CreateClaimPayload,
  CreateTaskPayload,
  DailySiteReport,
  DigitalHandover,
  ExternalPaymentRecord,
  Milestone,
  MilestoneClaim,
  PostProjectChatPayload,
  Project,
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
import { ApiError } from '../http/api-error';
import { AuthSessionService } from './auth-session.service';
import { ProjectWorkspaceService } from './project-workspace.service';

const STUB_DELAY_MS = 180;

/**
 * Temporary swappable stub implementation of `ProjectWorkspaceService`.
 * Maintains per-project mutable state across Commercial & Execution tabs.
 */
@Injectable()
export class ProjectWorkspaceStubService extends ProjectWorkspaceService {
  private readonly session = inject(AuthSessionService);
  private readonly bundles = new Map<string, ProjectWorkspaceBundle>();

  constructor() {
    super();
    this.seedWorkspaces();
  }

  override getWorkspace(projectId: string): Observable<ProjectWorkspaceBundle> {
    const bundle = this.bundles.get(projectId) ?? this.createDefaultBundle(projectId);
    this.bundles.set(projectId, bundle);
    return of(bundle).pipe(delay(STUB_DELAY_MS));
  }

  override createTask(projectId: string, payload: CreateTaskPayload): Observable<ProjectTask> {
    const bundle = this.requireBundle(projectId);
    if (!payload.title.trim()) {
      return this.validationError('Task title is required.');
    }

    const created: ProjectTask = {
      id: `tsk_${Date.now()}`,
      projectId,
      milestoneId: payload.milestoneId,
      title: payload.title.trim(),
      assignedStaffUserId: 'usr_sup_01',
      assignedStaffName: payload.assignedStaffName.trim() || 'Ruwan Jayawardena',
      priority: payload.priority,
      dueDate: payload.dueDate || '2026-12-20',
      status: 'InProgress',
      completionNotes: '',
      evidencePhotoUrls: [],
      defects: [],
    };

    this.updateBundle(projectId, {
      ...bundle,
      tasks: [created, ...bundle.tasks],
    });
    return of(created).pipe(delay(STUB_DELAY_MS));
  }

  override publishTaskToOwner(projectId: string, taskId: string): Observable<ProjectTask> {
    const bundle = this.requireBundle(projectId);
    const existing = bundle.tasks.find((t) => t.id === taskId);
    if (!existing) {
      return this.notFoundError('Task not found.');
    }

    const updated: ProjectTask = { ...existing, status: 'PublishedToOwner' };
    const tasks = bundle.tasks.map((task) => (task.id === taskId ? updated : task));

    this.updateBundle(projectId, { ...bundle, tasks });
    return of(updated).pipe(delay(STUB_DELAY_MS));
  }

  override submitMilestoneForAcceptance(
    projectId: string,
    milestoneId: string,
  ): Observable<Milestone> {
    const bundle = this.requireBundle(projectId);
    const existing = bundle.milestones.find((m) => m.id === milestoneId);
    if (!existing) {
      return this.notFoundError('Milestone not found.');
    }

    const updated: Milestone = {
      ...existing,
      status: 'SubmittedForAcceptance',
      reportedProgressPercent: 100,
      isPublishedToOwner: true,
    };
    const milestones = bundle.milestones.map((ms) => (ms.id === milestoneId ? updated : ms));

    this.updateBundle(projectId, { ...bundle, milestones });
    return of(updated).pipe(delay(STUB_DELAY_MS));
  }

  override reviewDailyReport(
    projectId: string,
    reportId: string,
    payload: ReviewDailyReportPayload,
  ): Observable<DailySiteReport> {
    const bundle = this.requireBundle(projectId);
    const existing = bundle.dailyReports.find((r) => r.id === reportId);
    if (!existing) {
      return this.notFoundError('Daily report not found.');
    }

    const nowIso = new Date().toISOString();
    const updated: DailySiteReport = {
      ...existing,
      status: payload.decision === 'Publish' ? 'Published' : 'Returned',
      pmReviewNote: payload.pmReviewNote.trim() || null,
      publishedAt: payload.decision === 'Publish' ? nowIso : null,
    };
    const dailyReports = bundle.dailyReports.map((rep) => (rep.id === reportId ? updated : rep));

    this.updateBundle(projectId, { ...bundle, dailyReports });
    return of(updated).pipe(delay(STUB_DELAY_MS));
  }

  override createClaim(projectId: string, payload: CreateClaimPayload): Observable<MilestoneClaim> {
    const bundle = this.requireBundle(projectId);
    const ms = bundle.milestones.find((m) => m.id === payload.milestoneId);
    const total =
      Math.max(0, payload.plannedBaseCostLkr) +
      Math.max(0, payload.variationExtraCostLkr) +
      Math.max(0, payload.unforeseenExtraCostLkr);

    if (total <= 0) {
      return this.validationError('Claim amount must be greater than LKR 0.');
    }

    const created: MilestoneClaim = {
      id: `clm_${Date.now()}`,
      projectId,
      milestoneId: payload.milestoneId,
      milestoneTitle: ms?.title ?? 'Progress Milestone',
      claimCategory: payload.claimCategory,
      claimAmountLkr: total,
      plannedBaseCostLkr: payload.plannedBaseCostLkr,
      variationExtraCostLkr: payload.variationExtraCostLkr,
      unforeseenExtraCostLkr: payload.unforeseenExtraCostLkr,
      extraCostReason: payload.extraCostReason,
      supportingEvidenceTitle:
        payload.supportingEvidenceTitle.trim() || 'Milestone Completion & QS Summary',
      evidenceFiles: ['claim-valuation-summary.pdf'],
      status: 'Draft',
      receiptNumber: null,
      submittedAt: new Date().toISOString(),
    };

    this.updateBundle(projectId, {
      ...bundle,
      claims: [created, ...bundle.claims],
    });
    return of(created).pipe(delay(STUB_DELAY_MS));
  }

  override submitClaim(projectId: string, claimId: string): Observable<MilestoneClaim> {
    const bundle = this.requireBundle(projectId);
    const existing = bundle.claims.find((c) => c.id === claimId);
    if (!existing) {
      return this.notFoundError('Claim not found.');
    }

    const updated: MilestoneClaim = {
      ...existing,
      status: 'Submitted',
      submittedAt: new Date().toISOString(),
    };
    const claims = bundle.claims.map((claim) => (claim.id === claimId ? updated : claim));

    this.updateBundle(projectId, { ...bundle, claims });
    return of(updated).pipe(delay(STUB_DELAY_MS));
  }

  override verifyExternalPayment(
    projectId: string,
    claimId: string,
    payload: VerifyExternalPaymentPayload,
  ): Observable<MilestoneClaim> {
    const bundle = this.requireBundle(projectId);
    const existing = bundle.claims.find((c) => c.id === claimId);
    if (!existing) {
      return this.notFoundError('Claim not found.');
    }

    const nowIso = new Date().toISOString();
    const updated: MilestoneClaim = {
      ...existing,
      status: payload.isDiscrepancy ? 'Disputed' : 'PaymentVerified',
      receiptNumber: payload.isDiscrepancy ? null : payload.receiptNumber.trim(),
      ownerDecisionNotes: payload.isDiscrepancy
        ? payload.disputeNotes?.trim() || 'Bank credit discrepancy flagged by PM.'
        : `Verified external bank receipt (${payload.receiptNumber.trim()}).`,
    };
    const claims = bundle.claims.map((claim) => (claim.id === claimId ? updated : claim));

    const externalPayments = bundle.externalPayments.map((payment) =>
      payment.claimId === claimId
        ? {
            ...payment,
            amountAcknowledgedLkr: payload.amountAcknowledgedLkr,
            acknowledgedAt: nowIso,
            contractorAcknowledged: !payload.isDiscrepancy,
            isDiscrepancy: payload.isDiscrepancy,
            disputeNotes: payload.disputeNotes,
          }
        : payment,
    );

    this.updateBundle(projectId, { ...bundle, claims, externalPayments });
    return of(updated).pipe(delay(STUB_DELAY_MS));
  }

  override proposeVariation(
    projectId: string,
    payload: ProposeVariationPayload,
  ): Observable<VariationRequest> {
    const bundle = this.requireBundle(projectId);
    if (!payload.title.trim() || !payload.reason.trim()) {
      return this.validationError('Variation title and technical reason are required.');
    }

    const lineItems =
      payload.lineItems.length > 0
        ? payload.lineItems.map((item, idx) => ({
            id: `vli_${Date.now()}_${idx}`,
            description: item.description,
            costDeltaLkr: item.costDeltaLkr,
          }))
        : [
            {
              id: `vli_${Date.now()}_0`,
              description: payload.title.trim(),
              costDeltaLkr: payload.costImpactLkr,
            },
          ];

    const created: VariationRequest = {
      id: `var_${Date.now()}`,
      projectId,
      title: payload.title.trim(),
      reason: payload.reason.trim(),
      costImpactLkr: payload.costImpactLkr,
      daysImpact: payload.daysImpact,
      status: 'Assessed',
      appliedToContract: false,
      lineItems,
      submittedAt: new Date().toISOString(),
    };

    this.updateBundle(projectId, {
      ...bundle,
      variations: [created, ...bundle.variations],
    });
    return of(created).pipe(delay(STUB_DELAY_MS));
  }

  override submitVariationToOwner(
    projectId: string,
    variationId: string,
  ): Observable<VariationRequest> {
    const bundle = this.requireBundle(projectId);
    const existing = bundle.variations.find((v) => v.id === variationId);
    if (!existing) {
      return this.notFoundError('Variation not found.');
    }

    const updated: VariationRequest = {
      ...existing,
      status: 'PendingOwnerApproval',
      submittedAt: new Date().toISOString(),
    };
    const variations = bundle.variations.map((v) => (v.id === variationId ? updated : v));

    this.updateBundle(projectId, { ...bundle, variations });
    return of(updated).pipe(delay(STUB_DELAY_MS));
  }

  override uploadDocumentRevision(
    projectId: string,
    payload: UploadDocumentRevisionPayload,
  ): Observable<ProjectDocument> {
    const bundle = this.requireBundle(projectId);
    if (!payload.title.trim() || !payload.fileName.trim()) {
      return this.validationError('Document title and file are required.');
    }

    const uploaderName = this.session.currentUser()?.fullName || 'Contractor PM';
    const nowIso = new Date().toISOString();
    const newRev = {
      id: `rev_${Date.now()}`,
      revision: payload.revision.trim() || 'v1.0',
      fileName: payload.fileName.trim(),
      fileUrl: `/assets/stub-docs/${payload.fileName.trim()}`,
      uploadedByName: uploaderName,
      uploadedAt: nowIso,
      techReviewerName: null,
      techReviewDate: null,
      techReviewOutcome: null,
      isPublishedToOwner: false,
      isSuperseded: false,
      isWithdrawn: false,
      requiresAcknowledgement: payload.requiresAcknowledgement,
      isAcknowledgedByOwner: false,
      acknowledgedAt: null,
    };

    const existing = payload.existingDocumentId
      ? bundle.documents.find((d) => d.id === payload.existingDocumentId)
      : bundle.documents.find(
          (d) => d.title.toLowerCase() === payload.title.trim().toLowerCase(),
        );

    let resultDoc: ProjectDocument;
    let documents: readonly ProjectDocument[];

    if (existing) {
      resultDoc = {
        ...existing,
        revisions: [
          newRev,
          ...existing.revisions.map((r) => ({ ...r, isSuperseded: true })),
        ],
      };
      documents = bundle.documents.map((d) => (d.id === existing.id ? resultDoc : d));
    } else {
      resultDoc = {
        id: `doc_${Date.now()}`,
        projectId,
        title: payload.title.trim(),
        category: payload.category,
        revisions: [newRev],
        comments: [],
      };
      documents = [resultDoc, ...bundle.documents];
    }

    this.updateBundle(projectId, { ...bundle, documents });
    return of(resultDoc).pipe(delay(STUB_DELAY_MS));
  }

  override techCheckRevision(
    projectId: string,
    docId: string,
    revId: string,
  ): Observable<ProjectDocument> {
    const bundle = this.requireBundle(projectId);
    const existing = bundle.documents.find((d) => d.id === docId);
    if (!existing) {
      return this.notFoundError('Document not found.');
    }

    const reviewer = this.session.currentUser()?.fullName || 'Site Engineer';
    const nowIso = new Date().toISOString();
    const updatedDoc: ProjectDocument = {
      ...existing,
      revisions: existing.revisions.map((rev) =>
        rev.id === revId
          ? {
              ...rev,
              techReviewerName: reviewer,
              techReviewDate: nowIso,
              techReviewOutcome: 'TechChecked',
            }
          : rev,
      ),
    };
    const documents = bundle.documents.map((doc) => (doc.id === docId ? updatedDoc : doc));

    this.updateBundle(projectId, { ...bundle, documents });
    return of(updatedDoc).pipe(delay(STUB_DELAY_MS));
  }

  override publishRevisionToOwner(
    projectId: string,
    docId: string,
    revId: string,
  ): Observable<ProjectDocument> {
    const bundle = this.requireBundle(projectId);
    const existing = bundle.documents.find((d) => d.id === docId);
    if (!existing) {
      return this.notFoundError('Document not found.');
    }

    const updatedDoc: ProjectDocument = {
      ...existing,
      revisions: existing.revisions.map((rev) =>
        rev.id === revId ? { ...rev, isPublishedToOwner: true, isWithdrawn: false } : rev,
      ),
    };
    const documents = bundle.documents.map((doc) => (doc.id === docId ? updatedDoc : doc));

    this.updateBundle(projectId, { ...bundle, documents });
    return of(updatedDoc).pipe(delay(STUB_DELAY_MS));
  }

  override withdrawRevision(
    projectId: string,
    docId: string,
    revId: string,
  ): Observable<ProjectDocument> {
    const bundle = this.requireBundle(projectId);
    const existing = bundle.documents.find((d) => d.id === docId);
    if (!existing) {
      return this.notFoundError('Document not found.');
    }

    const updatedDoc: ProjectDocument = {
      ...existing,
      revisions: existing.revisions.map((rev) =>
        rev.id === revId ? { ...rev, isPublishedToOwner: false, isWithdrawn: true } : rev,
      ),
    };
    const documents = bundle.documents.map((doc) => (doc.id === docId ? updatedDoc : doc));

    this.updateBundle(projectId, { ...bundle, documents });
    return of(updatedDoc).pipe(delay(STUB_DELAY_MS));
  }

  override addDocumentComment(
    projectId: string,
    docId: string,
    payload: AddDocumentCommentPayload,
  ): Observable<ProjectDocument> {
    const bundle = this.requireBundle(projectId);
    if (!payload.text.trim()) {
      return this.validationError('Comment cannot be empty.');
    }

    const existing = bundle.documents.find((d) => d.id === docId);
    if (!existing) {
      return this.notFoundError('Document not found.');
    }

    const user = this.session.currentUser();
    const updatedDoc: ProjectDocument = {
      ...existing,
      comments: [
        ...existing.comments,
        {
          id: `dcm_${Date.now()}`,
          authorRole: user?.accountCategory ?? 'ContractorPM',
          authorName: user?.fullName ?? 'Contractor PM',
          text: payload.text.trim(),
          timestamp: new Date().toISOString(),
        },
      ],
    };
    const documents = bundle.documents.map((doc) => (doc.id === docId ? updatedDoc : doc));

    this.updateBundle(projectId, { ...bundle, documents });
    return of(updatedDoc).pipe(delay(STUB_DELAY_MS));
  }

  override toggleHandoverChecklist(
    projectId: string,
    itemLabel: string,
  ): Observable<DigitalHandover> {
    const bundle = this.requireBundle(projectId);
    const current = bundle.handover;
    if (!current) {
      return this.notFoundError('Digital handover record not initialized.');
    }

    const exists = current.completedChecklist.includes(itemLabel);
    const completedChecklist = exists
      ? current.completedChecklist.filter((item) => item !== itemLabel)
      : [...current.completedChecklist, itemLabel];

    const updated: DigitalHandover = {
      ...current,
      completedChecklist,
    };

    this.updateBundle(projectId, { ...bundle, handover: updated });
    return of(updated).pipe(delay(120));
  }

  override publishHandover(
    projectId: string,
    payload: PublishHandoverPayload,
  ): Observable<DigitalHandover> {
    const bundle = this.requireBundle(projectId);
    const current = bundle.handover;
    if (!current) {
      return this.notFoundError('Digital handover record not initialized.');
    }

    if (current.completedChecklist.length < current.checklistItems.length) {
      return this.validationError(
        'Complete all required closeout checklist items before publishing handover to the Owner.',
      );
    }

    const updated: DigitalHandover = {
      ...current,
      version: payload.version.trim() || current.version,
      status: 'Submitted',
      submissionDate: new Date().toISOString(),
      returnReason: null,
    };

    this.updateBundle(projectId, { ...bundle, handover: updated });
    return of(updated).pipe(delay(STUB_DELAY_MS));
  }

  override postChatMessage(
    projectId: string,
    payload: PostProjectChatPayload,
  ): Observable<ChatMessage> {
    const bundle = this.requireBundle(projectId);
    if (!payload.text.trim()) {
      return this.validationError('Message text is required.');
    }

    const user = this.session.currentUser();
    const message: ChatMessage = {
      id: `msg_${Date.now()}`,
      projectId,
      channel: payload.channel,
      senderName: user?.fullName ?? 'Contractor PM',
      senderRole: user?.accountCategory ?? 'ContractorPM',
      text: payload.text.trim(),
      attachmentName: payload.attachmentName?.trim() || undefined,
      timestamp: new Date().toISOString(),
    };

    this.updateBundle(projectId, {
      ...bundle,
      chatMessages: [...bundle.chatMessages, message],
    });
    return of(message).pipe(delay(140));
  }

  private requireBundle(projectId: string): ProjectWorkspaceBundle {
    const found = this.bundles.get(projectId);
    if (found) return found;
    const created = this.createDefaultBundle(projectId);
    this.bundles.set(projectId, created);
    return created;
  }

  private updateBundle(projectId: string, next: ProjectWorkspaceBundle): void {
    this.bundles.set(projectId, next);
  }

  private validationError(detail: string): Observable<never> {
    return throwError(
      () =>
        new ApiError(detail, 400, {
          title: 'Validation Error',
          status: 400,
          detail,
        }),
    );
  }

  private notFoundError(detail: string): Observable<never> {
    return throwError(
      () =>
        new ApiError(detail, 404, {
          title: 'Record Not Found',
          status: 404,
          detail,
        }),
    );
  }

  private seedWorkspaces(): void {
    const kandyProject: Project = {
      id: 'prj_kandy_villa_01',
      title: 'Richmond Hill Courtyard Residence',
      category: 'Residential',
      district: 'Kandy',
      privateSiteAddress: 'No. 42, Richmond Hill Road, Kandy',
      unlockedSiteAddress: 'No. 42, Richmond Hill Road, Kandy',
      sizeDescription: '3,450 sq.ft · Two-Storey Modern Tropical',
      scopeSummary:
        'Complete turnkey structural, architectural finishes, MEP installations, rainwater harvesting, and boundary wall works.',
      ownerUserId: 'usr_owner_01',
      ownerName: 'Dr. Nalin Wickramasinghe',
      awardedOrgId: 'org_apex_01',
      awardedContractorName: 'BuildZync Contracting Firm',
      originType: 'OwnerOriginated',
      ownerLinked: true,
      ownerBudgetLkr: 44000000,
      isBudgetDisclosed: true,
      originalContractLkr: 42500000,
      approvedContractLkr: 43850000,
      requestedStartDate: '2026-04-10',
      targetCompletionDate: '2027-02-28',
      status: 'Active',
      coverImageUrl: '',
      attachments: [],
      scopeVersion: 2,
      agreementVersion: 1,
      reportedProgressPercent: 68,
      acceptedProgressPercent: 61,
      lastUpdatedAt: '2026-12-03T09:15:00Z',
      createdAt: '2026-03-01T08:00:00Z',
    };

    const kandyAgreement: Agreement = {
      id: 'agr_kandy_01',
      projectId: 'prj_kandy_villa_01',
      quotationId: 'qt_kandy_01',
      version: 1,
      originalAgreedContractLkr: 43850000,
      durationDays: 320,
      status: 'DualConfirmed',
      contractorConfirmedAt: '2026-03-28T10:00:00Z',
      ownerConfirmedAt: '2026-03-29T14:20:00Z',
      returnReason: null,
      documentUrl: '/assets/docs/Agreement_Kandy_v1.pdf',
    };

    const kandyMilestones: Milestone[] = [
      {
        id: 'ms_kandy_1',
        projectId: 'prj_kandy_villa_01',
        sequenceNo: 1,
        title: 'Substructure, Plinth & Retaining Wall',
        plannedStartDate: '2026-04-10',
        plannedEndDate: '2026-06-20',
        weightPercent: 25,
        reportedProgressPercent: 100,
        acceptedProgressPercent: 100,
        status: 'Accepted',
        isPublishedToOwner: true,
      },
      {
        id: 'ms_kandy_2',
        projectId: 'prj_kandy_villa_01',
        sequenceNo: 2,
        title: 'Superstructure RCC Frame & Roof Slab',
        plannedStartDate: '2026-06-22',
        plannedEndDate: '2026-10-15',
        weightPercent: 35,
        reportedProgressPercent: 100,
        acceptedProgressPercent: 100,
        status: 'Accepted',
        isPublishedToOwner: true,
      },
      {
        id: 'ms_kandy_3',
        projectId: 'prj_kandy_villa_01',
        sequenceNo: 3,
        title: 'First-Fix MEP, Plastering & Waterproofing',
        plannedStartDate: '2026-10-18',
        plannedEndDate: '2026-12-30',
        weightPercent: 25,
        reportedProgressPercent: 72,
        acceptedProgressPercent: 48,
        status: 'InProgress',
        isPublishedToOwner: true,
      },
      {
        id: 'ms_kandy_4',
        projectId: 'prj_kandy_villa_01',
        sequenceNo: 4,
        title: 'Teak Joinery, Tiling, Painting & Commissioning',
        plannedStartDate: '2027-01-02',
        plannedEndDate: '2027-02-28',
        weightPercent: 15,
        reportedProgressPercent: 0,
        acceptedProgressPercent: 0,
        status: 'Planned',
        isPublishedToOwner: false,
      },
    ];

    const kandyTasks: ProjectTask[] = [
      {
        id: 'tsk_kandy_01',
        projectId: 'prj_kandy_villa_01',
        milestoneId: 'ms_kandy_3',
        title: 'Master Bathroom Membrane Waterproofing & 48h Ponding Test',
        assignedStaffUserId: 'usr_sup_01',
        assignedStaffName: 'Ruwan Jayawardena',
        priority: 'High',
        dueDate: '2026-12-08',
        status: 'SubmittedForPMReview',
        completionNotes: 'Two coats SikaTop Seal-107 applied; 48-hour ponding test passed with zero seepage.',
        evidencePhotoUrls: ['waterproofing-ponding-01.jpg', 'waterproofing-ponding-02.jpg'],
        defects: [],
      },
      {
        id: 'tsk_kandy_02',
        projectId: 'prj_kandy_villa_01',
        milestoneId: 'ms_kandy_3',
        title: 'Upper Floor Electrical Conduit & DB Chase Cutting',
        assignedStaffUserId: 'usr_sup_01',
        assignedStaffName: 'Ruwan Jayawardena',
        priority: 'Medium',
        dueDate: '2026-12-10',
        status: 'InProgress',
        completionNotes: '85% conduits fixed; awaiting final DB enclosure delivery.',
        evidencePhotoUrls: ['conduit-chase-01.jpg'],
        defects: [],
      },
      {
        id: 'tsk_kandy_03',
        projectId: 'prj_kandy_villa_01',
        milestoneId: 'ms_kandy_3',
        title: 'Courtyard External Plastering & Drip Groove Alignment',
        assignedStaffUserId: 'usr_sup_02',
        assignedStaffName: 'Saman Kumara',
        priority: 'High',
        dueDate: '2026-12-06',
        status: 'PublishedToOwner',
        completionNotes: 'Plaster plumb verified within 2mm tolerance.',
        evidencePhotoUrls: ['courtyard-plaster-01.jpg'],
        defects: [],
      },
    ];

    const kandyReports: DailySiteReport[] = [
      {
        id: 'rep_kandy_01',
        projectId: 'prj_kandy_villa_01',
        reportDate: '2026-12-04',
        weatherSummary: 'Clear morning, light afternoon drizzle (28°C)',
        workSummary:
          'Completed 48h waterproofing ponding inspection on master bathroom slab; continued internal cement plastering along Grid B-D.',
        blockers: 'Awaiting owner selection on courtyard terrazzo sample.',
        photoUrls: ['site-daily-20261204-a.jpg', 'site-daily-20261204-b.jpg'],
        status: 'Submitted',
        submittedByName: 'Ruwan Jayawardena (Site Supervisor)',
        pmReviewNote: null,
        submittedAt: '2026-12-04T17:15:00Z',
        publishedAt: null,
      },
      {
        id: 'rep_kandy_02',
        projectId: 'prj_kandy_villa_01',
        reportDate: '2026-12-03',
        weatherSummary: 'Sunny & dry throughout shift',
        workSummary: 'Pressure tested PPR hot/cold plumbing risers at 6 bar for 4 hours.',
        photoUrls: ['site-daily-20261203.jpg'],
        status: 'Published',
        submittedByName: 'Ruwan Jayawardena (Site Supervisor)',
        pmReviewNote: 'Verified pressure gauge photo; published to Owner timeline.',
        submittedAt: '2026-12-03T17:05:00Z',
        publishedAt: '2026-12-03T18:10:00Z',
      },
    ];

    const kandyClaims: MilestoneClaim[] = [
      {
        id: 'clm_kandy_01',
        projectId: 'prj_kandy_villa_01',
        milestoneId: 'ms_kandy_1',
        milestoneTitle: 'Substructure, Plinth & Retaining Wall',
        claimCategory: 'MilestoneProgress',
        claimAmountLkr: 10625000,
        plannedBaseCostLkr: 10625000,
        variationExtraCostLkr: 0,
        unforeseenExtraCostLkr: 0,
        extraCostReason: null,
        supportingEvidenceTitle: 'Substructure Sign-Off Certificate & Cube Test Report',
        evidenceFiles: ['cube-test-28d.pdf'],
        status: 'PaymentVerified',
        ownerDecisionNotes: 'Bank transfer cleared in full.',
        receiptNumber: 'REC-2026-0041',
        submittedAt: '2026-06-22T09:00:00Z',
      },
      {
        id: 'clm_kandy_02',
        projectId: 'prj_kandy_villa_01',
        milestoneId: 'ms_kandy_2',
        milestoneTitle: 'Superstructure RCC Frame & Roof Slab',
        claimCategory: 'MilestoneProgress',
        claimAmountLkr: 16225000,
        plannedBaseCostLkr: 14875000,
        variationExtraCostLkr: 1350000,
        unforeseenExtraCostLkr: 0,
        extraCostReason: 'Includes approved VO-01 Roof Terrace Cantilever Extension.',
        supportingEvidenceTitle: 'Roof Slab Valuation & Structural Engineer Inspection',
        evidenceFiles: ['roof-slab-valuation.pdf', 'owner-remittance-slip-8841.pdf'],
        status: 'PaidByOwner',
        ownerDecisionNotes: 'Owner uploaded HNB online transfer advice ref #HNB-884120.',
        receiptNumber: null,
        submittedAt: '2026-10-18T11:30:00Z',
      },
    ];

    const kandyPayments: ExternalPaymentRecord[] = [
      {
        id: 'pay_kandy_01',
        projectId: 'prj_kandy_villa_01',
        claimId: 'clm_kandy_01',
        amountSentLkr: 10625000,
        dateSent: '2026-06-25',
        paymentMethod: 'CEFTS Bank Transfer',
        referenceNumber: 'COMB-772109',
        amountAcknowledgedLkr: 10625000,
        acknowledgedAt: '2026-06-26T10:00:00Z',
        contractorAcknowledged: true,
        isDiscrepancy: false,
      },
      {
        id: 'pay_kandy_02',
        projectId: 'prj_kandy_villa_01',
        claimId: 'clm_kandy_02',
        amountSentLkr: 16225000,
        dateSent: '2026-12-03',
        paymentMethod: 'SLIPS Bank Transfer',
        referenceNumber: 'HNB-884120',
        amountAcknowledgedLkr: null,
        acknowledgedAt: null,
        contractorAcknowledged: false,
        isDiscrepancy: false,
      },
    ];

    const kandyVariations: VariationRequest[] = [
      {
        id: 'var_kandy_01',
        projectId: 'prj_kandy_villa_01',
        title: 'VO-01: Upper Courtyard Cantilever Pergola & Rain Louvers',
        reason: 'Owner requested extended shaded overhang along western elevation.',
        costImpactLkr: 1350000,
        daysImpact: 12,
        status: 'Approved',
        appliedToContract: true,
        lineItems: [
          { id: 'vli_1', description: 'Galvanised SHS structural framing & epoxy coat', costDeltaLkr: 820000 },
          { id: 'vli_2', description: 'Treated Lunumidella timber louver blades', costDeltaLkr: 530000 },
        ],
        submittedAt: '2026-08-14T09:00:00Z',
      },
      {
        id: 'var_kandy_02',
        projectId: 'prj_kandy_villa_01',
        title: 'VO-02: Smart Hybrid Solar Inverter & Sub-DB Wiring Upgrade',
        reason: 'Upgrade main distribution board to isolate critical circuits for 8kW hybrid inverter.',
        costImpactLkr: 465000,
        daysImpact: 4,
        status: 'PendingOwnerApproval',
        appliedToContract: false,
        lineItems: [
          { id: 'vli_3', description: 'Automatic transfer switch & surge arrestors', costDeltaLkr: 290000 },
          { id: 'vli_4', description: 'Dedicated 16mm armoured cable run to roof deck', costDeltaLkr: 175000 },
        ],
        submittedAt: '2026-12-01T15:00:00Z',
      },
    ];

    const kandyDocuments: ProjectDocument[] = [
      {
        id: 'doc_kandy_01',
        projectId: 'prj_kandy_villa_01',
        title: 'A-201 Ground & First Floor Architectural Plans',
        category: 'Architectural',
        revisions: [
          {
            id: 'rev_kandy_01_b',
            revision: 'Rev B',
            fileName: 'A-201_RichmondHill_FloorPlans_RevB.pdf',
            fileUrl: '/assets/docs/A-201_RevB.pdf',
            uploadedByName: 'Kasun Perera (PM)',
            uploadedAt: '2026-11-18T10:30:00Z',
            techReviewerName: 'Eng. Tharindu Silva',
            techReviewDate: '2026-11-19T09:00:00Z',
            techReviewOutcome: 'TechChecked',
            isPublishedToOwner: true,
            isSuperseded: false,
            isWithdrawn: false,
            requiresAcknowledgement: true,
            isAcknowledgedByOwner: true,
            acknowledgedAt: '2026-11-20T11:15:00Z',
          },
          {
            id: 'rev_kandy_01_a',
            revision: 'Rev A',
            fileName: 'A-201_RichmondHill_FloorPlans_RevA.pdf',
            fileUrl: '/assets/docs/A-201_RevA.pdf',
            uploadedByName: 'Kasun Perera (PM)',
            uploadedAt: '2026-04-02T09:00:00Z',
            techReviewerName: 'Eng. Tharindu Silva',
            techReviewDate: '2026-04-03T09:00:00Z',
            techReviewOutcome: 'TechChecked',
            isPublishedToOwner: true,
            isSuperseded: true,
            isWithdrawn: false,
            requiresAcknowledgement: false,
            isAcknowledgedByOwner: true,
            acknowledgedAt: '2026-04-04T08:00:00Z',
          },
        ],
        comments: [
          {
            id: 'dcm_1',
            authorRole: 'SiteEngineer',
            authorName: 'Eng. Tharindu Silva',
            text: 'Updated courtyard window sill heights verified against lintel schedule.',
            timestamp: '2026-11-19T09:05:00Z',
          },
        ],
      },
      {
        id: 'doc_kandy_02',
        projectId: 'prj_kandy_villa_01',
        title: 'M-104 Plumbing & Rainwater Harvesting Schematic',
        category: 'MEP',
        revisions: [
          {
            id: 'rev_kandy_02_a',
            revision: 'Rev A',
            fileName: 'M-104_Plumbing_RWH_RevA.pdf',
            fileUrl: '/assets/docs/M-104_RevA.pdf',
            uploadedByName: 'Eng. Tharindu Silva',
            uploadedAt: '2026-11-28T14:00:00Z',
            techReviewerName: null,
            techReviewDate: null,
            techReviewOutcome: null,
            isPublishedToOwner: false,
            isSuperseded: false,
            isWithdrawn: false,
            requiresAcknowledgement: true,
            isAcknowledgedByOwner: false,
            acknowledgedAt: null,
          },
        ],
        comments: [],
      },
    ];

    const kandyHandover: DigitalHandover = {
      id: 'hnd_kandy_01',
      projectId: 'prj_kandy_villa_01',
      version: 'v1.0',
      status: 'Draft',
      submissionDate: null,
      acknowledgedAt: null,
      returnReason: null,
      checklistItems: [
        'As-Built Architectural & Structural Drawings Uploaded',
        'MEP Pressure & Megger Test Certificates Attached',
        'Waterproofing & Termite Treatment Warranties Compiled',
        'All Owner-Flagged Rectification Defects Closed',
        'Keys, Remote Controls & O&M Manuals Catalogued',
      ],
      completedChecklist: [
        'As-Built Architectural & Structural Drawings Uploaded',
        'MEP Pressure & Megger Test Certificates Attached',
      ],
      warrantyDocuments: ['Sika Waterproofing 10-Yr Warranty.pdf', 'Termite Barrier Certificate.pdf'],
      manualDocuments: ['Hybrid Solar Inverter O&M Manual.pdf', 'Rainwater Pump Care Guide.pdf'],
      asBuiltDocuments: ['A-201_RichmondHill_FloorPlans_RevB.pdf'],
      outstandingDefects: [],
    };

    const kandyCostPlan: ContractorCostPlanLine[] = [
      { category: 'Substructure & Civil', internalEstimateLkr: 9800000, actualSpentLkr: 9450000, committedPoLkr: 200000 },
      { category: 'Superstructure & Concrete', internalEstimateLkr: 13200000, actualSpentLkr: 12950000, committedPoLkr: 350000 },
      { category: 'MEP & Solar Provisions', internalEstimateLkr: 6400000, actualSpentLkr: 3820000, committedPoLkr: 1450000 },
      { category: 'Finishes, Joinery & Paint', internalEstimateLkr: 8100000, actualSpentLkr: 1900000, committedPoLkr: 2100000 },
    ];

    const kandyChat: ChatMessage[] = [
      {
        id: 'chat_kandy_1',
        projectId: 'prj_kandy_villa_01',
        channel: 'OwnerContractor',
        senderName: 'Dr. Nalin Wickramasinghe',
        senderRole: 'Owner',
        text: 'Thank you for uploading the plumbing pressure test photos. Please confirm when the terrazzo sample boards arrive on site.',
        timestamp: '2026-12-03T19:00:00Z',
      },
      {
        id: 'chat_kandy_2',
        projectId: 'prj_kandy_villa_01',
        channel: 'OwnerContractor',
        senderName: 'Kasun Perera (PM)',
        senderRole: 'ContractorPM',
        text: 'Sample boards arrive Friday morning; we will share high-res daylight photos in the finish decision thread.',
        timestamp: '2026-12-04T08:30:00Z',
      },
    ];

    this.bundles.set(kandyProject.id, {
      project: kandyProject,
      agreement: kandyAgreement,
      milestones: kandyMilestones,
      tasks: kandyTasks,
      dailyReports: kandyReports,
      claims: kandyClaims,
      externalPayments: kandyPayments,
      variations: kandyVariations,
      documents: kandyDocuments,
      handover: kandyHandover,
      chatMessages: kandyChat,
      costPlanLines: kandyCostPlan,
    });

    // Seed Battaramulla HandoverPending workspace
    this.bundles.set('prj_battaramulla_05', this.createHandoverPendingBundle());
  }

  private createHandoverPendingBundle(): ProjectWorkspaceBundle {
    const base = this.createDefaultBundle('prj_battaramulla_05');
    return {
      ...base,
      project: {
        ...base.project,
        id: 'prj_battaramulla_05',
        title: 'Pelawatte Duplex Townhouses',
        category: 'Residential',
        district: 'Colombo',
        ownerName: 'Dr. Nalin Wickramasinghe',
        originalContractLkr: 54200000,
        approvedContractLkr: 55100000,
        status: 'HandoverPending',
        reportedProgressPercent: 98,
        acceptedProgressPercent: 95,
      },
      handover: {
        id: 'hnd_bat_05',
        projectId: 'prj_battaramulla_05',
        version: 'v1.0',
        status: 'ReturnedForCompletion',
        submissionDate: '2026-12-01T12:00:00Z',
        acknowledgedAt: null,
        returnReason: 'Please attach the final CEB earthing resistance test sheet and Unit B roof hatch warranty.',
        checklistItems: [
          'As-Built Architectural & Structural Drawings Uploaded',
          'CEB Earthing & Megger Test Certificates Attached',
          'Roof Hatch & Waterproofing Warranties Compiled',
          'Keys & Smart Lock Handover Schedule Signed',
        ],
        completedChecklist: [
          'As-Built Architectural & Structural Drawings Uploaded',
          'Keys & Smart Lock Handover Schedule Signed',
        ],
        warrantyDocuments: ['Roof Waterproofing Warranty.pdf'],
        manualDocuments: ['Duplex MEP As-Built O&M Pack.pdf'],
        asBuiltDocuments: ['Pelawatte_AsBuilt_Combined_v1.pdf'],
        outstandingDefects: ['Touch up stair handrail lacquer on Unit B landing'],
      },
    };
  }

  private createDefaultBundle(projectId: string): ProjectWorkspaceBundle {
    const isNawala = projectId === 'prj_colombo_hub_02';
    const project: Project = {
      id: projectId,
      title: isNawala ? 'Nawala Boutique Office Annex' : `BuildZync Project (${projectId})`,
      category: isNawala ? 'Commercial' : 'Residential',
      district: isNawala ? 'Colombo' : 'Galle',
      privateSiteAddress: isNawala ? 'No. 118, Nawala Road, Nugegoda' : 'Sri Lanka',
      unlockedSiteAddress: isNawala ? 'No. 118, Nawala Road, Nugegoda' : 'Sri Lanka',
      sizeDescription: isNawala ? '5,200 sq.ft · 3-Storey Commercial Fit-Out' : '2,800 sq.ft',
      scopeSummary:
        'Reinforced concrete frame, curtain wall facade, passenger lift shaft, fire-rated stair core, and solar-ready roof deck.',
      ownerUserId: 'usr_owner_02',
      ownerName: isNawala ? 'Senarath Holdings (Pvt) Ltd' : 'Client Portfolio Owner',
      awardedOrgId: 'org_apex_01',
      awardedContractorName: 'BuildZync Contracting Firm',
      originType: 'OwnerOriginated',
      ownerLinked: true,
      ownerBudgetLkr: isNawala ? 78000000 : 30000000,
      isBudgetDisclosed: true,
      originalContractLkr: isNawala ? 76400000 : 28500000,
      approvedContractLkr: isNawala ? 76400000 : 28500000,
      requestedStartDate: '2026-06-01',
      targetCompletionDate: '2027-06-30',
      status: 'Active',
      coverImageUrl: '',
      attachments: [],
      scopeVersion: 1,
      agreementVersion: 1,
      reportedProgressPercent: 44,
      acceptedProgressPercent: 40,
      lastUpdatedAt: '2026-12-04T14:30:00Z',
      createdAt: '2026-05-12T10:20:00Z',
    };

    return {
      project,
      agreement: {
        id: `agr_${projectId}`,
        projectId,
        quotationId: `qt_${projectId}`,
        version: 1,
        originalAgreedContractLkr: project.approvedContractLkr ?? 28500000,
        durationDays: 365,
        status: 'DualConfirmed',
        contractorConfirmedAt: '2026-05-25T10:00:00Z',
        ownerConfirmedAt: '2026-05-26T12:00:00Z',
        returnReason: null,
        documentUrl: null,
      },
      milestones: [
        {
          id: `ms_${projectId}_1`,
          projectId,
          sequenceNo: 1,
          title: 'Foundation, Pile Caps & Ground Beams',
          plannedStartDate: '2026-06-01',
          plannedEndDate: '2026-08-30',
          weightPercent: 30,
          reportedProgressPercent: 100,
          acceptedProgressPercent: 100,
          status: 'Accepted',
          isPublishedToOwner: true,
        },
        {
          id: `ms_${projectId}_2`,
          projectId,
          sequenceNo: 2,
          title: 'Lift Core & Upper Slab Framing',
          plannedStartDate: '2026-09-01',
          plannedEndDate: '2027-01-15',
          weightPercent: 40,
          reportedProgressPercent: 55,
          acceptedProgressPercent: 40,
          status: 'InProgress',
          isPublishedToOwner: true,
        },
      ],
      tasks: [
        {
          id: `tsk_${projectId}_1`,
          projectId,
          milestoneId: `ms_${projectId}_2`,
          title: 'Second Floor Lift Core Rebar & Formwork Inspection',
          assignedStaffUserId: 'usr_sup_01',
          assignedStaffName: 'Ruwan Jayawardena',
          priority: 'Critical',
          dueDate: '2026-12-09',
          status: 'SubmittedForPMReview',
          completionNotes: 'Cover blocks and starter bar laps checked against S-108.',
          evidencePhotoUrls: ['lift-core-rebar.jpg'],
          defects: [],
        },
      ],
      dailyReports: [
        {
          id: `rep_${projectId}_1`,
          projectId,
          reportDate: '2026-12-04',
          weatherSummary: 'Partly cloudy, dry site conditions',
          workSummary: 'Completed shuttering erection for Level 2 lift lobby slab.',
          photoUrls: ['nawala-daily-04.jpg'],
          status: 'Submitted',
          submittedByName: 'Ruwan Jayawardena',
          pmReviewNote: null,
          submittedAt: '2026-12-04T17:30:00Z',
          publishedAt: null,
        },
      ],
      claims: [
        {
          id: `clm_${projectId}_1`,
          projectId,
          milestoneId: `ms_${projectId}_1`,
          milestoneTitle: 'Foundation, Pile Caps & Ground Beams',
          claimCategory: 'MilestoneProgress',
          claimAmountLkr: 22920000,
          plannedBaseCostLkr: 22920000,
          variationExtraCostLkr: 0,
          unforeseenExtraCostLkr: 0,
          extraCostReason: null,
          supportingEvidenceTitle: 'Pile Integrity Test & Ground Beam Sign-Off',
          evidenceFiles: ['pile-integrity-report.pdf'],
          status: 'PaymentVerified',
          receiptNumber: 'REC-2026-0058',
          submittedAt: '2026-09-02T10:00:00Z',
        },
      ],
      externalPayments: [],
      variations: [],
      documents: [
        {
          id: `doc_${projectId}_1`,
          projectId,
          title: 'S-108 Lift Core Reinforcement Schedule',
          category: 'Structural',
          revisions: [
            {
              id: `rev_${projectId}_1`,
              revision: 'Rev A',
              fileName: 'S-108_LiftCore_Rebar_RevA.pdf',
              fileUrl: '/assets/docs/S-108.pdf',
              uploadedByName: 'Kasun Perera (PM)',
              uploadedAt: '2026-08-20T10:00:00Z',
              techReviewerName: 'Eng. Tharindu Silva',
              techReviewDate: '2026-08-21T11:00:00Z',
              techReviewOutcome: 'TechChecked',
              isPublishedToOwner: true,
              isSuperseded: false,
              isWithdrawn: false,
              requiresAcknowledgement: false,
              isAcknowledgedByOwner: true,
              acknowledgedAt: '2026-08-22T09:00:00Z',
            },
          ],
          comments: [],
        },
      ],
      handover: {
        id: `hnd_${projectId}`,
        projectId,
        version: 'v1.0',
        status: 'Draft',
        submissionDate: null,
        acknowledgedAt: null,
        returnReason: null,
        checklistItems: [
          'As-Built Architectural & Structural Drawings Uploaded',
          'MEP & Fire Commissioning Certificates Attached',
          'All Defect Rectifications Signed Off',
        ],
        completedChecklist: [],
        warrantyDocuments: [],
        manualDocuments: [],
        asBuiltDocuments: [],
        outstandingDefects: [],
      },
      chatMessages: [],
      costPlanLines: [
        { category: 'Civil & Structural Frame', internalEstimateLkr: 38000000, actualSpentLkr: 21500000, committedPoLkr: 4200000 },
        { category: 'Facade & MEP Fit-Out', internalEstimateLkr: 29000000, actualSpentLkr: 4800000, committedPoLkr: 6100000 },
      ],
    };
  }
}
