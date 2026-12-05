import { Injectable } from '@angular/core';
import { Observable, delay, of } from 'rxjs';
import type { ClientDirectoryEntry, ClientDirectorySnapshot } from '../../data/models';
import { ClientDirectoryService } from './client-directory.service';

const STUB_DELAY_MS = 220;

/**
 * Temporary swappable stub implementation of `ClientDirectoryService`.
 * Aligned to BuildZync API v2.4 client directory DTOs.
 */
@Injectable()
export class ClientDirectoryStubService extends ClientDirectoryService {
  private readonly clients: readonly ClientDirectoryEntry[] = [
    {
      id: 'cli_owner_01',
      fullName: 'Dr. Nalin Wickramasinghe',
      email: 'nalin.wickramasinghe@kandymed.lk',
      phone: '+94 77 412 8890',
      districts: ['Kandy', 'Colombo'],
      mobileAppSynced: true,
      syncStatusLabel: 'Mobile App Verified',
      totalContractPortfolioLkr: 98950000,
      verifiedCashReceivedLkr: 74200000,
      pendingClaimValueLkr: 6450000,
      activeProjectsCount: 2,
      completedProjectsCount: 0,
      projects: [
        {
          projectId: 'prj_kandy_villa_01',
          title: 'Richmond Hill Courtyard Residence',
          category: 'Residential',
          district: 'Kandy',
          status: 'Active',
          contractValueLkr: 43850000,
          verifiedCashReceivedLkr: 24800000,
          pendingClaimLkr: 4200000,
          reportedProgressPercent: 68,
          acceptedProgressPercent: 61,
          agreementVersion: 1,
          lastUpdatedAt: '2026-12-03T09:15:00Z',
        },
        {
          projectId: 'prj_battaramulla_05',
          title: 'Pelawatte Duplex Townhouses',
          category: 'Residential',
          district: 'Colombo',
          status: 'HandoverPending',
          contractValueLkr: 55100000,
          verifiedCashReceivedLkr: 49400000,
          pendingClaimLkr: 2250000,
          reportedProgressPercent: 98,
          acceptedProgressPercent: 95,
          agreementVersion: 1,
          lastUpdatedAt: '2026-12-04T08:40:00Z',
        },
      ],
    },
    {
      id: 'cli_owner_02',
      fullName: 'Senarath Holdings (Pvt) Ltd',
      email: 'projects@senarathholdings.lk',
      phone: '+94 11 285 4410',
      districts: ['Colombo'],
      mobileAppSynced: true,
      syncStatusLabel: 'Mobile App Verified',
      totalContractPortfolioLkr: 76400000,
      verifiedCashReceivedLkr: 29100000,
      pendingClaimValueLkr: 8500000,
      activeProjectsCount: 1,
      completedProjectsCount: 0,
      projects: [
        {
          projectId: 'prj_colombo_hub_02',
          title: 'Nawala Boutique Office Annex',
          category: 'Commercial',
          district: 'Colombo',
          status: 'Active',
          contractValueLkr: 76400000,
          verifiedCashReceivedLkr: 29100000,
          pendingClaimLkr: 8500000,
          reportedProgressPercent: 44,
          acceptedProgressPercent: 40,
          agreementVersion: 1,
          lastUpdatedAt: '2026-12-04T14:30:00Z',
        },
      ],
    },
    {
      id: 'cli_owner_03',
      fullName: 'Mahesh & Dilini Perera',
      email: 'mahesh.perera@gmail.com',
      phone: '+94 71 908 3321',
      districts: ['Gampaha'],
      mobileAppSynced: true,
      syncStatusLabel: 'Mobile App Verified',
      totalContractPortfolioLkr: 30450000,
      verifiedCashReceivedLkr: 30450000,
      pendingClaimValueLkr: 0,
      activeProjectsCount: 0,
      completedProjectsCount: 1,
      projects: [
        {
          projectId: 'prj_negombo_res_04',
          title: 'Kochchikade Family Residence',
          category: 'Residential',
          district: 'Gampaha',
          status: 'Completed',
          contractValueLkr: 30450000,
          verifiedCashReceivedLkr: 30450000,
          pendingClaimLkr: 0,
          reportedProgressPercent: 100,
          acceptedProgressPercent: 100,
          agreementVersion: 2,
          lastUpdatedAt: '2026-10-20T16:00:00Z',
        },
      ],
    },
    {
      id: 'cli_owner_04',
      fullName: 'Anushka De Silva',
      email: 'anushka.desilva@coastalvillas.lk',
      phone: '+94 77 654 1198',
      districts: ['Galle'],
      mobileAppSynced: false,
      syncStatusLabel: 'Invitation Pending',
      totalContractPortfolioLkr: 26800000,
      verifiedCashReceivedLkr: 0,
      pendingClaimValueLkr: 0,
      activeProjectsCount: 0,
      completedProjectsCount: 0,
      projects: [
        {
          projectId: 'prj_galle_eco_03',
          title: 'Unawatuna Eco-Villa Retrofit',
          category: 'Eco Villas',
          district: 'Galle',
          status: 'DraftPrivate',
          contractValueLkr: 26800000,
          verifiedCashReceivedLkr: 0,
          pendingClaimLkr: 0,
          reportedProgressPercent: 0,
          acceptedProgressPercent: 0,
          agreementVersion: 0,
          lastUpdatedAt: '2026-12-02T11:00:00Z',
        },
      ],
    },
  ];

  override getClientDirectory(): Observable<ClientDirectorySnapshot> {
    const verifiedClientsCount = this.clients.filter((c) => c.mobileAppSynced).length;
    const activeClientSitesCount = this.clients.reduce((sum, c) => sum + c.activeProjectsCount, 0);
    const completedHandedOverCount = this.clients.reduce(
      (sum, c) => sum + c.completedProjectsCount,
      0,
    );

    return of<ClientDirectorySnapshot>({
      verifiedClientsCount,
      activeClientSitesCount,
      completedHandedOverCount,
      clients: [...this.clients],
    }).pipe(delay(STUB_DELAY_MS));
  }
}
