import { Injectable, inject } from '@angular/core';
import { Observable, catchError, forkJoin, map, of, switchMap, throwError } from 'rxjs';
import { ApiError } from '../../core/http/api-error';
import { ApiService } from '../../core/http/api.service';
import type {
  BackendAttendanceLog,
  BackendDailyReport,
  BackendDocumentDetail,
  BackendGateReceipt,
  BackendProjectTask,
  BackendSupervisorAssignedProject,
  BackendTeamMessage,
} from '../../core/http/backend-dtos';
import {
  mapAttendanceLog,
  mapDailyReport,
  mapDocCategoryFromBackend,
  mapGateReceipt,
  mapProjectStatus,
  mapProjectTask,
  mapTeamMessage,
} from '../../core/http/backend-mappers';
import { AuthSessionService } from '../../core/services/auth-session.service';
import { SiteSupervisorService } from '../../core/services/site-supervisor.service';
import type {
  AttendanceRecord,
  ChatMessage,
  CommandReceipt,
  DailySiteReport,
  GoodsReceiptNote,
  ProjectTask,
  SupervisorAttendanceEntryPayload,
  SupervisorChatPayload,
  SupervisorDailyReportPayload,
  SupervisorDashboardSnapshot,
  SupervisorDrawingItem,
  SupervisorGateReceiptPayload,
  SupervisorPurchaseOrderItem,
  SupervisorSiteSummary,
  SupervisorTaskUpdatePayload,
  SupervisorWorkforceItem,
} from '../models';

@Injectable()
export class HttpSiteSupervisorService extends SiteSupervisorService {
  private readonly api = inject(ApiService);
  private readonly session = inject(AuthSessionService);

  private readonly taskCache = new Map<string, ProjectTask>();

  override getDashboard(): Observable<SupervisorDashboardSnapshot> {
    const today = new Date().toISOString().slice(0, 10);
    return this.getAssignedSites().pipe(
      switchMap((sites) => {
        if (sites.length === 0) {
          return of<SupervisorDashboardSnapshot>({
            assignedSites: [],
            tasksDueTodayCount: 0,
            attendanceLoggedToday: 0,
            pendingReportsCount: 0,
            openDeliveriesCount: 0,
            recentAlerts: [],
          });
        }

        return forkJoin({
          tasks: this.getProjectTasks().pipe(catchError(() => of([] as readonly ProjectTask[]))),
          reports: this.getDailyReports().pipe(
            catchError(() => of([] as readonly DailySiteReport[])),
          ),
          receipts: this.getGateReceipts().pipe(
            catchError(() => of([] as readonly GoodsReceiptNote[])),
          ),
          attendanceLists: forkJoin(
            sites.map((s) =>
              this.getAttendance(s.projectId, today).pipe(
                catchError(() => of([] as readonly AttendanceRecord[])),
              ),
            ),
          ),
        }).pipe(
          map(({ tasks, reports, receipts, attendanceLists }) => {
            const attendanceCount = attendanceLists.reduce(
              (sum, list) => sum + list.length,
              0,
            );
            const openTasks = tasks.filter(
              (t) => t.status !== 'OwnerAccepted' && t.status !== 'PublishedToOwner',
            );
            const pendingReports = reports.filter(
              (r) => r.status === 'Draft' || r.status === 'Returned',
            );
            const alerts: string[] = [];
            const defectTasks = tasks.filter((t) => t.status === 'DefectFlagged');
            if (defectTasks.length > 0) {
              alerts.push(
                `${defectTasks.length} field task(s) have flagged defects awaiting rectification.`,
              );
            }
            if (pendingReports.length > 0) {
              alerts.push(`${pendingReports.length} daily site report(s) need attention.`);
            }

            return {
              assignedSites: sites,
              tasksDueTodayCount: openTasks.length,
              attendanceLoggedToday: attendanceCount,
              pendingReportsCount: pendingReports.length,
              openDeliveriesCount: receipts.length,
              recentAlerts: alerts,
            };
          }),
        );
      }),
    );
  }

