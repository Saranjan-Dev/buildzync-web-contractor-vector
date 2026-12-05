import { Injectable, inject } from '@angular/core';
import { Observable, delay, of, throwError } from 'rxjs';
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
import { ApiError } from '../http/api-error';
import { AuthSessionService } from './auth-session.service';
import { SiteSupervisorService } from './site-supervisor.service';

const STUB_DELAY_MS = 180;

/**
 * Temporary swappable stub implementation of `SiteSupervisorService`.
 * Enforces strict price-redacted DTOs (zero LKR/financial/supplier-price exposure)
 * and scopes all returned records to the Supervisor's assigned projects.
 */
@Injectable()
export class SiteSupervisorStubService extends SiteSupervisorService {
  private readonly session = inject(AuthSessionService);

  private readonly sites: readonly SupervisorSiteSummary[] = [
    {
      projectId: 'prj_kandy_villa_01',
      title: 'Richmond Hill Courtyard Residence',
      district: 'Kandy',
      category: 'Residential',
      siteAddress: 'No. 42, Richmond Hill Road, Kandy',
      status: 'Active',
      reportedProgressPercent: 68,
      openTasksCount: 3,
      pendingReportsCount: 1,
      assignedRoleLabel: 'Lead Site Supervisor · MEP & Finishes',
    },
    {
      projectId: 'prj_colombo_hub_02',
      title: 'Nawala Boutique Office Annex',
      district: 'Colombo',
      category: 'Commercial',
      siteAddress: 'No. 118, Nawala Road, Nugegoda',
      status: 'Active',
      reportedProgressPercent: 44,
      openTasksCount: 2,
      pendingReportsCount: 1,
      assignedRoleLabel: 'Site Supervisor · Structural Frame',
    },
  ];

  private tasks: ProjectTask[] = [
    {
      id: 'stsk_01',
      projectId: 'prj_kandy_villa_01',
      milestoneId: 'ms_kandy_3',
      title: 'Master Bathroom Membrane Waterproofing & 48h Ponding Test',
      assignedStaffUserId: 'usr_sup_01',
      assignedStaffName: 'Ruwan Jayawardena',
      priority: 'High',
      dueDate: '2026-12-08',
      status: 'SubmittedForPMReview',
      completionNotes: '48-hour ponding check completed; zero dampness on soffit below.',
      evidencePhotoUrls: ['waterproofing-ponding-01.jpg'],
      defects: [],
    },
    {
      id: 'stsk_02',
      projectId: 'prj_kandy_villa_01',
      milestoneId: 'ms_kandy_3',
      title: 'Upper Floor Electrical Conduit & DB Chase Cutting',
      assignedStaffUserId: 'usr_sup_01',
      assignedStaffName: 'Ruwan Jayawardena',
      priority: 'Medium',
      dueDate: '2026-12-10',
      status: 'InProgress',
      completionNotes: 'Bedroom 2 & 3 conduits fixed; awaiting corridor junction boxes.',
      evidencePhotoUrls: ['conduit-chase-01.jpg'],
      defects: [],
    },
    {
      id: 'stsk_03',
      projectId: 'prj_kandy_villa_01',
      milestoneId: 'ms_kandy_3',
      title: 'Rear Boundary Wall Coping & Expansion Joint Sealant',
      assignedStaffUserId: 'usr_sup_01',
      assignedStaffName: 'Ruwan Jayawardena',
      priority: 'High',
      dueDate: '2026-12-06',
      status: 'DefectFlagged',
      completionNotes: 'Rectifying hairline plaster crack near gate pillar.',
      evidencePhotoUrls: ['coping-joint-01.jpg'],
      defects: [
        {
          id: 'def_01',
          description: 'Sealant bead uneven at Panel 4 expansion joint.',
          severity: 'Minor',
          status: 'Open',
          reportedAt: '2026-12-03T11:00:00Z',
        },
      ],
    },
    {
      id: 'stsk_04',
      projectId: 'prj_colombo_hub_02',
      milestoneId: 'ms_prj_colombo_hub_02_2',
      title: 'Second Floor Lift Core Rebar & Formwork Inspection',
      assignedStaffUserId: 'usr_sup_01',
      assignedStaffName: 'Ruwan Jayawardena',
      priority: 'Critical',
      dueDate: '2026-12-07',
      status: 'InProgress',
      completionNotes: '25mm cover blocks placed on all four faces.',
      evidencePhotoUrls: ['lift-core-rebar.jpg'],
      defects: [],
    },
  ];

