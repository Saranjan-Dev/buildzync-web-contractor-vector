import { Observable } from 'rxjs';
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
} from '../../data/models';

/**
 * Injectable service contract for restricted Site Supervisor & Site Engineer views (`CON-SCR-025..030`).
 * Every DTO is strictly price-redacted (zero LKR, claims, margins, or supplier prices).
 */
export abstract class SiteSupervisorService {
  abstract getDashboard(): Observable<SupervisorDashboardSnapshot>;
  abstract getAssignedSites(): Observable<readonly SupervisorSiteSummary[]>;

  abstract getProjectTasks(projectId?: string): Observable<readonly ProjectTask[]>;
  abstract updateTaskStatus(
    taskId: string,
    payload: SupervisorTaskUpdatePayload,
  ): Observable<ProjectTask>;
  abstract rectifyTask(
    projectId: string,
    taskId: string,
    notes: string,
    evidencePhotos?: readonly string[],
  ): Observable<ProjectTask>;

  abstract getWorkforce(projectId: string): Observable<readonly SupervisorWorkforceItem[]>;
  abstract getAttendance(
    projectId: string,
    date: string,
  ): Observable<readonly AttendanceRecord[]>;
  abstract saveAttendanceBatch(
    projectId: string,
    date: string,
    entries: readonly SupervisorAttendanceEntryPayload[],
  ): Observable<CommandReceipt>;
  abstract recordMuster(
    projectId: string,
    date: string,
    headcount: number,
    notes?: string,
  ): Observable<AttendanceRecord>;
  abstract verifyAttendance(
    projectId: string,
    attendanceLogId: string,
  ): Observable<AttendanceRecord>;

  abstract getDailyReports(projectId?: string): Observable<readonly DailySiteReport[]>;
  abstract submitDailyReport(payload: SupervisorDailyReportPayload): Observable<DailySiteReport>;
  abstract publishDailyReport(
    projectId: string,
    reportId: string,
    pmReviewNotes?: string,
  ): Observable<DailySiteReport>;

  abstract getOpenPurchaseOrders(
    projectId?: string,
  ): Observable<readonly SupervisorPurchaseOrderItem[]>;
  abstract getGateReceipts(projectId?: string): Observable<readonly GoodsReceiptNote[]>;
  abstract logGateReceipt(payload: SupervisorGateReceiptPayload): Observable<GoodsReceiptNote>;

  abstract getPermittedDrawings(projectId?: string): Observable<readonly SupervisorDrawingItem[]>;

  abstract getTeamChat(projectId: string): Observable<readonly ChatMessage[]>;
  abstract postTeamChat(payload: SupervisorChatPayload): Observable<ChatMessage>;
}
