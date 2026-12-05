export type LocaleCode = 'en' | 'ta' | 'si';

export interface ApiFieldError {
  field: string;
  code: string;
  message?: string;
}

export interface ApiProblemDetails {
  type?: string;
  title: string;
  status: number;
  detail?: string;
  instance?: string;
  traceId?: string;
  correlationId?: string;
  errorCode?: string;
  errors?: Readonly<Record<string, readonly string[]>>;
  fieldErrors?: readonly ApiFieldError[];
}

export interface ListEnvelope<T> {
  items: readonly T[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface CommandReceipt {
  status: string;
  resourceId?: string;
  resourceVersion?: number;
  correlationId?: string;
  message?: string;
  timestampUtc: string;
}

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastMessage {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
}

export type NotificationCategory =
  | 'Tender'
  | 'Finance'
  | 'Progress'
  | 'Approvals'
  | 'Verification'
  | 'Governance'
  | 'Announcement'
  | 'Tasks';

export interface AppNotification {
  id: string;
  recipientUserId: string;
  title: string;
  message: string;
  category: NotificationCategory;
  targetRoute: string;
  isRead: boolean;
  timestamp: string;
}
