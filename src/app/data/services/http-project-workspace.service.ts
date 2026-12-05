import { Injectable, inject } from '@angular/core';
import { Observable, catchError, forkJoin, map, of, switchMap, throwError } from 'rxjs';
import { ApiError } from '../../core/http/api-error';
import { ApiService } from '../../core/http/api.service';
import type {
  BackendAgreementDetail,
  BackendAgreementSummary,
  BackendChatMessage,
  BackendClaimDetail,
  BackendContractorProjectDetail,
  BackendDailyReport,
  BackendDocumentComment,
  BackendDocumentDetail,
  BackendHandoverDetail,
  BackendMilestoneDetail,
  BackendProjectTask,
  BackendSupervisorAssignedProject,
  BackendTeamMessage,
  BackendVariationDetail,
} from '../../core/http/backend-dtos';
import {
  lkrToMinorUnits,
  mapAgreementDetail,
  mapAgreementSummary,
  mapChatMessage,
  mapClaimCategoryToBackend,
  mapClaimDetail,
  mapContractorProjectDetail,
  mapDailyReport,
  mapDocCategoryToBackend,
  mapDocumentDetail,
  mapExternalPaymentEvent,
  mapHandoverDetail,
  mapMilestoneDetail,
  mapProjectStatus,
  mapProjectTask,
  mapTeamMessage,
  mapVariationDetail,
  minorUnitsToLkr,
} from '../../core/http/backend-mappers';
import { AuthSessionService } from '../../core/services/auth-session.service';
import {
  ProjectWorkspaceService,
  type CreateMilestonePayload,
  type EstimateVariationPayload,
  type UpdateMilestoneProgressPayload,
} from '../../core/services/project-workspace.service';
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
} from '../models';

@Injectable()
export class HttpProjectWorkspaceService extends ProjectWorkspaceService {
  private readonly api = inject(ApiService);
  private readonly session = inject(AuthSessionService);

  private readonly handoverCache = new Map<string, BackendHandoverDetail>();
  private readonly claimCache = new Map<string, BackendClaimDetail>();

