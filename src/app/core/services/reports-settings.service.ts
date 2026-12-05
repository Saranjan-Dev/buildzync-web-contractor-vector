import { Observable } from 'rxjs';
import type {
  AccountSettingsSnapshot,
  AuditLogEvent,
  ChangePasswordPayload,
  CommandReceipt,
  NotificationItem,
  PortfolioReportSnapshot,
  UpdateAccountProfilePayload,
  UpdateCompanySettingsPayload,
} from '../../data/models';

/**
 * Injectable service contract for Portfolio Reports, Audit Log, Notifications, and Settings.
 */
export abstract class ReportsSettingsService {
  abstract getPortfolioReport(): Observable<PortfolioReportSnapshot>;
  abstract getAuditLogs(): Observable<readonly AuditLogEvent[]>;
  abstract getNotifications(): Observable<readonly NotificationItem[]>;
  abstract markNotificationRead(id: string): Observable<CommandReceipt>;
  abstract markAllNotificationsRead(): Observable<CommandReceipt>;

  abstract getSettingsSnapshot(): Observable<AccountSettingsSnapshot>;
  abstract updateAccountProfile(
    payload: UpdateAccountProfilePayload,
  ): Observable<AccountSettingsSnapshot>;
  abstract updateCompanySettings(
    payload: UpdateCompanySettingsPayload,
  ): Observable<AccountSettingsSnapshot>;
  abstract toggleAiFeature(
    featureKey: string,
    enabled: boolean,
  ): Observable<AccountSettingsSnapshot>;
  abstract changePassword(payload: ChangePasswordPayload): Observable<CommandReceipt>;
}