  private readonly workforceByProject: Record<string, readonly SupervisorWorkforceItem[]> = {
    prj_kandy_villa_01: [
      { id: 'wf_01', fullName: 'Nimal Bandara', trade: 'Master Mason', phone: '+94 77 412 8891', isActive: true },
      { id: 'wf_02', fullName: 'Kumara Wickrama', trade: 'Electrician', phone: '+94 71 294 3310', isActive: true },
      { id: 'wf_03', fullName: 'Selvamathan R.', trade: 'Plumber', phone: '+94 76 801 4421', isActive: true },
      { id: 'wf_04', fullName: 'Asela Fernando', trade: 'Skilled Helper', phone: '+94 77 992 1045', isActive: true },
    ],
    prj_colombo_hub_02: [
      { id: 'wf_05', fullName: 'Priyantha Silva', trade: 'Bar Bender', phone: '+94 77 611 7742', isActive: true },
      { id: 'wf_06', fullName: 'Ramesh K.', trade: 'Formwork Carpenter', phone: '+94 71 840 9920', isActive: true },
      { id: 'wf_07', fullName: 'Dinesh Perera', trade: 'Site Helper', phone: '+94 76 301 5518', isActive: true },
    ],
  };

  private attendanceRecords: AttendanceRecord[] = [
    {
      id: 'att_01',
      projectId: 'prj_kandy_villa_01',
      workforceMemberId: 'wf_01',
      workerName: 'Nimal Bandara',
      trade: 'Master Mason',
      date: '2026-12-05',
      status: 'Present',
      hoursWorked: 8,
      recordedByName: 'Ruwan Jayawardena',
    },
    {
      id: 'att_02',
      projectId: 'prj_kandy_villa_01',
      workforceMemberId: 'wf_02',
      workerName: 'Kumara Wickrama',
      trade: 'Electrician',
      date: '2026-12-05',
      status: 'Present',
      hoursWorked: 8,
      recordedByName: 'Ruwan Jayawardena',
    },
    {
      id: 'att_03',
      projectId: 'prj_kandy_villa_01',
      workforceMemberId: 'wf_03',
      workerName: 'Selvamathan R.',
      trade: 'Plumber',
      date: '2026-12-05',
      status: 'HalfDay',
      hoursWorked: 4,
      auditReason: 'Morning site safety briefing & midday clinic leave',
      recordedByName: 'Ruwan Jayawardena',
    },
  ];

  private dailyReports: DailySiteReport[] = [
    {
      id: 'srep_01',
      projectId: 'prj_kandy_villa_01',
      reportDate: '2026-12-04',
      weatherSummary: 'Clear morning, light afternoon drizzle (28°C)',
      workSummary: 'Completed 48h waterproofing ponding test on master bath; plastered Grid B-D internal walls.',
      blockers: 'Need terrazzo sample confirmation.',
      photoUrls: ['site-daily-20261204.jpg'],
      status: 'Submitted',
      submittedByName: 'Ruwan Jayawardena',
      pmReviewNote: null,
      submittedAt: '2026-12-04T17:15:00Z',
      publishedAt: null,
    },
    {
      id: 'srep_02',
      projectId: 'prj_kandy_villa_01',
      reportDate: '2026-12-03',
      weatherSummary: 'Sunny & dry',
      workSummary: 'Pressure tested PPR risers at 6 bar for 4 hours.',
      photoUrls: ['site-daily-20261203.jpg'],
      status: 'Published',
      submittedByName: 'Ruwan Jayawardena',
      pmReviewNote: 'Approved and published to Owner timeline.',
      submittedAt: '2026-12-03T17:05:00Z',
      publishedAt: '2026-12-03T18:10:00Z',
    },
  ];

  private purchaseOrders: SupervisorPurchaseOrderItem[] = [
    {
      poId: 'po_kandy_101',
      poNumber: 'PO-2026-0412',
      projectId: 'prj_kandy_villa_01',
      projectTitle: 'Richmond Hill Courtyard Residence',
      vendorName: 'Lanka Tiles & Sanitaryware Depot',
      status: 'Issued',
      itemsSummary: 'SikaTop Seal-107 Waterproofing Kits + Cementitious Adhesive',
      orderedQty: 40,
      receivedQty: 0,
      unit: 'Bags/Kits',
      expectedDate: '2026-12-06',
    },
    {
      poId: 'po_colombo_102',
      poNumber: 'PO-2026-0419',
      projectId: 'prj_colombo_hub_02',
      projectTitle: 'Nawala Boutique Office Annex',
      vendorName: 'Kelani Steel & Rebar Distributors',
      status: 'PartiallyReceived',
      itemsSummary: '16mm & 12mm Tor Steel Reinforcement Bars (12m lengths)',
      orderedQty: 180,
      receivedQty: 120,
      unit: 'Bars',
      expectedDate: '2026-12-05',
    },
  ];