  override getAssignedSites(): Observable<readonly SupervisorSiteSummary[]> {
    return this.api
      .get<readonly BackendSupervisorAssignedProject[]>('/supervisor/projects')
      .pipe(
        switchMap((projects) => {
          this.session.setAssignedProjects(
            projects.map((p) => p.projectId),
            projects.map((p) => ({
              id: p.projectId,
              title: p.title,
              status: mapProjectStatus(p.status),
            })),
          );

          if (projects.length === 0) {
            return of([] as readonly SupervisorSiteSummary[]);
          }

          return forkJoin(
            projects.map((p) =>
              forkJoin({
                tasks: this.api
                  .get<readonly BackendProjectTask[]>(
                    `/supervisor/projects/${p.projectId}/tasks`,
                  )
                  .pipe(catchError(() => of([] as readonly BackendProjectTask[]))),
                reports: this.api
                  .get<readonly BackendDailyReport[]>(
                    `/projects/${p.projectId}/daily-reports`,
                  )
                  .pipe(catchError(() => of([] as readonly BackendDailyReport[]))),
              }).pipe(
                map(({ tasks, reports }) => {
                  const openTasksCount = tasks.filter(
                    (t) =>
                      t.status !== 'OwnerAccepted' && t.status !== 'PublishedToOwner',
                  ).length;
                  const pendingReportsCount = reports.filter(
                    (r) => r.status === 'Draft' || r.status === 'ReturnedToSupervisor',
                  ).length;
                  const avgProgress =
                    tasks.length > 0
                      ? Math.round(
                          tasks.reduce((s, t) => s + t.progressPercentage, 0) /
                            tasks.length,
                        )
                      : 0;

                  const summary: SupervisorSiteSummary = {
                    projectId: p.projectId,
                    title: p.title,
                    district: p.district,
                    category: p.projectType,
                    siteAddress: p.location,
                    status: mapProjectStatus(p.status),
                    reportedProgressPercent: avgProgress,
                    openTasksCount,
                    pendingReportsCount,
                    assignedRoleLabel: this.session.currentUser()?.titleLabel ?? 'Site Supervisor',
                  };
                  return summary;
                }),
              ),
            ),
          );
        }),
      );
  }

  override getProjectTasks(projectId?: string): Observable<readonly ProjectTask[]> {
    if (projectId) {
      return this.api
        .get<readonly BackendProjectTask[]>(`/supervisor/projects/${projectId}/tasks`)
        .pipe(
          map((tasks) => {
            const mapped = tasks.map(mapProjectTask);
            for (const t of mapped) {
              this.taskCache.set(t.id, t);
            }
            return mapped;
          }),
        );
    }

    return this.api
      .get<readonly BackendSupervisorAssignedProject[]>('/supervisor/projects')
      .pipe(
        switchMap((projects) => {
          if (projects.length === 0) {
            return of([] as readonly ProjectTask[]);
          }
          return forkJoin(
            projects.map((p) =>
              this.getProjectTasks(p.projectId).pipe(
                catchError(() => of([] as readonly ProjectTask[])),
              ),
            ),
          ).pipe(map((lists) => lists.flat()));
        }),
      );
  }

