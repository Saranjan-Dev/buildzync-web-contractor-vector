import { Observable } from 'rxjs';
import type {
  CommandReceipt,
  InviteStaffPayload,
  ManagedStaffInvite,
  ManagedStaffMember,
  RevokeStaffPayload,
  StaffDirectorySnapshot,
  UpdateStaffRolePayload,
} from '../../data/models';

/**
 * Injectable Staff Management contract aligned to BuildZync API v2.4.
 *
 * Swap `StaffManagementStubService` for the .NET `StaffManagementApiService` in `app.config.ts`
 * with a single provider line change.
 */
export abstract class StaffManagementService {
  /** GET /v1/contractor/staff */
  abstract getStaffDirectory(): Observable<StaffDirectorySnapshot>;

  /** POST /v1/contractor/staff/invitations */
  abstract inviteStaff(payload: InviteStaffPayload): Observable<ManagedStaffInvite>;

  /** POST /v1/contractor/staff/invitations/{inviteId}/resend */
  abstract resendInvitation(inviteId: string): Observable<CommandReceipt>;

  /** POST /v1/contractor/staff/invitations/{inviteId}/revoke */
  abstract cancelInvitation(inviteId: string): Observable<CommandReceipt>;

  /** PATCH /v1/contractor/projects/{projectId}/staff-assignments/{assignmentId} */
  abstract updateStaffRole(payload: UpdateStaffRolePayload): Observable<ManagedStaffMember>;

  /** POST /v1/contractor/projects/{projectId}/staff-assignments/{assignmentId}/revoke */
  abstract revokeStaffAccess(payload: RevokeStaffPayload): Observable<ManagedStaffMember>;
}