  private gateReceipts: GoodsReceiptNote[] = [
    {
      id: 'grn_01',
      projectId: 'prj_colombo_hub_02',
      poId: 'po_colombo_102',
      deliveryNoteNo: 'DN-KS-9924',
      acceptedQty: 120,
      rejectedQty: 0,
      damagedQty: 2,
      photoUrl: 'grn-rebar-delivery-01.jpg',
      notes: '120 straight lengths accepted; 2 bent bars set aside for replacement.',
      attestedByUserId: 'usr_sup_01',
      attestedByName: 'Ruwan Jayawardena',
      attestedRole: 'SiteSupervisor',
      pmDisputed: false,
      receivedAt: '2026-12-03T10:25:00Z',
    },
  ];

  private readonly drawings: readonly SupervisorDrawingItem[] = [
    {
      documentId: 'doc_kandy_01',
      projectId: 'prj_kandy_villa_01',
      projectTitle: 'Richmond Hill Courtyard Residence',
      title: 'A-201 Ground & First Floor Architectural Plans',
      category: 'Architectural',
      latestRevision: 'Rev B',
      fileName: 'A-201_RichmondHill_FloorPlans_RevB.pdf',
      publishedAt: '2026-11-18T10:30:00Z',
      techReviewedBy: 'Eng. Tharindu Silva',
    },
    {
      documentId: 'doc_colombo_01',
      projectId: 'prj_colombo_hub_02',
      projectTitle: 'Nawala Boutique Office Annex',
      title: 'S-108 Lift Core Reinforcement Schedule',
      category: 'Structural',
      latestRevision: 'Rev A',
      fileName: 'S-108_LiftCore_Rebar_RevA.pdf',
      publishedAt: '2026-08-20T10:00:00Z',
      techReviewedBy: 'Eng. Tharindu Silva',
    },
  ];

  private teamMessages: ChatMessage[] = [
    {
      id: 'tmsg_01',
      projectId: 'prj_kandy_villa_01',
      channel: 'InternalTeam',
      senderName: 'Kasun Perera (PM)',
      senderRole: 'ContractorPM',
      text: 'Ruwan, please upload two daylight photos of the waterproofing ponding gauge before 4 PM.',
      timestamp: '2026-12-04T09:15:00Z',
    },
    {
      id: 'tmsg_02',
      projectId: 'prj_kandy_villa_01',
      channel: 'InternalTeam',
      senderName: 'Ruwan Jayawardena',
      senderRole: 'SiteSupervisor',
      text: 'Uploaded ponding photos and marked task Ready for PM Review.',
      timestamp: '2026-12-04T15:40:00Z',
    },
    {
      id: 'tmsg_03',
      projectId: 'prj_colombo_hub_02',
      channel: 'InternalTeam',
      senderName: 'Kasun Perera (PM)',
      senderRole: 'ContractorPM',
      text: 'Kelani Steel balance 60 bars scheduled for morning gate delivery. Attest GRN on arrival.',
      timestamp: '2026-12-04T18:05:00Z',
    },
  ];

  override getDashboard(): Observable<SupervisorDashboardSnapshot> {
    const sites = this.scopedSites();
    this.syncShellProjects(sites);
    const scopedIds = new Set(sites.map((s) => s.projectId));

    const openTasks = this.tasks.filter(
      (t) => scopedIds.has(t.projectId) && t.status !== 'OwnerAccepted',
    ).length;
    const pendingReports = this.dailyReports.filter(
      (r) => scopedIds.has(r.projectId) && (r.status === 'Submitted' || r.status === 'Returned'),
    ).length;
    const openDeliveries = this.purchaseOrders.filter(
      (po) => scopedIds.has(po.projectId) && po.status !== 'Received',
    ).length;

    return of<SupervisorDashboardSnapshot>({
      assignedSites: sites,
      tasksDueTodayCount: openTasks,
      attendanceLoggedToday: this.attendanceRecords.filter((a) => scopedIds.has(a.projectId)).length,
      pendingReportsCount: pendingReports,
      openDeliveriesCount: openDeliveries,
      recentAlerts: [
        'PO-2026-0412 waterproofing kit delivery scheduled for Richmond Hill gate today.',
        '1 minor defect flagged on Rear Boundary Wall Coping — upload rectification photo.',
      ],
    }).pipe(delay(STUB_DELAY_MS));
  }

