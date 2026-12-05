import { Injectable, inject } from '@angular/core';
import { Observable, delay, of, throwError } from 'rxjs';
import type {
  CreatePrivateProjectPayload,
  PrivateOwnerInvite,
  Project,
  SendOwnerInvitePayload,
} from '../../data/models';
import { ApiError } from '../http/api-error';
import { AuthSessionService } from './auth-session.service';
import { ProjectPortfolioService } from './project-portfolio.service';

const STUB_DELAY_MS = 220;

/**
 * Temporary swappable stub implementation of `ProjectPortfolioService`.
 * Aligned to BuildZync API v2.4 project portfolio endpoints & DTOs.
 */
@Injectable()
export class ProjectPortfolioStubService extends ProjectPortfolioService {
  private readonly session = inject(AuthSessionService);

  private projects: Project[] = [
    {
      id: 'prj_kandy_villa_01',
      title: 'Richmond Hill Courtyard Residence',
      category: 'Residential',
      district: 'Kandy',
      privateSiteAddress: 'No. 42, Richmond Hill Road, Kandy',
      unlockedSiteAddress: 'No. 42, Richmond Hill Road, Kandy',
      sizeDescription: '3,450 sq.ft · Two-Storey Modern Tropical',
      scopeSummary:
        'Complete turnkey structural, architectural finishes, MEP installations, rainwater harvesting, and boundary wall works.',
      ownerUserId: 'usr_owner_01',
      ownerName: 'Dr. Nalin Wickramasinghe',
      awardedOrgId: 'org_apex_01',
      awardedContractorName: 'BuildZync Contracting Firm',
      originType: 'OwnerOriginated',
      ownerLinked: true,
      ownerBudgetLkr: 44000000,
      isBudgetDisclosed: true,
      originalContractLkr: 42500000,
      approvedContractLkr: 43850000,
      requestedStartDate: '2026-04-10',
      targetCompletionDate: '2027-02-28',
      status: 'Active',
      coverImageUrl: '',
      attachments: [],
      scopeVersion: 2,
      agreementVersion: 1,
      reportedProgressPercent: 68,
      acceptedProgressPercent: 61,
      lastUpdatedAt: '2026-12-03T09:15:00Z',
      createdAt: '2026-03-01T08:00:00Z',
    },
    {
      id: 'prj_colombo_hub_02',
      title: 'Nawala Boutique Office Annex',
      category: 'Commercial',
      district: 'Colombo',
      privateSiteAddress: 'No. 118, Nawala Road, Nugegoda',
      unlockedSiteAddress: 'No. 118, Nawala Road, Nugegoda',
      sizeDescription: '5,200 sq.ft · 3-Storey Commercial Fit-Out',
      scopeSummary:
        'Reinforced concrete frame, curtain wall facade, passenger lift shaft, fire-rated stair core, and solar-ready roof deck.',
      ownerUserId: 'usr_owner_02',
      ownerName: 'Senarath Holdings (Pvt) Ltd',
      awardedOrgId: 'org_apex_01',
      awardedContractorName: 'BuildZync Contracting Firm',
      originType: 'OwnerOriginated',
      ownerLinked: true,
      ownerBudgetLkr: 78000000,
      isBudgetDisclosed: true,
      originalContractLkr: 76400000,
      approvedContractLkr: 76400000,
      requestedStartDate: '2026-06-01',
      targetCompletionDate: '2027-06-30',
      status: 'Active',
      coverImageUrl: '',
      attachments: [],
      scopeVersion: 1,
      agreementVersion: 1,
      reportedProgressPercent: 44,
      acceptedProgressPercent: 40,
      lastUpdatedAt: '2026-12-04T14:30:00Z',
      createdAt: '2026-05-12T10:20:00Z',
    },
    {
      id: 'prj_galle_eco_03',
      title: 'Unawatuna Eco-Villa Retrofit',
      category: 'Eco Villas',
      district: 'Galle',
      privateSiteAddress: 'Lot 14, Rumassala South, Unawatuna',
      sizeDescription: '2,800 sq.ft · Coastal Renovation & Pool Deck',
      scopeSummary:
        'Structural timber roof restoration, saltwater plunge pool, lime-plaster finishes, and off-grid solar inverter integration.',
      ownerUserId: null,
      ownerName: 'Anushka De Silva (Invite Pending)',
      awardedOrgId: 'org_apex_01',
      awardedContractorName: 'BuildZync Contracting Firm',
      originType: 'ContractorOriginated',
      ownerLinked: false,
      ownerBudgetLkr: null,
      isBudgetDisclosed: false,
      originalContractLkr: 26800000,
      approvedContractLkr: null,
      requestedStartDate: '2027-01-15',
      targetCompletionDate: '2027-09-15',
      status: 'DraftPrivate',
      coverImageUrl: '',
      attachments: [],
      scopeVersion: 1,
      agreementVersion: 0,
      reportedProgressPercent: 0,
      acceptedProgressPercent: 0,
      lastUpdatedAt: '2026-12-02T11:00:00Z',
      createdAt: '2026-11-28T07:45:00Z',
    },
    {
      id: 'prj_negombo_res_04',
      title: 'Kochchikade Family Residence',
      category: 'Residential',
      district: 'Gampaha',
      privateSiteAddress: 'No. 19, Lagoon View Lane, Kochchikade',
      unlockedSiteAddress: 'No. 19, Lagoon View Lane, Kochchikade',
      sizeDescription: '2,650 sq.ft · Single-Storey Contemporary',
      scopeSummary:
        'Turnkey 3-bedroom residence with landscaped courtyard, custom teak joinery, and automated gate system.',
      ownerUserId: 'usr_owner_03',
      ownerName: 'Mahesh & Dilini Perera',
      awardedOrgId: 'org_apex_01',
      awardedContractorName: 'BuildZync Contracting Firm',
      originType: 'OwnerOriginated',
      ownerLinked: true,
      ownerBudgetLkr: 31000000,
      isBudgetDisclosed: true,
      originalContractLkr: 29900000,
      approvedContractLkr: 30450000,
      requestedStartDate: '2025-11-01',
      targetCompletionDate: '2026-10-15',
      status: 'Completed',
      coverImageUrl: '',
      attachments: [],
      scopeVersion: 1,
      agreementVersion: 2,
      reportedProgressPercent: 100,
      acceptedProgressPercent: 100,
      lastUpdatedAt: '2026-10-20T16:00:00Z',
      createdAt: '2025-10-05T09:00:00Z',
    },
    {
      id: 'prj_battaramulla_05',
      title: 'Pelawatte Duplex Townhouses',
      category: 'Residential',
      district: 'Colombo',
      privateSiteAddress: 'No. 77, Akuregoda Road, Battaramulla',
      unlockedSiteAddress: 'No. 77, Akuregoda Road, Battaramulla',
      sizeDescription: '4,100 sq.ft · Twin Luxury Duplex Units',
      scopeSummary:
        'Full civil, architectural, and MEP package currently undergoing final Owner closeout inspection and handover checklist.',
      ownerUserId: 'usr_owner_01',
      ownerName: 'Dr. Nalin Wickramasinghe',
      awardedOrgId: 'org_apex_01',
      awardedContractorName: 'BuildZync Contracting Firm',
      originType: 'OwnerOriginated',
      ownerLinked: true,
      ownerBudgetLkr: 56000000,
      isBudgetDisclosed: true,
      originalContractLkr: 54200000,
      approvedContractLkr: 55100000,
      requestedStartDate: '2026-01-10',
      targetCompletionDate: '2026-12-20',
      status: 'HandoverPending',
      coverImageUrl: '',
      attachments: [],
      scopeVersion: 1,
      agreementVersion: 1,
      reportedProgressPercent: 98,
      acceptedProgressPercent: 95,
      lastUpdatedAt: '2026-12-04T08:40:00Z',
      createdAt: '2025-12-12T08:00:00Z',
    },
  ];