  override getWorkspace(projectId: string): Observable<ProjectWorkspaceBundle> {
    const isPm = this.session.isPm();
    const orgName =
      this.session.currentOrg()?.tradingName ??
      this.session.currentOrg()?.legalName ??
      null;

    const project$ = isPm
      ? this.api
          .get<BackendContractorProjectDetail>(`/contractor/projects/${projectId}`)
          .pipe(map((d) => mapContractorProjectDetail(d, orgName)))
      : this.api
          .get<readonly BackendSupervisorAssignedProject[]>('/supervisor/projects')
          .pipe(
            map((projects) => {
              const found = projects.find((p) => p.projectId === projectId);
              if (!found) {
                throw new ApiError('Assigned site not found.', 404, {
                  title: 'Not Found',
                  status: 404,
                });
              }
              return this.mapSupervisorProjectToProject(found);
            }),
          );

    const agreements$ = isPm
      ? this.api
          .get<readonly BackendAgreementSummary[]>(`/projects/${projectId}/agreements`)
          .pipe(catchError(() => of([] as readonly BackendAgreementSummary[])))
      : of([] as readonly BackendAgreementSummary[]);

    const milestones$ = this.api
      .get<readonly BackendMilestoneDetail[]>(`/projects/${projectId}/milestones`)
      .pipe(catchError(() => of([] as readonly BackendMilestoneDetail[])));

    const tasks$ = this.api
      .get<readonly BackendProjectTask[]>(`/supervisor/projects/${projectId}/tasks`)
      .pipe(catchError(() => of([] as readonly BackendProjectTask[])));

    const dailyReports$ = this.api
      .get<readonly BackendDailyReport[]>(`/projects/${projectId}/daily-reports`)
      .pipe(catchError(() => of([] as readonly BackendDailyReport[])));

    const claims$ = isPm
      ? this.api
          .get<readonly BackendClaimDetail[]>(`/projects/${projectId}/claims`)
          .pipe(catchError(() => of([] as readonly BackendClaimDetail[])))
      : of([] as readonly BackendClaimDetail[]);

    const variations$ = isPm
      ? this.api
          .get<readonly BackendVariationDetail[]>(`/projects/${projectId}/variations`)
          .pipe(catchError(() => of([] as readonly BackendVariationDetail[])))
      : of([] as readonly BackendVariationDetail[]);

    const documents$ = this.api
      .get<readonly BackendDocumentDetail[]>(`/projects/${projectId}/documents`)
      .pipe(catchError(() => of([] as readonly BackendDocumentDetail[])));

    const handover$ = isPm
      ? this.api
          .get<BackendHandoverDetail | null>(`/projects/${projectId}/handover`)
          .pipe(catchError(() => of(null)))
      : of(null);

    const ownerMessages$ = isPm
      ? this.api
          .get<readonly BackendChatMessage[]>(`/projects/${projectId}/messages`)
          .pipe(catchError(() => of([] as readonly BackendChatMessage[])))
      : of([] as readonly BackendChatMessage[]);

    const teamMessages$ = this.api
      .get<readonly BackendTeamMessage[]>(`/supervisor/projects/${projectId}/team-messages`)
      .pipe(catchError(() => of([] as readonly BackendTeamMessage[])));

    return forkJoin({
      project: project$,
      agreements: agreements$,
      milestones: milestones$,
      tasks: tasks$,
      dailyReports: dailyReports$,
      claims: claims$,
      variations: variations$,
      documents: documents$,
      handover: handover$,
      ownerMessages: ownerMessages$,
      teamMessages: teamMessages$,
    }).pipe(
      map((res) => {
        if (res.handover) {
          this.handoverCache.set(projectId, res.handover);
        } else {
          this.handoverCache.delete(projectId);
        }

        for (const claim of res.claims) {
          this.claimCache.set(claim.claimId, claim);
        }

        const mappedMilestones = res.milestones.map(mapMilestoneDetail);
        const reportedPct = this.computeWeightedProgress(mappedMilestones, false);
        const acceptedPct = this.computeWeightedProgress(mappedMilestones, true);

        const project: Project = {
          ...res.project,
          reportedProgressPercent: reportedPct,
          acceptedProgressPercent: acceptedPct,
        };

        const agreement =
          res.agreements.length > 0 ? mapAgreementSummary(res.agreements[0]) : null;
        const mappedClaims = res.claims.map(mapClaimDetail);
        const externalPayments: ExternalPaymentRecord[] = res.claims.flatMap((c) =>
          (c.paymentEvents ?? []).map(mapExternalPaymentEvent),
        );
        const mappedVariations = res.variations.map(mapVariationDetail);

        const chatMessages: ChatMessage[] = [
          ...res.ownerMessages.map((m) => mapChatMessage(m, 'OwnerContractor')),
          ...res.teamMessages.map(mapTeamMessage),
        ].sort((a, b) => a.timestamp.localeCompare(b.timestamp));

        const approvedContract = project.approvedContractLkr ?? project.originalContractLkr ?? 0;
        const paidTotal = res.claims.reduce(
          (sum, c) => sum + minorUnitsToLkr(c.paidAmountMinorUnits),
          0,
        );
        const costPlanLines: ContractorCostPlanLine[] =
          approvedContract > 0
            ? [
                {
                  category: 'Approved Contract Baseline',
                  internalEstimateLkr: approvedContract,
                  actualSpentLkr: paidTotal,
                  committedPoLkr: 0,
                },
              ]
            : [];

        return {
          project,
          agreement,
          milestones: mappedMilestones,
          tasks: res.tasks.map(mapProjectTask),
          dailyReports: res.dailyReports.map(mapDailyReport),
          claims: mappedClaims,
          externalPayments,
          variations: mappedVariations,
          documents: res.documents.map(mapDocumentDetail),
          handover: res.handover ? mapHandoverDetail(res.handover) : null,
          chatMessages,
          costPlanLines,
        };
      }),
    );
  }

  override createTask(projectId: string, payload: CreateTaskPayload): Observable<ProjectTask> {
    return this.api
      .post<BackendProjectTask>(
        `/contractor/projects/${projectId}/milestones/${payload.milestoneId}/tasks`,
        {
          title: payload.title.trim(),
          description: payload.assignedStaffName
            ? `Assigned to ${payload.assignedStaffName.trim()}`
            : null,
          plannedEndDate: payload.dueDate || null,
        },
      )
      .pipe(map(mapProjectTask));
  }

  override publishTaskToOwner(projectId: string, taskId: string): Observable<ProjectTask> {
    return this.api
      .post<BackendProjectTask>(
        `/contractor/projects/${projectId}/tasks/${taskId}/publish`,
        {},
      )
      .pipe(map(mapProjectTask));
  }