  override updateTaskStatus(
    taskId: string,
    payload: SupervisorTaskUpdatePayload,
  ): Observable<ProjectTask> {
    const cached = this.taskCache.get(taskId);
    if (!cached) {
      return throwError(
        () =>
          new ApiError('Task project context not loaded. Refresh tasks and retry.', 404, {
            title: 'Task Context Missing',
            status: 404,
          }),
      );
    }

    const photos = payload.evidencePhotoName ? [payload.evidencePhotoName] : [];

    if (cached.status === 'DefectFlagged') {
      return this.rectifyTask(
        cached.projectId,
        taskId,
        payload.completionNotes || 'Defect rectified on site',
        photos,
      );
    }

    if (payload.status === 'SubmittedForPMReview') {
      return this.api
        .post<BackendProjectTask>(
          `/supervisor/projects/${cached.projectId}/tasks/${taskId}/complete`,
          {
            evidencePhotos: photos,
            notes: payload.completionNotes || null,
          },
        )
        .pipe(
          map((res) => {
            const mapped = mapProjectTask(res);
            this.taskCache.set(mapped.id, mapped);
            return mapped;
          }),
        );
    }

    return this.api
      .patch<BackendProjectTask>(
        `/supervisor/projects/${cached.projectId}/tasks/${taskId}`,
        {
          progressPercentage: payload.status === 'InProgress' ? 50 : 25,
          status: payload.status,
          notes: payload.completionNotes || null,
        },
      )
      .pipe(
        map((res) => {
          const mapped = mapProjectTask(res);
          this.taskCache.set(mapped.id, mapped);
          return mapped;
        }),
      );
  }

  override rectifyTask(
    projectId: string,
    taskId: string,
    notes: string,
    evidencePhotos: readonly string[] = [],
  ): Observable<ProjectTask> {
    return this.api
      .post<BackendProjectTask>(
        `/supervisor/projects/${projectId}/tasks/${taskId}/rectify`,
        {
          notes: notes.trim(),
          evidencePhotos,
        },
      )
      .pipe(
        map((res) => {
          const mapped = mapProjectTask(res);
          this.taskCache.set(mapped.id, mapped);
          return mapped;
        }),
      );
  }

  override getWorkforce(projectId: string): Observable<readonly SupervisorWorkforceItem[]> {
    return this.api
      .get<readonly BackendAttendanceLog[]>(
        `/supervisor/projects/${projectId}/attendance`,
      )
      .pipe(
        map((logs) => {
          const byWorker = new Map<string, SupervisorWorkforceItem>();
          for (const log of logs) {
            if (log.workerName === 'Daily Muster Roll Call') {
              continue;
            }
            const id = `${log.workerName.toLowerCase().replace(/\s+/g, '_')}_${log.workerTrade.toLowerCase().replace(/\s+/g, '_')}`;
            if (!byWorker.has(id)) {
              byWorker.set(id, {
                id,
                fullName: log.workerName,
                trade: log.workerTrade,
                phone: '',
                isActive: true,
              });
            }
          }
          return Array.from(byWorker.values());
        }),
      );
  }

  override getAttendance(
    projectId: string,
    date: string,
  ): Observable<readonly AttendanceRecord[]> {
    return this.api
      .get<readonly BackendAttendanceLog[]>(
        `/supervisor/projects/${projectId}/attendance`,
        { params: date ? { workDate: date } : undefined },
      )
      .pipe(map((logs) => logs.map(mapAttendanceLog)));
  }

  override saveAttendanceBatch(
    projectId: string,
    date: string,
    entries: readonly SupervisorAttendanceEntryPayload[],
  ): Observable<CommandReceipt> {
    const presentEntries = entries.filter((e) => e.status !== 'Absent');
    const checkInCalls = presentEntries.map((entry) =>
      this.api.post<BackendAttendanceLog>(
        `/supervisor/projects/${projectId}/attendance/check-in`,
        {
          workDate: date,
          workerName: entry.workerName,
          workerTrade: entry.trade,
          shiftType: entry.status === 'HalfDay' ? 'HalfDay' : 'FullDay',
          hoursWorked: Math.max(0.5, entry.hoursWorked || 8),
          notes: entry.auditReason?.trim() || null,
        },
      ),
    );

    const musterCall =
      presentEntries.length > 0
        ? [
            this.recordMuster(
              projectId,
              date,
              presentEntries.length,
              `Batch roll call (${presentEntries.length} active workers)`,
            ),
          ]
        : [];

    const allCalls = [...checkInCalls, ...musterCall];
    if (allCalls.length === 0) {
      return of({
        status: 'Saved',
        message: 'No present workers in batch.',
        timestampUtc: new Date().toISOString(),
      });
    }

    return forkJoin(allCalls).pipe(
      map(() => ({
        status: 'Saved',
        resourceId: projectId,
        message: `${presentEntries.length} attendance check-in(s) saved.`,
        timestampUtc: new Date().toISOString(),
      })),
    );
  }