  private ownerInvites: PrivateOwnerInvite[] = [
    {
      id: 'oinv_001',
      projectId: 'prj_galle_eco_03',
      projectTitle: 'Unawatuna Eco-Villa Retrofit',
      orgId: 'org_apex_01',
      orgName: 'BuildZync Contracting Firm',
      invitedOwnerEmail: 'anushka.desilva@coastalvillas.lk',
      invitedOwnerName: 'Anushka De Silva',
      sharedScopeNote: 'Draft BOQ & retrofit schedule prepared for your review in the BuildZync Owner App.',
      status: 'Pending',
      sentAt: '2026-12-01T10:30:00Z',
      expiresAt: '2026-12-15T10:30:00Z',
    },
  ];

  override getProjects(): Observable<readonly Project[]> {
    this.syncShellSummary();
    return of([...this.projects]).pipe(delay(STUB_DELAY_MS));
  }

  override getProjectById(projectId: string): Observable<Project> {
    const found = this.projects.find((p) => p.id === projectId);
    if (!found) {
      return throwError(
        () =>
          new ApiError('Project not found in your organisation portfolio.', 404, {
            title: 'Project Not Found',
            status: 404,
            detail: `No project with id "${projectId}" was found.`,
          }),
      );
    }
    return of(found).pipe(delay(STUB_DELAY_MS));
  }