  override createMilestone(
    projectId: string,
    payload: CreateMilestonePayload,
  ): Observable<Milestone> {
    return this.api
      .post<BackendMilestoneDetail>(`/contractor/projects/${projectId}/milestones`, {
        title: payload.title.trim(),
        description: payload.description?.trim() || null,
        sequenceOrder: payload.sequenceOrder ?? null,
        weightPercentage: payload.weightPercentage,
        targetDate: payload.targetDate,
        plannedAmountMinorUnits: lkrToMinorUnits(payload.plannedAmountLkr),
      })
      .pipe(map(mapMilestoneDetail));
  }

  override updateMilestoneProgress(
    projectId: string,
    milestoneId: string,
    payload: UpdateMilestoneProgressPayload,
  ): Observable<Milestone> {
    return this.api
      .patch<BackendMilestoneDetail>(
        `/contractor/projects/${projectId}/milestones/${milestoneId}/progress`,
        {
          progressPercentage: payload.progressPercentage,
          status: payload.status ?? null,
          revisedTargetDate: payload.revisedTargetDate ?? null,
          progressNotes: payload.progressNotes ?? null,
        },
      )
      .pipe(map(mapMilestoneDetail));
  }

  override submitMilestoneForAcceptance(
    projectId: string,
    milestoneId: string,
  ): Observable<Milestone> {
    return this.api
      .post<BackendMilestoneDetail>(
        `/contractor/projects/${projectId}/milestones/${milestoneId}/submit-inspection`,
        {},
      )
      .pipe(map(mapMilestoneDetail));
  }

  override signAgreement(agreementId: string, signatoryName: string): Observable<Agreement> {
    return this.api
      .post(`/contractor/agreements/${agreementId}/sign`, {
        signatoryName: signatoryName.trim(),
        acceptedTerms: true,
      })
      .pipe(
        switchMap(() =>
          this.api
            .get<BackendAgreementDetail>(`/agreements/${agreementId}`)
            .pipe(map(mapAgreementDetail)),
        ),
      );
  }

  override returnAgreementForAmendment(
    agreementId: string,
    reason: string,
  ): Observable<Agreement> {
    return this.api
      .post<BackendAgreementDetail>(`/agreements/${agreementId}/return-for-amendment`, {
        reason: reason.trim(),
      })
      .pipe(map(mapAgreementDetail));
  }

  override reviewDailyReport(
    projectId: string,
    reportId: string,
    payload: ReviewDailyReportPayload,
  ): Observable<DailySiteReport> {
    if (payload.decision === 'Return') {
      return throwError(
        () =>
          new ApiError(
            'Returning daily reports to Site Supervisor is not exposed on the current API.',
            501,
            {
              title: 'Not Supported',
              status: 501,
            },
          ),
      );
    }

    return this.api
      .post<BackendDailyReport>(
        `/contractor/projects/${projectId}/daily-reports/${reportId}/publish`,
        {
          pmReviewNotes: payload.pmReviewNote?.trim() || null,
        },
      )
      .pipe(map(mapDailyReport));
  }

  override createClaim(
    projectId: string,
    payload: CreateClaimPayload,
  ): Observable<MilestoneClaim> {
    const totalLkr =
      payload.plannedBaseCostLkr +
      payload.variationExtraCostLkr +
      payload.unforeseenExtraCostLkr;
    const idempotencyKey = `clm_${projectId}_${Date.now()}`;

    return this.api
      .post<BackendClaimDetail>(
        `/contractor/projects/${projectId}/claims`,
        {
          claimCategory: mapClaimCategoryToBackend(payload.claimCategory),
          milestoneId: payload.milestoneId || null,
          baseAmountMinorUnits: lkrToMinorUnits(payload.plannedBaseCostLkr),
          variationAmountMinorUnits: lkrToMinorUnits(payload.variationExtraCostLkr),
          unforeseenAmountMinorUnits: lkrToMinorUnits(payload.unforeseenExtraCostLkr),
          totalAmountMinorUnits: lkrToMinorUnits(totalLkr),
          sourceIds: [],
          supportingEvidenceTitle: payload.supportingEvidenceTitle?.trim() || null,
          idempotencyKey,
        },
        { idempotencyKey },
      )
      .pipe(
        map((res) => {
          this.claimCache.set(res.claimId, res);
          return mapClaimDetail(res);
        }),
      );
  }

