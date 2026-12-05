import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

type BadgeVariant = 'green' | 'amber' | 'red' | 'blue' | 'purple' | 'slate';

const GREEN_STATUSES = new Set([
  'Verified',
  'Active',
  'Approved',
  'DualConfirmed',
  'PaymentVerified',
  'PaidAcknowledged',
  'Completed',
  'Published',
  'PublishedToOwner',
  'OwnerAccepted',
  'Acknowledged',
  'Present',
  'Good',
  'Pass',
  'Selected',
  'Delivered',
]);

const AMBER_STATUSES = new Set([
  'Pending',
  'PendingResponse',
  'PendingInvite',
  'PendingEmailVerification',
  'PendingInviteActivation',
  'UnderVerificationReview',
  'MoreInfoRequested',
  'Submitted',
  'SubmittedForPMReview',
  'SubmittedForAcceptance',
  'RevisionRequested',
  'ReturnedForAmendment',
  'ReturnedForCompletion',
  'ClarificationRequested',
  'OptionsCurated',
  'PaidByOwner',
  'PaidSent',
  'PendingPMReview',
  'HalfDay',
  'InProgress',
  'Tendering',
  'AwardPendingAgreement',
  'OwnerInvitationSent',
  'Assessed',
  'PendingOwnerApproval',
  'PendingOwnerSelection',
  'PartiallyDelivered',
  'MaintenanceStandstill',
]);

const RED_STATUSES = new Set([
  'Rejected',
  'Suspended',
  'Locked',
  'VerificationRevoked',
  'Revoked',
  'Declined',
  'Disputed',
  'Blocked',
  'Damaged',
  'ShortDelivery',
  'Absent',
  'Returned',
  'DefectFlagged',
  'Expired',
  'Cancelled',
  'Fail',
]);

const BLUE_STATUSES = new Set([
  'Accepted',
  'Awarded',
  'Issued',
  'TechChecked',
  'Ordered',
  'Revised',
]);

const PURPLE_STATUSES = new Set([
  'AppealSubmitted',
  'ContractorConfirmed',
  'OwnerConfirmed',
  'PendingContractorConfirmation',
  'PendingOwnerConfirmation',
]);

@Component({
  selector: 'app-status-badge',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="bz-badge" [class]="'bz-badge bz-badge--' + variant()">
      @if (showDot()) {
        <span class="bz-badge__dot" aria-hidden="true"></span>
      }
      <span>{{ displayLabel() }}</span>
    </span>
  `,
  styles: [
    `
      .bz-badge {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 3px 10px;
        border-radius: var(--bz-radius-pill);
        border: 1px solid transparent;
        font-size: 0.6875rem;
        font-weight: 700;
        line-height: 1.3;
        white-space: nowrap;
      }

      .bz-badge__dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: currentColor;
        flex-shrink: 0;
      }

      .bz-badge--green {
        background: var(--bz-success-soft);
        border-color: var(--bz-success-border);
        color: var(--bz-success-text);
      }

      .bz-badge--amber {
        background: var(--bz-warning-soft);
        border-color: var(--bz-warning-border);
        color: var(--bz-warning-text);
      }

      .bz-badge--red {
        background: var(--bz-danger-soft);
        border-color: var(--bz-danger-border);
        color: var(--bz-danger-text);
      }

      .bz-badge--blue {
        background: var(--bz-info-soft);
        border-color: var(--bz-info-border);
        color: var(--bz-info-text);
      }

      .bz-badge--purple {
        background: var(--bz-purple-soft);
        border-color: var(--bz-purple-border);
        color: var(--bz-purple-text);
      }

      .bz-badge--slate {
        background: var(--bz-slate-100);
        border-color: var(--bz-slate-200);
        color: var(--bz-slate-600);
      }
    `,
  ],
})
export class StatusBadgeComponent {
  readonly status = input.required<string>();
  readonly customLabel = input<string>('');
  readonly showDot = input<boolean>(true);

  readonly variant = computed<BadgeVariant>(() => {
    const raw = this.status() ?? '';
    if (GREEN_STATUSES.has(raw)) return 'green';
    if (AMBER_STATUSES.has(raw)) return 'amber';
    if (RED_STATUSES.has(raw)) return 'red';
    if (BLUE_STATUSES.has(raw)) return 'blue';
    if (PURPLE_STATUSES.has(raw)) return 'purple';
    return 'slate';
  });

  readonly displayLabel = computed(() => {
    const custom = (this.customLabel() ?? '').trim();
    return custom.length > 0 ? custom : this.formatLabel(this.status() ?? '');
  });

  private formatLabel(value: string): string {
    return (value ?? '')
      .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
      .trim();
  }
}
