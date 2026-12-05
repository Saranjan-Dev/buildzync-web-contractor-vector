import { Observable } from 'rxjs';
import type {
  AssignableStaffRole,
  CommandReceipt,
  InviteStaffPayload,
  ManagedStaffInvite,
  ManagedStaffMember,
  RevokeStaffPayload,
  StaffDirectorySnapshot,
  UpdateStaffRolePayload,
} from '../../data/models';

export interface AssignProjectStaffPayload {
  readonly userId: string;
  readonly role?: AssignableStaffRole;
  readonly packageScope?: string;
  readonly canAttestReceipt?: boolean;
  readonly canSubmitDailyReport?: boolean;
}

/**
 * Injectable Staff Management contract aligned to BuildZync API v2.4.
 */
export abstract class StaffManagementService {
  /** GET /v1/contractor/company/staff + invitations + project assignments */
  abstract getStaffDirectory(): Observable<StaffDirectorySnapshot>;

  /** POST /v1/contractor/company/staff/invitations */
  abstract inviteStaff(payload: InviteStaffPayload): Observable<ManagedStaffInvite>;

  /** Resend staff invitation */
  abstract resendInvitation(inviteId: string): Observable<CommandReceipt>;

  /** POST /v1/contractor/company/staff/invitations/{inviteId}/revoke */
  abstract cancelInvitation(inviteId: string): Observable<CommandReceipt>;

  /** POST /v1/contractor/projects/{projectId}/staff-assignments */
  abstract assignProjectStaff(
    projectId: string,
    payload: AssignProjectStaffPayload,
  ): Observable<ManagedStaffMember>;

  /** DELETE /v1/contractor/company/staff/{staffId} */
  abstract deactivateStaffMember(staffId: string): Observable<CommandReceipt>;

  /** Update staff role/scope on project assignment */
  abstract updateStaffRole(payload: UpdateStaffRolePayload): Observable<ManagedStaffMember>;

  /** POST /v1/contractor/projects/{projectId}/staff-assignments/{assignmentId}/revoke */
  abstract revokeStaffAccess(payload: RevokeStaffPayload): Observable<ManagedStaffMember>;
}