  override submitClaim(projectId: string, claimId: string): Observable<MilestoneClaim> {
    return this.api
      .post<BackendClaimDetail>(
        `/contractor/projects/${projectId}/claims/${claimId}/submit`,
        {},
      )
      .pipe(
        map((res) => {
          this.claimCache.set(res.claimId, res);
          return mapClaimDetail(res);
        }),
      );
  }

  override verifyExternalPayment(
    projectId: string,
    claimId: string,
    payload: VerifyExternalPaymentPayload,
  ): Observable<MilestoneClaim> {
    const cached = this.claimCache.get(claimId);
    const ensureClaim$ = cached
      ? of(cached)
      : this.api.get<BackendClaimDetail>(`/projects/${projectId}/claims/${claimId}`);

    return ensureClaim$.pipe(
      switchMap((claim) => {
        const targetEvent =
          claim.paymentEvents.find((e) => e.status === 'SentPendingVerification') ??
          claim.paymentEvents[0];

        if (!targetEvent) {
          return throwError(
            () =>
              new ApiError(
                'No owner bank remittance event is attached to this claim yet.',
                409,
                {
                  title: 'No Remittance Proof Found',
                  status: 409,
                },
              ),
          );
        }

        if (payload.isDiscrepancy) {
          return this.api.post<BackendClaimDetail>(
            `/contractor/projects/${projectId}/claims/${claimId}/dispute`,
            {
              disputeReason:
                payload.disputeNotes?.trim() || 'Bank remittance discrepancy flagged by PM',
              paymentEventId: targetEvent.paymentEventId,
            },
          );
        }

        return this.api.post<BackendClaimDetail>(
          `/contractor/projects/${projectId}/claims/${claimId}/verify-remittance`,
          {
            paymentEventId: targetEvent.paymentEventId,
            verifiedAmountMinorUnits: lkrToMinorUnits(payload.amountAcknowledgedLkr),
            notes: payload.receiptNumber ? `Receipt: ${payload.receiptNumber}` : null,
          },
        );
      }),
      map((res) => {
        this.claimCache.set(res.claimId, res);
        return mapClaimDetail(res);
      }),
    );
  }

  override disputeClaim(
    projectId: string,
    claimId: string,
    disputeReason: string,
    paymentEventId?: string,
  ): Observable<MilestoneClaim> {
    return this.api
      .post<BackendClaimDetail>(
        `/contractor/projects/${projectId}/claims/${claimId}/dispute`,
        {
          disputeReason: disputeReason.trim(),
          paymentEventId: paymentEventId ?? null,
        },
      )
      .pipe(
        map((res) => {
          this.claimCache.set(res.claimId, res);
          return mapClaimDetail(res);
        }),
      );
  }

  override proposeVariation(
    projectId: string,
    payload: ProposeVariationPayload,
  ): Observable<VariationRequest> {
    const breakdown = payload.lineItems.map((line, index) => ({
      id: `vl_${index + 1}`,
      description: line.description,
      costDeltaMinorUnits: lkrToMinorUnits(line.costDeltaLkr),
    }));

    return this.api
      .post<BackendVariationDetail>(`/contractor/projects/${projectId}/variations`, {
        title: payload.title.trim(),
        description: payload.reason.trim(),
        costImpactMinorUnits: lkrToMinorUnits(payload.costImpactLkr),
        timeImpactDays: payload.daysImpact,
        breakdownJson: breakdown.length > 0 ? JSON.stringify(breakdown) : null,
      })
      .pipe(map(mapVariationDetail));
  }

  override estimateVariation(
    projectId: string,
    variationId: string,
    payload: EstimateVariationPayload,
  ): Observable<VariationRequest> {
    const breakdown = payload.lineItems?.map((line, index) => ({
      id: `vl_${index + 1}`,
      description: line.description,
      costDeltaMinorUnits: lkrToMinorUnits(line.costDeltaLkr),
    }));

    return this.api
      .post<BackendVariationDetail>(
        `/contractor/projects/${projectId}/variations/${variationId}/estimate`,
        {
          costImpactMinorUnits: lkrToMinorUnits(payload.costImpactLkr),
          timeImpactDays: payload.daysImpact,
          breakdownJson: breakdown && breakdown.length > 0 ? JSON.stringify(breakdown) : null,
        },
      )
      .pipe(map(mapVariationDetail));
  }