  override createPrivateProject(payload: CreatePrivateProjectPayload): Observable<Project> {
    if (!payload.title.trim() || !payload.district.trim()) {
      return throwError(
        () =>
          new ApiError('Project title and district are required.', 400, {
            title: 'Validation Error',
            status: 400,
            detail: 'Project title and district are required.',
          }),
      );
    }

    const nowIso = new Date().toISOString();
    const org = this.session.currentOrg();
    const created: Project = {
      id: `prj_priv_${Date.now()}`,
      title: payload.title.trim(),
      category: payload.category,
      district: payload.district.trim(),
      privateSiteAddress: payload.privateSiteAddress.trim(),
      sizeDescription: payload.sizeDescription.trim() || 'Custom Scope',
      scopeSummary: payload.scopeSummary.trim(),
      ownerUserId: null,
      ownerName: null,
      awardedOrgId: org?.id ?? 'org_apex_01',
      awardedContractorName: org?.tradingName ?? 'BuildZync Contracting Firm',
      originType: 'ContractorOriginated',
      ownerLinked: false,
      ownerBudgetLkr: null,
      isBudgetDisclosed: false,
      originalContractLkr: payload.originalContractLkr,
      approvedContractLkr: null,
      requestedStartDate: payload.requestedStartDate,
      targetCompletionDate: payload.targetCompletionDate,
      status: 'DraftPrivate',
      coverImageUrl: '',
      attachments: [],
      scopeVersion: 1,
      agreementVersion: 0,
      reportedProgressPercent: 0,
      acceptedProgressPercent: 0,
      lastUpdatedAt: nowIso,
      createdAt: nowIso,
    };

    this.projects = [created, ...this.projects];
    this.syncShellSummary();
    return of(created).pipe(delay(STUB_DELAY_MS));
  }

  override getOwnerInvites(): Observable<readonly PrivateOwnerInvite[]> {
    return of([...this.ownerInvites]).pipe(delay(STUB_DELAY_MS));
  }

  override sendOwnerInvite(payload: SendOwnerInvitePayload): Observable<PrivateOwnerInvite> {
    const project = this.projects.find((p) => p.id === payload.projectId);
    if (!project) {
      return throwError(
        () =>
          new ApiError('Selected project does not exist.', 404, {
            title: 'Project Not Found',
            status: 404,
            detail: 'Cannot dispatch owner invitation for an unknown project.',
          }),
      );
    }

    const nowIso = new Date().toISOString();
    const expiresIso = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();
    const org = this.session.currentOrg();

    const invite: PrivateOwnerInvite = {
      id: `oinv_${Date.now()}`,
      projectId: project.id,
      projectTitle: project.title,
      orgId: org?.id ?? 'org_apex_01',
      orgName: org?.tradingName ?? 'BuildZync Contracting Firm',
      invitedOwnerEmail: payload.invitedOwnerEmail.trim().toLowerCase(),
      invitedOwnerName: payload.invitedOwnerName.trim(),
      sharedScopeNote: payload.sharedScopeNote.trim(),
      status: 'Pending',
      sentAt: nowIso,
      expiresAt: expiresIso,
    };

    this.ownerInvites = [invite, ...this.ownerInvites];
    this.projects = this.projects.map((p) =>
      p.id === project.id
        ? {
            ...p,
            ownerName: `${invite.invitedOwnerName} (Invite Sent)`,
            status: p.status === 'DraftPrivate' ? 'OwnerInvitationSent' : p.status,
            lastUpdatedAt: nowIso,
          }
        : p,
    );
    this.syncShellSummary();

    return of(invite).pipe(delay(STUB_DELAY_MS));
  }

  private syncShellSummary(): void {
    const active = this.projects
      .filter((p) => p.status === 'Active' || p.status === 'HandoverPending')
      .map((p) => ({ id: p.id, title: p.title, status: p.status }));
    this.session.setActiveProjectsSummary(active);
  }
}
