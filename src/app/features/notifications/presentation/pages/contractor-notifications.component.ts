import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ReportsSettingsService } from '../../../../core/services/reports-settings.service';
import { ToastService } from '../../../../core/services/toast.service';
import type { NotificationItem } from '../../../../data/models';
import { BzIconComponent, EmptyStateComponent, StatusBadgeComponent } from '../../../../shared/components';

@Component({
  selector: 'app-contractor-notifications',
  standalone: true,
  imports: [DatePipe, BzIconComponent, StatusBadgeComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="bz-page-header">
      <div>
        <h1 class="bz-page-title">Notifications Center</h1>
        <p class="bz-page-subtitle">
          Role-scoped commercial, verification, and field execution alerts with authorized deep links.
        </p>
      </div>
      <button
        type="button"
        class="bz-btn bz-btn-secondary bz-btn-sm"
        [disabled]="unreadCount() === 0"
        (click)="markAllRead()"
      >
        <app-bz-icon name="check-circle" [size]="14" />
        <span>Mark All Read</span>
      </button>
    </div>

    <div class="ntf-toolbar">
      <div class="bz-filter-pills">
        <button
          type="button"
          class="bz-pill-btn"
          [class.active]="filter() === 'ALL'"
          (click)="filter.set('ALL')"
        >
          All ({{ items().length }})
        </button>
        <button
          type="button"
          class="bz-pill-btn"
          [class.active]="filter() === 'UNREAD'"
          (click)="filter.set('UNREAD')"
        >
          Unread ({{ unreadCount() }})
        </button>
      </div>
    </div>

    <div class="ntf-list">
      @for (item of visibleItems(); track item.id) {
        <article class="bz-card ntf-card" [class.is-unread]="!item.isRead">
          <div class="ntf-head">
            <div>
              <div class="ntf-badges">
                <app-status-badge [status]="item.isRead ? 'Accepted' : 'Pending'" [customLabel]="item.category" />
                @if (!item.isRead) {
                  <span class="ntf-dot">Unread</span>
                }
              </div>
              <h2 class="bz-card-title">{{ item.title }}</h2>
              <p class="bz-page-subtitle">{{ item.message }}</p>
            </div>
            <span class="ntf-time">{{ item.timestamp | date: 'MMM d, HH:mm' }}</span>
          </div>

          <div class="ntf-actions">
            @if (!item.isRead) {
              <button type="button" class="bz-btn bz-btn-ghost bz-btn-sm" (click)="markRead(item.id)">
                Mark Read
              </button>
            }
            <button type="button" class="bz-btn bz-btn-primary bz-btn-sm" (click)="openDeepLink(item)">
              Open Resource
            </button>
          </div>
        </article>
      } @empty {
        <app-empty-state
          icon="bell"
          title="No Notifications"
          description="You are all caught up across your assigned projects and commercial workflows."
        />
      }
    </div>
  `,
  styles: [
    `
      .ntf-toolbar {
        margin-bottom: 14px;
      }
      .ntf-list {
        display: grid;
        gap: 12px;
      }
      .ntf-card.is-unread {
        border-left: 4px solid var(--bz-orange);
      }
      .ntf-head {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 12px;
        flex-wrap: wrap;
      }
      .ntf-badges {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 6px;
      }
      .ntf-dot {
        font-size: 0.7rem;
        font-weight: 700;
        color: var(--bz-orange-hover);
      }
      .ntf-time {
        font-size: 0.75rem;
        color: var(--bz-text-secondary);
      }
      .ntf-actions {
        margin-top: 12px;
        display: flex;
        justify-content: flex-end;
        gap: 8px;
      }
    `,
  ],
})
export class ContractorNotificationsComponent implements OnInit {
  private readonly reportsService = inject(ReportsSettingsService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly items = signal<readonly NotificationItem[]>([]);
  readonly filter = signal<'ALL' | 'UNREAD'>('ALL');

  readonly unreadCount = computed(() => this.items().filter((i) => !i.isRead).length);
  readonly visibleItems = computed(() =>
    this.filter() === 'UNREAD' ? this.items().filter((i) => !i.isRead) : this.items(),
  );

  ngOnInit(): void {
    this.loadNotifications();
  }

  markRead(id: string): void {
    this.reportsService.markNotificationRead(id).subscribe(() => this.loadNotifications());
  }

  markAllRead(): void {
    this.reportsService.markAllNotificationsRead().subscribe((res) => {
      this.toast.success(res.message ?? 'All notifications marked as read.');
      this.loadNotifications();
    });
  }

  openDeepLink(item: NotificationItem): void {
    if (!item.isRead) {
      this.reportsService.markNotificationRead(item.id).subscribe();
    }
    void this.router.navigate([item.targetRoute], {
      queryParams: item.queryParams,
    });
  }

  private loadNotifications(): void {
    this.reportsService.getNotifications().subscribe({
      next: (list) => this.items.set(list ?? []),
      error: () => this.items.set([]),
    });
  }
}