  override approveVariation(
    projectId: string,
    variationId: string,
  ): Observable<VariationRequest> {
    return this.api
      .post<BackendVariationDetail>(
        `/contractor/projects/${projectId}/variations/${variationId}/approve`,
        {},
      )
      .pipe(map(mapVariationDetail));
  }

  override rejectVariation(
    projectId: string,
    variationId: string,
    rejectionReason: string,
  ): Observable<VariationRequest> {
    return this.api
      .post<BackendVariationDetail>(
        `/projects/${projectId}/variations/${variationId}/reject`,
        {
          rejectionReason: rejectionReason.trim(),
        },
      )
      .pipe(map(mapVariationDetail));
  }

  override submitVariationToOwner(
    projectId: string,
    variationId: string,
  ): Observable<VariationRequest> {
    return this.approveVariation(projectId, variationId);
  }

  override uploadDocumentRevision(
    projectId: string,
    payload: UploadDocumentRevisionPayload,
  ): Observable<ProjectDocument> {
    if (payload.existingDocumentId) {
      return this.api
        .post<BackendDocumentDetail>(
          `/contractor/projects/${projectId}/documents/${payload.existingDocumentId}/revisions`,
          {
            revisionLabel: payload.revision || 'Rev-02',
            fileName: payload.fileName,
            publishImmediately: false,
          },
        )
        .pipe(map(mapDocumentDetail));
    }

    const docCode = `DOC-${Date.now().toString().slice(-6)}`;
    return this.api
      .post<BackendDocumentDetail>(`/contractor/projects/${projectId}/documents`, {
        category: mapDocCategoryToBackend(payload.category),
        title: payload.title.trim(),
        docCode,
        revisionLabel: payload.revision || 'Rev-01',
        fileName: payload.fileName,
        requiresOwnerAcknowledgement: payload.requiresAcknowledgement,
        publishImmediately: false,
      })
      .pipe(map(mapDocumentDetail));
  }

  override techCheckRevision(
    projectId: string,
    docId: string,
    revId: string,
  ): Observable<ProjectDocument> {
    return this.api
      .post<BackendDocumentComment>(`/projects/${projectId}/documents/${docId}/comments`, {
        commentText: `Technical check completed for revision ${revId}.`,
      })
      .pipe(
        switchMap(() =>
          this.api
            .get<BackendDocumentDetail>(`/projects/${projectId}/documents/${docId}`)
            .pipe(map(mapDocumentDetail)),
        ),
      );
  }

  override publishRevisionToOwner(
    projectId: string,
    docId: string,
    _revId: string,
  ): Observable<ProjectDocument> {
    return this.api
      .post<BackendDocumentDetail>(
        `/contractor/projects/${projectId}/documents/${docId}/publish`,
        {},
      )
      .pipe(map(mapDocumentDetail));
  }

  override withdrawRevision(
    _projectId: string,
    _docId: string,
    _revId: string,
  ): Observable<ProjectDocument> {
    return throwError(
      () =>
        new ApiError(
          'Published document revisions are immutable on the audit ledger and cannot be withdrawn.',
          501,
          {
            title: 'Immutable Document Ledger',
            status: 501,
          },
        ),
    );
  }

  override addDocumentComment(
    projectId: string,
    docId: string,
    payload: AddDocumentCommentPayload,
  ): Observable<ProjectDocument> {
    return this.api
      .post<BackendDocumentComment>(`/projects/${projectId}/documents/${docId}/comments`, {
        commentText: payload.text.trim(),
      })
      .pipe(
        switchMap(() =>
          this.api
            .get<BackendDocumentDetail>(`/projects/${projectId}/documents/${docId}`)
            .pipe(map(mapDocumentDetail)),
        ),
      );
  }

  override toggleHandoverChecklist(
    projectId: string,
    itemLabel: string,
  ): Observable<DigitalHandover> {
    const cached = this.handoverCache.get(projectId);
    const ensureHandover$ = cached
      ? of(cached)
      : this.api
          .get<BackendHandoverDetail | null>(`/projects/${projectId}/handover`)
          .pipe(
            switchMap((h) =>
              h
                ? of(h)
                : throwError(
                    () =>
                      new ApiError('No handover draft exists for this project yet.', 404, {
                        title: 'Handover Not Found',
                        status: 404,
                      }),
                  ),
            ),
          );

    return ensureHandover$.pipe(
      switchMap((handover) => {
        const item = handover.checklistItems.find((i) => i.title === itemLabel);
        if (!item) {
          return throwError(
            () =>
              new ApiError(`Checklist item "${itemLabel}" not found.`, 404, {
                title: 'Checklist Item Not Found',
                status: 404,
              }),
          );
        }

        return this.api
          .patch(
            `/projects/${projectId}/handover/${handover.id}/checklist/${item.id}`,
            { isResolved: !item.isResolved },
          )
          .pipe(
            switchMap(() =>
              this.api.get<BackendHandoverDetail>(`/projects/${projectId}/handover`),
            ),
          );
      }),
      map((updated) => {
        this.handoverCache.set(projectId, updated);
        return mapHandoverDetail(updated);
      }),
    );
  }

