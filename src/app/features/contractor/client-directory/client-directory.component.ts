import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ClientDirectoryService } from '../../../core/services/client-directory.service';
import { ToastService } from '../../../core/services/toast.service';
import type { ClientDirectoryEntry, ClientDirectorySnapshot } from '../../../data/models';
import {
  BzIconComponent,
  DualProgressBarComponent,
  EmptyStateComponent,
  StatusBadgeComponent,
} from '../../../shared/components';

type ClientFilter = 'ALL' | 'ACTIVE' | 'COMPLETED';

@Component({
  selector: 'app-client-directory',
  standalone: true,
  imports: [
    DecimalPipe,
    FormsModule,
    RouterLink,
    BzIconComponent,
    StatusBadgeComponent,
    DualProgressBarComponent,
    EmptyStateComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './client-directory.component.html',
  styleUrl: './client-directory.component.scss',
})
export class ClientDirectoryComponent implements OnInit {
  private readonly clientService = inject(ClientDirectoryService);
  private readonly toast = inject(ToastService);

  readonly loading = signal<boolean>(true);
  readonly snapshot = signal<ClientDirectorySnapshot | null>(null);
  readonly filter = signal<ClientFilter>('ALL');
  readonly searchQuery = signal<string>('');
  readonly selectedClientId = signal<string>('');

  readonly filteredClients = computed<readonly ClientDirectoryEntry[]>(() => {
    const clients = this.snapshot()?.clients ?? [];
    const f = this.filter();
    const q = this.searchQuery().trim().toLowerCase();

    return clients.filter((c) => {
      if (f === 'ACTIVE' && c.activeProjectsCount === 0) return false;
      if (f === 'COMPLETED' && c.completedProjectsCount === 0) return false;
      if (!q) return true;
      return (
        c.fullName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.districts.some((d) => d.toLowerCase().includes(q)) ||
        c.projects.some((p) => p.title.toLowerCase().includes(q))
      );
    });
  });

  readonly selectedClient = computed<ClientDirectoryEntry | null>(() => {
    const list = this.filteredClients();
    const id = this.selectedClientId();
    return list.find((c) => c.id === id) ?? list[0] ?? null;
  });

  ngOnInit(): void {
    this.loadClients();
  }

  loadClients(): void {
    this.loading.set(true);
    this.clientService.getClientDirectory().subscribe({
      next: (data) => {
        const safeData = data ?? {
          verifiedClientsCount: 0,
          activeClientSitesCount: 0,
          completedHandedOverCount: 0,
          clients: [],
        };
        this.snapshot.set(safeData);
        this.selectedClientId.set(safeData.clients[0]?.id ?? '');
        this.loading.set(false);
      },
      error: () => {
        this.snapshot.set({
          verifiedClientsCount: 0,
          activeClientSitesCount: 0,
          completedHandedOverCount: 0,
          clients: [],
        });
        this.selectedClientId.set('');
        this.loading.set(false);
        this.toast.error('Load Failed', 'Unable to fetch client directory.');
      },
    });
  }

  initialsFor(name: string): string {
    return name
      .split(/\s+/)
      .filter((p) => !p.endsWith('.'))
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('');
  }
}
