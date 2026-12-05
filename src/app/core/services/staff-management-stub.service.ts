import { Injectable, inject } from '@angular/core';
import { Observable, delay, of, throwError } from 'rxjs';
import type {
  CommandReceipt,
  InviteStaffPayload,
  ManagedStaffInvite,
  ManagedStaffMember,
  RevokeStaffPayload,
  StaffDirectorySnapshot,
  UpdateStaffRolePayload,
} from '../../data/models';
import { ApiError } from '../http/api-error';
import { AuthSessionService } from './auth-session.service';
import { StaffManagementService } from './staff-management.service';

const STUB_DELAY_MS = 220;

/**
 * Temporary swappable stub implementation of `StaffManagementService`.
 * Enforces project-scoped staff access, role assignment, and mandatory audit-reason revocation
 * with `tokenVersion` increment.
 */
@Injectable()
export class StaffManagementStubService extends StaffManagementService {
  private readonly session = inject(AuthSessionService);

  private readonly availableProjects = [
    {
      id: 'prj_kandy_villa_01',
      title: 'Richmond Hill Courtyard Residence',
      district: 'Kandy',
      status: 'Active' as const,
    },
    {
      id: 'prj_colombo_hub_02',
      title: 'Nawala Boutique Office Annex',
      district: 'Colombo',
      status: 'Active' as const,
    },
    {
      id: 'prj_battaramulla_05',
      title: 'Pelawatte Duplex Townhouses',
      district: 'Colombo',
      status: 'HandoverPending' as const,
    },
  ];

  private invitations: ManagedStaffInvite[] = [
    {
      id: 'sinv_001',
      orgId: 'org_apex_01',
      orgName: 'BuildZync Contracting Firm',
      inviteeName: 'Kasun Bandara',
      inviteeEmail: 'kasun.bandara@firm.lk',
      inviteePhone: '+94 76 341 9082',
      role: 'SiteSupervisor',
      assignedProjectIds: ['prj_colombo_hub_02'],
      packageScope: 'Superstructure & Concrete Works',
      canAttestReceipt: true,
      status: 'PendingInvite',
      invitedByPmName: 'Project Manager',
      invitedAt: '2026-12-03T09:10:00Z',
      expiresAt: '2026-12-10T09:10:00Z',
    },
  ];

  private assignments: ManagedStaffMember[] = [
    {
      id: 'asgn_001',
      orgId: 'org_apex_01',
      userId: 'usr_sup_01',
      userName: 'Pradeep Kumara',
      userEmail: 'pradeep.site@firm.lk',
      role: 'SiteSupervisor',
      projectId: 'prj_kandy_villa_01',
      projectTitle: 'Richmond Hill Courtyard Residence',
      packageScope: 'Full Site Execution & Gate Receipts',
      canAttestReceipt: true,
      canSubmitDailyReport: true,
      status: 'Active',
      assignedAt: '2026-04-12T08:00:00Z',
      tokenVersion: 1,
    },
    {
      id: 'asgn_002',
      orgId: 'org_apex_01',
      userId: 'usr_eng_01',
      userName: 'Eng. Tharindu Fernando',
      userEmail: 'tharindu.eng@firm.lk',
      role: 'SiteEngineer',
      projectId: 'prj_colombo_hub_02',
      projectTitle: 'Nawala Boutique Office Annex',
      packageScope: 'Structural QA & Drawing Revisions',
      canAttestReceipt: true,
      canSubmitDailyReport: true,
      status: 'Active',
      assignedAt: '2026-06-02T09:30:00Z',
      tokenVersion: 1,
    },
    {
      id: 'asgn_003',
      orgId: 'org_apex_01',
      userId: 'usr_pm_02',
      userName: 'Dinithi Jayawardena',
      userEmail: 'dinithi.pm@firm.lk',
      role: 'ContractorPM',
      projectId: 'prj_battaramulla_05',
      projectTitle: 'Pelawatte Duplex Townhouses',
      packageScope: 'Commercial Closeout & Handover',
      canAttestReceipt: true,
      canSubmitDailyReport: true,
      status: 'Active',
      assignedAt: '2026-01-15T10:00:00Z',
      tokenVersion: 1,
    },
    {
      id: 'asgn_004',
      orgId: 'org_apex_01',
      userId: 'usr_sup_02',
      userName: 'Suresh Rajapaksa',
      userEmail: 'suresh.site@firm.lk',
      role: 'SiteSupervisor',
      projectId: 'prj_kandy_villa_01',
      projectTitle: 'Richmond Hill Courtyard Residence',
      packageScope: 'Excavation & Substructure',
      canAttestReceipt: false,
      canSubmitDailyReport: true,
      status: 'Revoked',
      assignedAt: '2026-04-12T08:00:00Z',
      revokedAt: '2026-08-19T15:40:00Z',
      revokedReason: 'Substructure phase completed and reassigned to external contract.',
      tokenVersion: 2,
    },
  ];

  override getStaffDirectory(): Observable<StaffDirectorySnapshot> {
    return of<StaffDirectorySnapshot>({
      invitations: [...this.invitations],
      assignments: [...this.assignments],
      availableProjects: [...this.availableProjects],
    }).pipe(delay(STUB_DELAY_MS));
  }

