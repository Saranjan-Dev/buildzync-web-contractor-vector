import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthSessionService } from '../../../core/services/auth-session.service';
import { ReportsSettingsService } from '../../../core/services/reports-settings.service';
import { ToastService } from '../../../core/services/toast.service';
import type {
  AccountSettingsSnapshot,
  AuditLogCategory,
  AuditLogEvent,
  LocaleCode,
  PortfolioReportSnapshot,
} from '../../../data/models';
import {
  BzIconComponent,
  DualProgressBarComponent,
  EmptyStateComponent,
  StatusBadgeComponent,
} from '../../../shared/components';

export type ReportsSettingsTab = 'reports' | 'audit' | 'settings';

@Component({
  selector: 'app-reports-settings',
  standalone: true,
  imports: [
    DatePipe,
    DecimalPipe,
    FormsModule,
    RouterLink,
    BzIconComponent,
    StatusBadgeComponent,
    DualProgressBarComponent,
    EmptyStateComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './reports-settings.component.html',
  styleUrl: './reports-settings.component.scss',
})
export class ReportsSettingsComponent implements OnInit {
  private readonly reportsService = inject(ReportsSettingsService);
  private readonly session = inject(AuthSessionService);
  private readonly toast = inject(ToastService);

  readonly initialTab = input<ReportsSettingsTab>('settings');
  readonly tab = input<string>('');

  readonly isPm = this.session.isPm;
  readonly activeTab = signal<ReportsSettingsTab>('settings');
  readonly saving = signal<boolean>(false);

  readonly reportSnapshot = signal<PortfolioReportSnapshot | null>(null);
  readonly auditLogs = signal<readonly AuditLogEvent[]>([]);
  readonly settings = signal<AccountSettingsSnapshot | null>(null);

  // Audit filters
  readonly auditCategory = signal<'All' | AuditLogCategory>('All');
  readonly auditSearch = signal<string>('');

  // Profile form fields
  readonly fullName = signal<string>('');
  readonly phone = signal<string>('');
  readonly titleLabel = signal<string>('');
  readonly preferredLocale = signal<LocaleCode>('en');

  // Company form fields (PM only)
  readonly tradingName = signal<string>('');
  readonly primaryDistrict = signal<string>('Colombo');

  // Password form fields
  readonly currentPassword = signal<string>('');
  readonly newPassword = signal<string>('');

  readonly auditCategories: readonly ('All' | AuditLogCategory)[] = [
    'All',
    'Commercial',
    'Execution',
    'Staff',
    'Verification',
    'AI',
    'Security',
  ];

  readonly visibleTabs = computed<{ key: ReportsSettingsTab; label: string }[]>(() => {
    if (!this.isPm()) {
      return [{ key: 'settings', label: 'Account & Preferences' }];
    }
    return [
      { key: 'reports', label: 'Reports Overview' },
      { key: 'audit', label: 'Audit Log' },
      { key: 'settings', label: 'Company & Account Settings' },
    ];
  });

  readonly filteredAuditLogs = computed(() => {
    const cat = this.auditCategory();
    const q = this.auditSearch().trim().toLowerCase();
    return this.auditLogs().filter((ev) => {
      if (cat !== 'All' && ev.category !== cat) return false;
      if (!q) return true;
      return (
        ev.action.toLowerCase().includes(q) ||
        ev.actorName.toLowerCase().includes(q) ||
        ev.detail.toLowerCase().includes(q) ||
        (ev.projectTitle?.toLowerCase().includes(q) ?? false)
      );
    });
  });

  constructor() {
    effect(() => {
      const requested = (this.tab() || this.initialTab() || 'settings').toLowerCase();
      if (!this.isPm()) {
        this.activeTab.set('settings');
      } else if (requested === 'reports' || requested === 'audit' || requested === 'settings') {
        this.activeTab.set(requested);
      }
    });
  }

  ngOnInit(): void {
    this.reportsService.getSettingsSnapshot().subscribe({
      next: (snap) => this.hydrateSettings(snap),
      error: () => {
        this.toast.error('Settings Load Failed', 'Unable to fetch account settings.');
      },
    });
    if (this.isPm()) {
      this.reportsService.getPortfolioReport().subscribe({
        next: (rep) => this.reportSnapshot.set(rep),
        error: () => {
          this.reportSnapshot.set({
            totalContractValueLkr: 0,
            totalVerifiedCashLkr: 0,
            totalPendingClaimsLkr: 0,
            averagePhysicalProgress: 0,
            activeProjectsCount: 0,
            completedProjectsCount: 0,
            rows: [],
          });
        },
      });
      this.reportsService.getAuditLogs().subscribe({
        next: (logs) => this.auditLogs.set(logs ?? []),
        error: () => this.auditLogs.set([]),
      });
    }
  }

  exportCsv(): void {
    const snap = this.reportSnapshot();
    if (!snap) return;

    const header = 'Project ID,Title,District,Status,Contract Value LKR,Verified Cash LKR,Pending Claims LKR,Physical %,Accepted %\n';
    const body = snap.rows
      .map(
        (r) =>
          `"${r.projectId}","${r.title}","${r.district}","${r.status}",${r.contractValueLkr},${r.verifiedCashLkr},${r.pendingClaimsLkr},${r.reportedProgressPercent},${r.acceptedProgressPercent}`,
      )
      .join('\n');

    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'buildzync-contractor-portfolio-report.csv';
    link.click();
    URL.revokeObjectURL(url);
    this.toast.success('Portfolio summary CSV exported.');
  }

  saveProfile(): void {
    this.saving.set(true);
    this.reportsService
      .updateAccountProfile({
        fullName: this.fullName(),
        phone: this.phone(),
        titleLabel: this.titleLabel(),
        preferredLocale: this.preferredLocale(),
      })
      .subscribe({
        next: (snap) => {
          this.hydrateSettings(snap);
          this.saving.set(false);
          this.toast.success('Personal profile & language preference saved.');
        },
        error: (err) => {
          this.saving.set(false);
          this.toast.error(err?.message || 'Unable to save profile.');
        },
      });
  }

  saveCompany(): void {
    if (!this.isPm()) return;
    this.saving.set(true);
    this.reportsService
      .updateCompanySettings({
        tradingName: this.tradingName(),
        primaryDistrict: this.primaryDistrict(),
      })
      .subscribe({
        next: (snap) => {
          this.hydrateSettings(snap);
          this.saving.set(false);
          this.toast.success('Company trading preferences updated.');
        },
        error: (err) => {
          this.saving.set(false);
          this.toast.error(err?.message || 'Unable to update company settings.');
        },
      });
  }

  toggleAiSwitch(key: string, enabled: boolean): void {
    this.reportsService.toggleAiFeature(key, enabled).subscribe({
      next: (snap) => {
        this.settings.set(snap);
        this.toast.info(`AI feature ${enabled ? 'enabled' : 'disabled'}.`);
      },
    });
  }

  updatePassword(): void {
    this.saving.set(true);
    this.reportsService
      .changePassword({
        currentPassword: this.currentPassword(),
        newPassword: this.newPassword(),
      })
      .subscribe({
        next: (receipt) => {
          this.saving.set(false);
          this.currentPassword.set('');
          this.newPassword.set('');
          this.toast.success(receipt.message ?? 'Password updated.');
        },
        error: (err) => {
          this.saving.set(false);
          this.toast.error(err?.message || 'Unable to change password.');
        },
      });
  }

  private hydrateSettings(snap: AccountSettingsSnapshot): void {
    this.settings.set(snap);
    this.fullName.set(snap.fullName);
    this.phone.set(snap.phone);
    this.titleLabel.set(snap.titleLabel);
    this.preferredLocale.set(snap.preferredLocale);
    this.tradingName.set(snap.companyTradingName);
    this.primaryDistrict.set(snap.primaryDistrict);
  }
}
