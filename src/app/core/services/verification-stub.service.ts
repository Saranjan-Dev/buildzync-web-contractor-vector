import { Injectable, inject } from '@angular/core';
import { Observable, delay, of, throwError } from 'rxjs';
import type {
  CompanyProfileUpdateRequest,
  Organisation,
  VerificationEvidenceFile,
  VerificationStatusResponse,
  VerificationSubmission,
  VerificationSubmissionReceipt,
  VerificationSubmitRequest,
  VerificationAppealRequest,
  VerificationCorrectionRequest,
} from '../../data/models';
import { ApiError } from '../http/api-error';
import { AuthSessionService } from './auth-session.service';
import { VerificationService } from './verification.service';

const STUB_DELAY_MS = 260;

/**
 * Temporary swappable stub implementation of `VerificationService`.
 * Aligned to BuildZync API v2.4 verification endpoints & DTOs.
 */
@Injectable()
export class VerificationStubService extends VerificationService {
  private readonly session = inject(AuthSessionService);
  private submissions: VerificationSubmission[] = [];

  override getVerificationStatus(): Observable<VerificationStatusResponse> {
    const org = this.ensureOrganisation();
    const currentSubmission = this.submissions[0] ?? null;

    return of<VerificationStatusResponse>({
      organisation: org,
      currentSubmission,
      submissions: [...this.submissions],
    }).pipe(delay(STUB_DELAY_MS));
  }

  override updateCompanyProfile(request: CompanyProfileUpdateRequest): Observable<Organisation> {
    const current = this.ensureOrganisation();
    const updated: Organisation = {
      ...current,
      legalName: request.legalName.trim(),
      tradingName: request.tradingName.trim(),
      businessRegNo: request.businessRegNo.trim(),
      cidaGrade: request.cidaGrade,
      headOfficeAddress: request.headOfficeAddress.trim(),
      locationSummary: request.locationSummary.trim(),
      experienceYears: request.experienceYears,
      bio: request.bio.trim(),
      serviceCategories: [...request.serviceCategories],
      serviceDistricts: [...request.serviceDistricts],
    };

    this.session.setOrganisation(updated);
    return of(updated).pipe(delay(STUB_DELAY_MS));
  }

