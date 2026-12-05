export type MilestoneStatus =
  | 'Planned'
  | 'InProgress'
  | 'SubmittedForAcceptance'
  | 'Accepted'
  | 'Returned';

export interface Milestone {
  id: string;
  projectId: string;
  workPackageId?: string | null;
  sequenceNo: number;
  title: string;
  plannedStartDate: string;
  plannedEndDate: string;
  weightPercent: number;
  reportedProgressPercent: number;
  acceptedProgressPercent: number;
  status: MilestoneStatus;
  isPublishedToOwner: boolean;
}

export type TaskStatus =
  | 'NotStarted'
  | 'InProgress'
  | 'Blocked'
  | 'SubmittedForPMReview'
  | 'PublishedToOwner'
  | 'OwnerAccepted'
  | 'DefectFlagged';

export interface TaskDefectEvent {
  id: string;
  description: string;
  severity: 'Minor' | 'Major';
  status: 'Open' | 'Rectified' | 'ReinspectedPass';
  reportedAt: string;
  fixPhotoUrl?: string;
}

export interface ProjectTask {
  id: string;
  projectId: string;
  milestoneId: string;
  title: string;
  assignedStaffUserId: string | null;
  assignedStaffName: string | null;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  dueDate: string;
  status: TaskStatus;
  completionNotes?: string;
  evidencePhotoUrls: readonly string[];
  defects: readonly TaskDefectEvent[];
}

export interface RfiRecord {
  id: string;
  projectId: string;
  taskId?: string | null;
  subject: string;
  question: string;
  raisedByName: string;
  status: 'Open' | 'Answered' | 'Closed';
  response?: string | null;
  createdAt: string;
}

export interface WorkforceMember {
  id: string;
  orgId: string;
  fullName: string;
  trade: string;
  phone?: string;
  dailyRateLkr?: number | null;
  isActive: boolean;
}

export type AttendanceStatus = 'Present' | 'HalfDay' | 'Absent';

export interface AttendanceRecord {
  id: string;
  projectId: string;
  workforceMemberId: string;
  workerName: string;
  trade: string;
  date: string;
  status: AttendanceStatus;
  hoursWorked: number;
  auditReason?: string;
  recordedByName: string;
}

export type DailyReportStatus = 'Draft' | 'Submitted' | 'Returned' | 'Published';

export interface DailySiteReport {
  id: string;
  projectId: string;
  reportDate: string;
  weatherSummary: string;
  workSummary: string;
  blockers?: string;
  photoUrls: readonly string[];
  status: DailyReportStatus;
  submittedByName: string;
  pmReviewNote?: string | null;
  submittedAt: string | null;
  publishedAt: string | null;
}

export interface SafetyIncident {
  id: string;
  projectId: string;
  title: string;
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  description: string;
  reportedByName: string;
  reportedAt: string;
  status: 'Open' | 'Investigating' | 'Resolved';
}