  override recordMuster(
    projectId: string,
    date: string,
    headcount: number,
    notes?: string,
  ): Observable<AttendanceRecord> {
    return this.api
      .post<BackendAttendanceLog>(
        `/supervisor/projects/${projectId}/attendance/muster`,
        {
          workDate: date,
          headcount: Math.max(1, headcount),
          locationConsent: false,
          notes: notes ?? null,
        },
      )
      .pipe(map(mapAttendanceLog));
  }

  override verifyAttendance(
    projectId: string,
    attendanceLogId: string,
  ): Observable<AttendanceRecord> {
    return this.api
      .post<BackendAttendanceLog>(
        `/contractor/projects/${projectId}/attendance/${attendanceLogId}/verify`,
        {},
      )
      .pipe(map(mapAttendanceLog));
  }

  override getDailyReports(projectId?: string): Observable<readonly DailySiteReport[]> {
    if (projectId) {
      return this.api
        .get<readonly BackendDailyReport[]>(`/projects/${projectId}/daily-reports`)
        .pipe(map((list) => list.map(mapDailyReport)));
    }

    return this.api
      .get<readonly BackendSupervisorAssignedProject[]>('/supervisor/projects')
      .pipe(
        switchMap((projects) => {
          if (projects.length === 0) {
            return of([] as readonly DailySiteReport[]);
          }
          return forkJoin(
            projects.map((p) =>
              this.getDailyReports(p.projectId).pipe(
                catchError(() => of([] as readonly DailySiteReport[])),
              ),
            ),
          ).pipe(map((lists) => lists.flat()));
        }),
      );
  }

  override submitDailyReport(
    payload: SupervisorDailyReportPayload,
  ): Observable<DailySiteReport> {
    return this.api
      .post<BackendDailyReport>(
        `/supervisor/projects/${payload.projectId}/daily-reports`,
        {
          reportDate: payload.reportDate || null,
          weatherSummary: payload.weatherSummary.trim() || 'Clear',
          workSummary: payload.workSummary.trim(),
          crewCount: Math.max(0, Math.round(payload.crewCount ?? 0)),
          materialUsageNotes: payload.materialUsageNotes?.trim() || null,
          delayNotes: payload.blockers?.trim() || null,
          safetyNotes: payload.safetyNotes?.trim() || null,
          evidencePhotos: payload.photoFileName ? [payload.photoFileName] : [],
          submitImmediately: true,
        },
      )
      .pipe(
        switchMap((created) => {
          if (created.status !== 'Draft') {
            return of(mapDailyReport(created));
          }
          return this.api
            .post<BackendDailyReport>(
              `/supervisor/projects/${payload.projectId}/daily-reports/${created.id}/submit`,
              {},
            )
            .pipe(map(mapDailyReport));
        }),
      );
  }

  override publishDailyReport(
    projectId: string,
    reportId: string,
    pmReviewNotes?: string,
  ): Observable<DailySiteReport> {
    return this.api
      .post<BackendDailyReport>(
        `/contractor/projects/${projectId}/daily-reports/${reportId}/publish`,
        { pmReviewNotes: pmReviewNotes ?? null },
      )
      .pipe(map(mapDailyReport));
  }

  override getOpenPurchaseOrders(
    _projectId?: string,
  ): Observable<readonly SupervisorPurchaseOrderItem[]> {
    return of([]);
  }