  override uploadEvidenceFile(
    file: File,
    docType: string,
  ): Observable<VerificationEvidenceFile> {
    const maxBytes = 10 * 1024 * 1024;
    if (file.size > maxBytes) {
      return throwError(
        () =>
          new ApiError(`${file.name} exceeds the 10 MB maximum upload limit.`, 400, {
            title: 'File Too Large',
            status: 400,
            detail: `${file.name} exceeds the 10 MB maximum upload limit.`,
          }),
      );
    }

    const asset: VerificationEvidenceFile = {
      id: `doc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      assetId: `asset_${Date.now()}`,
      docType,
      fileName: file.name,
      sizeBytes: file.size,
      sizeLabel: this.formatFileSize(file.size),
      mimeType: file.type || 'application/octet-stream',
      uploadedAt: new Date().toISOString(),
    };

    return of(asset).pipe(delay(160));
  }

  override submitVerification(
    request: VerificationSubmitRequest,
  ): Observable<VerificationSubmissionReceipt> {
    if (request.documents.length === 0) {
      return throwError(
        () =>
          new ApiError(
            'At least one compliance document (BRN or CIDA certificate) is required.',
            400,
            {
              title: 'Missing Compliance Evidence',
              status: 400,
              detail: 'At least one compliance document (BRN or CIDA certificate) is required.',
            },
          ),
      );
    }

    const user = this.session.currentUser();
    const currentOrg = this.ensureOrganisation();
    const nowIso = new Date().toISOString();
    const nextVersion = (this.submissions[0]?.currentEvidenceVersion ?? 0) + 1;
    const submissionId = `ver_${Date.now()}`;

    const updatedOrg: Organisation = {
      ...currentOrg,
      legalName: request.profile.legalName.trim(),
      tradingName: request.profile.tradingName.trim(),
      businessRegNo: request.profile.businessRegNo.trim(),
      cidaGrade: request.profile.cidaGrade,
      headOfficeAddress: request.profile.headOfficeAddress.trim(),
      locationSummary: request.profile.locationSummary.trim(),
      experienceYears: request.profile.experienceYears,
      bio: request.profile.bio.trim(),
      serviceCategories: [...request.profile.serviceCategories],
      serviceDistricts: [...request.profile.serviceDistricts],
      verificationState: 'UnderVerificationReview',
      verifiedScopeLabel: 'Submitted for Platform Admin Review',
      rejectionReason: undefined,
    };

    const newSubmission: VerificationSubmission = {
      id: submissionId,
      orgId: updatedOrg.id,
      companyName: updatedOrg.legalName,
      applicantName: user?.fullName ?? 'Contractor PM',
      applicantEmail: user?.email ?? '',
      businessRegNo: updatedOrg.businessRegNo,
      cidaGrade: updatedOrg.cidaGrade,
      accountStateSnapshot: user?.accountState ?? 'Active',
      verificationState: 'UnderVerificationReview',
      currentEvidenceVersion: nextVersion,
      evidenceHistory: [
        {
          version: nextVersion,
          uploadedAt: nowIso,
          files: [...request.documents],
        },
        ...(this.submissions[0]?.evidenceHistory ?? []),
      ],
      checklist: [
        {
          code: 'CHK-BRN',
          label: 'Business Registration (BRN) verified against Registrar of Companies',
          checked: false,
          notes: 'Pending Platform Admin review',
        },
        {
          code: 'CHK-CIDA',
          label: 'CIDA contractor grading verified on national register',
          checked: false,
          notes: 'Pending Platform Admin review',
        },
        {
          code: 'CHK-TAX',
          label: 'Taxpayer Identification Number (TIN) compliance check',
          checked: false,
          notes: 'Pending Platform Admin review',
        },
        {
          code: 'CHK-ID',
          label: 'Authorized signatory identification verified',
          checked: false,
          notes: 'Pending Platform Admin review',
        },
      ],
      decisionHistory: this.submissions[0]?.decisionHistory ?? [],
      submittedAt: nowIso,
    };

    this.submissions = [newSubmission, ...this.submissions];
    this.session.setOrganisation(updatedOrg);

    return of<VerificationSubmissionReceipt>({
      submissionId,
      verificationState: 'UnderVerificationReview',
      evidenceVersion: nextVersion,
      submittedAt: nowIso,
      message: 'Verification package submitted for Platform Admin compliance review.',
    }).pipe(delay(STUB_DELAY_MS));
  }

  override resubmitVerification(
    request: VerificationCorrectionRequest,
  ): Observable<VerificationSubmissionReceipt> {
    if (request.documents.length === 0) {
      return throwError(
        () =>
          new ApiError(
            'Upload at least one corrected compliance document before resubmitting.',
            400,
            {
              title: 'Missing Corrected Evidence',
              status: 400,
              detail: 'Upload at least one corrected compliance document before resubmitting.',
            },
          ),
      );
    }

    const currentOrg = this.ensureOrganisation();
    const nowIso = new Date().toISOString();
    const latest = this.submissions[0];
    const nextVersion = (latest?.currentEvidenceVersion ?? 1) + 1;
    const submissionId = request.submissionId || latest?.id || `ver_${Date.now()}`;

    const updatedOrg: Organisation = {
      ...currentOrg,
      verificationState: 'UnderVerificationReview',
      verifiedScopeLabel: 'Corrections Resubmitted for Review',
      rejectionReason: undefined,
    };

    if (latest) {
      const updatedSubmission: VerificationSubmission = {
        ...latest,
        verificationState: 'UnderVerificationReview',
        currentEvidenceVersion: nextVersion,
        appealStatement: request.notes.trim() || latest.appealStatement,
        evidenceHistory: [
          {
            version: nextVersion,
            uploadedAt: nowIso,
            files: [...request.documents],
          },
          ...latest.evidenceHistory,
        ],
        submittedAt: nowIso,
      };
      this.submissions = [updatedSubmission, ...this.submissions.slice(1)];
    }

    this.session.setOrganisation(updatedOrg);

    return of<VerificationSubmissionReceipt>({
      submissionId,
      verificationState: 'UnderVerificationReview',
      evidenceVersion: nextVersion,
      submittedAt: nowIso,
      message: 'Corrected verification documents resubmitted. Prior evidence history preserved.',
    }).pipe(delay(STUB_DELAY_MS));
  }

  override submitAppeal(
    request: VerificationAppealRequest,
  ): Observable<VerificationSubmissionReceipt> {
    if (!request.appealStatement.trim()) {
      return throwError(
        () =>
          new ApiError('Please provide a formal appeal or rectification statement.', 400, {
            title: 'Appeal Statement Required',
            status: 400,
            detail: 'Please provide a formal appeal or rectification statement.',
          }),
      );
    }

    const currentOrg = this.ensureOrganisation();
    const nowIso = new Date().toISOString();
    const latest = this.submissions[0];
    const nextVersion = (latest?.currentEvidenceVersion ?? 1) + (request.documents?.length ? 1 : 0);
    const submissionId = request.submissionId || latest?.id || `ver_appeal_${Date.now()}`;

    const updatedOrg: Organisation = {
      ...currentOrg,
      verificationState: 'AppealSubmitted',
      verifiedScopeLabel: 'Formal Appeal Under Governance Review',
    };

    if (latest) {
      const updatedSubmission: VerificationSubmission = {
        ...latest,
        verificationState: 'AppealSubmitted',
        currentEvidenceVersion: nextVersion,
        appealStatement: request.appealStatement.trim(),
        evidenceHistory: request.documents?.length
          ? [
              {
                version: nextVersion,
                uploadedAt: nowIso,
                files: [...request.documents],
              },
              ...latest.evidenceHistory,
            ]
          : latest.evidenceHistory,
        submittedAt: nowIso,
      };
      this.submissions = [updatedSubmission, ...this.submissions.slice(1)];
    }

    this.session.setOrganisation(updatedOrg);

    return of<VerificationSubmissionReceipt>({
      submissionId,
      verificationState: 'AppealSubmitted',
      evidenceVersion: nextVersion,
      submittedAt: nowIso,
      message: 'Formal appeal submitted for Platform Admin governance review.',
    }).pipe(delay(STUB_DELAY_MS));
  }

  private ensureOrganisation(): Organisation {
    const existing = this.session.currentOrg();
    if (existing) {
      return existing;
    }

    const user = this.session.currentUser();
    const fallback: Organisation = {
      id: user?.organisationId ?? 'org_pending',
      legalName: user?.organisationName ?? '',
      tradingName: user?.organisationName ?? '',
      businessRegNo: '',
      cidaGrade: 'C4',
      ownerPmUserId: user?.id ?? '',
      locationSummary: '',
      headOfficeAddress: '',
      serviceCategories: [],
      serviceDistricts: [],
      experienceYears: 0,
      onTimeRatePct: 0,
      ratingAvg: 0,
      reviewCount: 0,
      bio: '',
      portfolio: [],
      verificationState: 'Unverified',
      verifiedScopeLabel: 'Not Yet Submitted',
      verificationExpiresAt: null,
    };

    this.session.setOrganisation(fallback);
    return fallback;
  }

  private formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
}