  override getAssignedSites(): Observable<readonly SupervisorSiteSummary[]> {
    const sites = this.scopedSites();
    this.syncShellProjects(sites);
    return of(sites).pipe(delay(STUB_DELAY_MS));
  }

  override getProjectTasks(projectId?: string): Observable<readonly ProjectTask[]> {
    const allowed = this.allowedProjectIds();
    const list = this.tasks.filter(
      (t) => allowed.has(t.projectId) && (!projectId || t.projectId === projectId),
    );
    return of(list).pipe(delay(STUB_DELAY_MS));
  }

  override updateTaskStatus(
    taskId: string,
    payload: SupervisorTaskUpdatePayload,
  ): Observable<ProjectTask> {
    const existing = this.tasks.find((t) => t.id === taskId);
    if (!existing) {
      return throwError(
        () =>
          new ApiError('Task not found.', 404, {
            title: 'Not Found',
            status: 404,
            detail: 'Task not found in your assigned site scope.',
          }),
      );
    }

    const evidencePhotoUrls = payload.evidencePhotoName?.trim()
      ? [...existing.evidencePhotoUrls, payload.evidencePhotoName.trim()]
      : existing.evidencePhotoUrls;
    const updated: ProjectTask = {
      ...existing,
      status: payload.status,
      completionNotes: payload.completionNotes.trim() || existing.completionNotes,
      evidencePhotoUrls,
    };
    this.tasks = this.tasks.map((task) => (task.id === taskId ? updated : task));

    return of(updated).pipe(delay(STUB_DELAY_MS));
  }

  override getWorkforce(projectId: string): Observable<readonly SupervisorWorkforceItem[]> {
    return of(this.workforceByProject[projectId] ?? []).pipe(delay(STUB_DELAY_MS));
  }

  override getAttendance(projectId: string, date: string): Observable<readonly AttendanceRecord[]> {
    return of(
      this.attendanceRecords.filter((r) => r.projectId === projectId && r.date === date),
    ).pipe(delay(STUB_DELAY_MS));
  }

  override saveAttendanceBatch(
    projectId: string,
    date: string,
    entries: readonly SupervisorAttendanceEntryPayload[],
  ): Observable<CommandReceipt> {
    const recorder = this.session.currentUser()?.fullName || 'Site Supervisor';
    const remaining = this.attendanceRecords.filter(
      (r) => !(r.projectId === projectId && r.date === date),
    );
    const nextRecords: AttendanceRecord[] = entries.map((entry, idx) => ({
      id: `att_${Date.now()}_${idx}`,
      projectId,
      workforceMemberId: entry.workforceMemberId,
      workerName: entry.workerName,
      trade: entry.trade,
      date,
      status: entry.status,
      hoursWorked: entry.hoursWorked,
      auditReason: entry.auditReason,
      recordedByName: recorder,
    }));

    this.attendanceRecords = [...nextRecords, ...remaining];
    return of<CommandReceipt>({
      status: 'Saved',
      message: `Roll call saved for ${entries.length} crew members (${date}).`,
      timestampUtc: new Date().toISOString(),
    }).pipe(delay(STUB_DELAY_MS));
  }

  override getDailyReports(projectId?: string): Observable<readonly DailySiteReport[]> {
    const allowed = this.allowedProjectIds();
    return of(
      this.dailyReports.filter(
        (r) => allowed.has(r.projectId) && (!projectId || r.projectId === projectId),
      ),
    ).pipe(delay(STUB_DELAY_MS));
  }

  override submitDailyReport(payload: SupervisorDailyReportPayload): Observable<DailySiteReport> {
    if (!payload.workSummary.trim()) {
      return throwError(
        () =>
          new ApiError('Work summary is required before submitting a daily report.', 400, {
            title: 'Validation Error',
            status: 400,
            detail: 'Work summary is required before submitting a daily report.',
          }),
      );
    }

    const created: DailySiteReport = {
      id: `srep_${Date.now()}`,
      projectId: payload.projectId,
      reportDate: payload.reportDate,
      weatherSummary: payload.weatherSummary.trim() || 'Clear conditions',
      workSummary: payload.workSummary.trim(),
      blockers: payload.blockers.trim() || undefined,
      photoUrls: payload.photoFileName?.trim() ? [payload.photoFileName.trim()] : [],
      status: 'Submitted',
      submittedByName: this.session.currentUser()?.fullName || 'Site Supervisor',
      pmReviewNote: null,
      submittedAt: new Date().toISOString(),
      publishedAt: null,
    };

    this.dailyReports = [created, ...this.dailyReports];
    return of(created).pipe(delay(STUB_DELAY_MS));
  }