  override inviteStaff(payload: InviteStaffPayload): Observable<ManagedStaffInvite> {
    if (!payload.inviteeName.trim() || !payload.inviteeEmail.trim()) {
      return throwError(
        () =>
          new ApiError('Staff name and work email are required.', 400, {
            title: 'Validation Error',
            status: 400,
            detail: 'Staff name and work email are required.',
          }),
      );
    }

    if (payload.role !== 'ContractorPM' && payload.assignedProjectIds.length === 0) {
      return throwError(
        () =>
          new ApiError('Select at least one assigned project for field staff.', 400, {
            title: 'Project Scope Required',
            status: 400,
            detail: 'Site Supervisors and Site Engineers must be scoped to at least one project.',
          }),
      );
    }

    const nowIso = new Date().toISOString();
    const expiresIso = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    const org = this.session.currentOrg();
    const user = this.session.currentUser();

    const invite: ManagedStaffInvite = {
      id: `sinv_${Date.now()}`,
      orgId: org?.id ?? 'org_apex_01',
      orgName: org?.tradingName ?? 'BuildZync Contracting Firm',
      inviteeName: payload.inviteeName.trim(),
      inviteeEmail: payload.inviteeEmail.trim().toLowerCase(),
      inviteePhone: payload.inviteePhone.trim(),
      role: payload.role,
      assignedProjectIds: [...payload.assignedProjectIds],
      packageScope: payload.packageScope.trim() || 'General Site Operations',
      canAttestReceipt: payload.canAttestReceipt,
      status: 'PendingInvite',
      invitedByPmName: user?.fullName ?? 'Project Manager',
      invitedAt: nowIso,
      expiresAt: expiresIso,
    };

    this.invitations = [invite, ...this.invitations];
    return of(invite).pipe(delay(STUB_DELAY_MS));
  }

  override resendInvitation(inviteId: string): Observable<CommandReceipt> {
    const exists = this.invitations.some((i) => i.id === inviteId);
    if (!exists) {
      return throwError(
        () =>
          new ApiError('Invitation not found.', 404, {
            title: 'Not Found',
            status: 404,
            detail: 'Invitation not found.',
          }),
      );
    }

    const nowIso = new Date().toISOString();
    this.invitations = this.invitations.map((i) =>
      i.id === inviteId ? { ...i, invitedAt: nowIso, status: 'PendingInvite' } : i,
    );

    return of<CommandReceipt>({
      status: 'Resent',
      resourceId: inviteId,
      message: 'Onboarding token email resent to staff member.',
      timestampUtc: nowIso,
    }).pipe(delay(160));
  }

  override cancelInvitation(inviteId: string): Observable<CommandReceipt> {
    const nowIso = new Date().toISOString();
    this.invitations = this.invitations.map((i) =>
      i.id === inviteId ? { ...i, status: 'Revoked' } : i,
    );

    return of<CommandReceipt>({
      status: 'Revoked',
      resourceId: inviteId,
      message: 'Pending invitation revoked.',
      timestampUtc: nowIso,
    }).pipe(delay(160));
  }

  override updateStaffRole(payload: UpdateStaffRolePayload): Observable<ManagedStaffMember> {
    const current = this.assignments.find((a) => a.id === payload.assignmentId);
    if (!current) {
      return throwError(
        () =>
          new ApiError('Staff assignment not found.', 404, {
            title: 'Not Found',
            status: 404,
            detail: 'Staff assignment not found.',
          }),
      );
    }

    const updated: ManagedStaffMember = {
      ...current,
      role: payload.role,
      packageScope: payload.packageScope.trim() || current.packageScope,
      canAttestReceipt: payload.canAttestReceipt,
      canSubmitDailyReport: payload.canSubmitDailyReport,
    };
    this.assignments = this.assignments.map((a) => (a.id === payload.assignmentId ? updated : a));
    return of(updated).pipe(delay(STUB_DELAY_MS));
  }

  override revokeStaffAccess(payload: RevokeStaffPayload): Observable<ManagedStaffMember> {
    const current = this.assignments.find((a) => a.id === payload.assignmentId);
    if (!current) {
      return throwError(
        () =>
          new ApiError('Staff assignment not found.', 404, {
            title: 'Not Found',
            status: 404,
            detail: 'Staff assignment not found.',
          }),
      );
    }

    if (payload.reason.trim().length < 5) {
      return throwError(
        () =>
          new ApiError('Audit reason must be at least 5 characters.', 400, {
            title: 'Audit Reason Required',
            status: 400,
            detail: 'A mandatory audit reason (min 5 chars) is required to revoke site access.',
          }),
      );
    }

    const nowIso = new Date().toISOString();
    const updated: ManagedStaffMember = {
      ...current,
      status: 'Revoked',
      revokedAt: nowIso,
      revokedReason: payload.reason.trim(),
      tokenVersion: current.tokenVersion + 1,
    };

    this.assignments = this.assignments.map((a) => (a.id === payload.assignmentId ? updated : a));
    return of(updated).pipe(delay(STUB_DELAY_MS));
  }
}