  override publishHandover(
    projectId: string,
    payload: PublishHandoverPayload,
  ): Observable<DigitalHandover> {
    const cached = this.handoverCache.get(projectId);
    const ensureDraft$ = cached
      ? of(cached)
      : this.api
          .get<BackendHandoverDetail | null>(`/projects/${projectId}/handover`)
          .pipe(
            switchMap((existing) => {
              if (existing) {
                return of(existing);
              }
              return this.api.post<BackendHandoverDetail>(
                `/contractor/projects/${projectId}/handover`,
                {
                  submissionNotes: payload.notes ?? `Handover ${payload.version}`,
                  asBuiltDocuments: [],
                  checklistItems: [],
                },
              );
            }),
          );

    return ensureDraft$.pipe(
      switchMap((handover) =>
        this.api.post<BackendHandoverDetail>(
          `/contractor/projects/${projectId}/handover/${handover.id}/publish`,
          { expectedRowVersion: handover.rowVersion },
        ),
      ),
      map((published) => {
        this.handoverCache.set(projectId, published);
        return mapHandoverDetail(published);
      }),
    );
  }

  override postChatMessage(
    projectId: string,
    payload: PostProjectChatPayload,
  ): Observable<ChatMessage> {
    const idempotencyKey = `msg_${projectId}_${Date.now()}`;
    if (payload.channel === 'InternalTeam') {
      return this.api
        .post<BackendTeamMessage>(
          `/supervisor/projects/${projectId}/team-messages`,
          {
            messageText: payload.text.trim(),
            attachmentUrl: payload.attachmentName ?? null,
            idempotencyKey,
          },
          { idempotencyKey },
        )
        .pipe(map(mapTeamMessage));
    }

    return this.api
      .post<BackendChatMessage>(
        `/projects/${projectId}/messages`,
        {
          text: payload.text.trim(),
          attachmentUrl: payload.attachmentName ?? null,
          idempotencyKey,
        },
        { idempotencyKey },
      )
      .pipe(map((m) => mapChatMessage(m, 'OwnerContractor')));
  }

  private computeWeightedProgress(
    milestones: readonly Milestone[],
    accepted: boolean,
  ): number {
    if (milestones.length === 0) return 0;
    const totalWeight = milestones.reduce((s, m) => s + m.weightPercent, 0);
    if (totalWeight <= 0) return 0;
    const weighted = milestones.reduce(
      (s, m) =>
        s +
        m.weightPercent *
          (accepted ? m.acceptedProgressPercent : m.reportedProgressPercent),
      0,
    );
    return Math.round(weighted / totalWeight);
  }

  private mapSupervisorProjectToProject(dto: BackendSupervisorAssignedProject): Project {
    return {
      id: dto.projectId,
      title: dto.title,
      category: dto.projectType,
      district: dto.district,
      privateSiteAddress: dto.location,
      unlockedSiteAddress: dto.location,
      sizeDescription: dto.projectCode,
      scopeSummary: dto.currentPhase,
      ownerUserId: null,
      ownerName: null,
      awardedOrgId: null,
      awardedContractorName: null,
      originType: 'OwnerOriginated',
      ownerLinked: true,
      ownerBudgetLkr: null,
      isBudgetDisclosed: false,
      originalContractLkr: null,
      approvedContractLkr: null,
      requestedStartDate: dto.startDate ?? '',
      targetCompletionDate: dto.expectedCompletionDate ?? '',
      status: mapProjectStatus(dto.status),
      coverImageUrl: '',
      attachments: [],
      scopeVersion: 1,
      agreementVersion: 1,
      reportedProgressPercent: 0,
      acceptedProgressPercent: 0,
      lastUpdatedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    };
  }
}