  override getOpenPurchaseOrders(
    projectId?: string,
  ): Observable<readonly SupervisorPurchaseOrderItem[]> {
    const allowed = this.allowedProjectIds();
    return of(
      this.purchaseOrders.filter(
        (po) => allowed.has(po.projectId) && (!projectId || po.projectId === projectId),
      ),
    ).pipe(delay(STUB_DELAY_MS));
  }

  override getGateReceipts(projectId?: string): Observable<readonly GoodsReceiptNote[]> {
    const allowed = this.allowedProjectIds();
    return of(
      this.gateReceipts.filter(
        (grn) => allowed.has(grn.projectId) && (!projectId || grn.projectId === projectId),
      ),
    ).pipe(delay(STUB_DELAY_MS));
  }

  override logGateReceipt(payload: SupervisorGateReceiptPayload): Observable<GoodsReceiptNote> {
    if (!payload.deliveryNoteNo.trim() || payload.acceptedQty < 0) {
      return throwError(
        () =>
          new ApiError('Valid supplier delivery note number is required.', 400, {
            title: 'Validation Error',
            status: 400,
            detail: 'Valid supplier delivery note number is required.',
          }),
      );
    }

    const user = this.session.currentUser();
    const created: GoodsReceiptNote = {
      id: `grn_${Date.now()}`,
      projectId: payload.projectId,
      poId: payload.poId,
      deliveryNoteNo: payload.deliveryNoteNo.trim(),
      acceptedQty: payload.acceptedQty,
      rejectedQty: payload.rejectedQty,
      damagedQty: payload.damagedQty,
      photoUrl: payload.photoFileName.trim() || 'gate-receipt-photo.jpg',
      notes: payload.notes.trim(),
      attestedByUserId: user?.id ?? 'usr_sup_01',
      attestedByName: user?.fullName ?? 'Site Supervisor',
      attestedRole: 'SiteSupervisor',
      pmDisputed: false,
      receivedAt: new Date().toISOString(),
    };

    this.gateReceipts = [created, ...this.gateReceipts];
    this.purchaseOrders = this.purchaseOrders.map((po) => {
      if (po.poId !== payload.poId) return po;
      const nextReceived = po.receivedQty + payload.acceptedQty;
      const nextStatus = nextReceived >= po.orderedQty ? 'Received' : 'PartiallyReceived';
      return { ...po, receivedQty: nextReceived, status: nextStatus };
    });

    return of(created).pipe(delay(STUB_DELAY_MS));
  }

  override getPermittedDrawings(projectId?: string): Observable<readonly SupervisorDrawingItem[]> {
    const allowed = this.allowedProjectIds();
    return of(
      this.drawings.filter(
        (d) => allowed.has(d.projectId) && (!projectId || d.projectId === projectId),
      ),
    ).pipe(delay(STUB_DELAY_MS));
  }

  override getTeamChat(projectId: string): Observable<readonly ChatMessage[]> {
    return of(this.teamMessages.filter((m) => m.projectId === projectId)).pipe(
      delay(STUB_DELAY_MS),
    );
  }

  override postTeamChat(payload: SupervisorChatPayload): Observable<ChatMessage> {
    if (!payload.text.trim()) {
      return throwError(
        () =>
          new ApiError('Message text cannot be empty.', 400, {
            title: 'Validation Error',
            status: 400,
            detail: 'Message text cannot be empty.',
          }),
      );
    }

    const user = this.session.currentUser();
    const created: ChatMessage = {
      id: `tmsg_${Date.now()}`,
      projectId: payload.projectId,
      channel: 'InternalTeam',
      senderName: user?.fullName ?? 'Site Supervisor',
      senderRole: user?.accountCategory ?? 'SiteSupervisor',
      text: payload.text.trim(),
      attachmentName: payload.attachmentName?.trim() || undefined,
      timestamp: new Date().toISOString(),
    };

    this.teamMessages = [...this.teamMessages, created];
    return of(created).pipe(delay(130));
  }

  private allowedProjectIds(): Set<string> {
    const assigned = this.session.assignedProjectIds();
    if (assigned.length > 0) {
      return new Set(assigned);
    }
    return new Set(this.sites.map((s) => s.projectId));
  }

  private scopedSites(): readonly SupervisorSiteSummary[] {
    const allowed = this.allowedProjectIds();
    return this.sites.filter((s) => allowed.has(s.projectId));
  }

  private syncShellProjects(sites: readonly SupervisorSiteSummary[]): void {
    this.session.setActiveProjectsSummary(
      sites.map((s) => ({ id: s.projectId, title: s.title, status: s.status })),
    );
  }
}