  override getGateReceipts(projectId?: string): Observable<readonly GoodsReceiptNote[]> {
    if (projectId) {
      return this.api
        .get<readonly BackendGateReceipt[]>(
          `/supervisor/projects/${projectId}/gate-receipts`,
        )
        .pipe(map((list) => list.map(mapGateReceipt)));
    }

    return this.api
      .get<readonly BackendSupervisorAssignedProject[]>('/supervisor/projects')
      .pipe(
        switchMap((projects) => {
          if (projects.length === 0) {
            return of([] as readonly GoodsReceiptNote[]);
          }
          return forkJoin(
            projects.map((p) =>
              this.getGateReceipts(p.projectId).pipe(
                catchError(() => of([] as readonly GoodsReceiptNote[])),
              ),
            ),
          ).pipe(map((lists) => lists.flat()));
        }),
      );
  }

  override logGateReceipt(
    payload: SupervisorGateReceiptPayload,
  ): Observable<GoodsReceiptNote> {
    const totalExpected = Math.max(
      0.01,
      payload.acceptedQty + payload.rejectedQty + payload.damagedQty,
    );
    const condition =
      payload.damagedQty > 0
        ? 'Damaged'
        : payload.rejectedQty > 0 && payload.acceptedQty === 0
          ? 'Rejected'
          : payload.rejectedQty > 0
            ? 'ShortDelivery'
            : 'Good';

    return this.api
      .post<BackendGateReceipt>(
        `/supervisor/projects/${payload.projectId}/gate-receipts`,
        {
          purchaseOrderRef: payload.poId || null,
          supplierName: 'Site Gate Supplier',
          deliveryNoteRef: payload.deliveryNoteNo.trim(),
          itemDescription: payload.notes?.trim() || 'Site Material Delivery',
          unit: 'Units',
          expectedQuantity: totalExpected,
          receivedQuantity: Math.max(0, payload.acceptedQty),
          condition,
          photoUrl: payload.photoFileName || null,
          notes: payload.notes?.trim() || null,
        },
      )
      .pipe(map(mapGateReceipt));
  }

  override getPermittedDrawings(
    projectId?: string,
  ): Observable<readonly SupervisorDrawingItem[]> {
    return this.api
      .get<readonly BackendSupervisorAssignedProject[]>('/supervisor/projects')
      .pipe(
        switchMap((projects) => {
          const targets = projectId
            ? projects.filter((p) => p.projectId === projectId)
            : projects;
          if (targets.length === 0) {
            return of([] as readonly SupervisorDrawingItem[]);
          }

          return forkJoin(
            targets.map((proj) =>
              this.api
                .get<readonly BackendDocumentDetail[]>(`/projects/${proj.projectId}/documents`)
                .pipe(
                  map((docs) =>
                    docs.map((doc) => {
                      const latestRev = doc.revisions[0];
                      return {
                        documentId: doc.id,
                        projectId: doc.projectId,
                        projectTitle: proj.title,
                        title: doc.title,
                        category: mapDocCategoryFromBackend(doc.category),
                        latestRevision: doc.currentRevision,
                        fileName: latestRev?.fileName ?? doc.title,
                        publishedAt: doc.publishedToOwnerAt ?? doc.updatedAt,
                        techReviewedBy: null,
                      } satisfies SupervisorDrawingItem;
                    }),
                  ),
                  catchError(() => of([] as readonly SupervisorDrawingItem[])),
                ),
            ),
          ).pipe(map((lists) => lists.flat()));
        }),
      );
  }

  override getTeamChat(projectId: string): Observable<readonly ChatMessage[]> {
    return this.api
      .get<readonly BackendTeamMessage[]>(`/supervisor/projects/${projectId}/team-messages`)
      .pipe(map((msgs) => msgs.map(mapTeamMessage)));
  }

  override postTeamChat(payload: SupervisorChatPayload): Observable<ChatMessage> {
    const idempotencyKey = `tmsg_${payload.projectId}_${Date.now()}`;
    return this.api
      .post<BackendTeamMessage>(
        `/supervisor/projects/${payload.projectId}/team-messages`,
        {
          messageText: payload.text.trim(),
          attachmentUrl: payload.attachmentName ?? null,
          idempotencyKey,
        },
        { idempotencyKey },
      )
      .pipe(map(mapTeamMessage));
  }
}
