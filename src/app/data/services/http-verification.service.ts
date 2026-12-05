import { Injectable, inject } from '@angular/core';
import { Observable, catchError, forkJoin, map, of, switchMap, throwError } from 'rxjs';
import { ApiError } from '../../core/http/api-error';
import { ApiService } from '../../core/http/api.service';
import type {
  BackendCompanyVerificationDetail,
  BackendCompanyVerificationStatusResponse,
  BackendContractorCompanyProfileResponse,
  BackendFileUploadResponse,
} from '../../core/http/backend-dtos';
import {
  mapCompanyProfileToOrg,
  mapVerificationState,
} from '../../core/http/backend-mappers';
import { AuthSessionService } from '../../core/services/auth-session.service';
import { VerificationService } from '../../core/services/verification.service';
import type {
  CompanyProfileUpdateRequest,
  Organisation,
  VerificationAppealRequest,
  VerificationCorrectionRequest,
  VerificationEvidenceFile,
  VerificationStatusResponse,
  VerificationSubmission,
  VerificationSubmissionReceipt,
  VerificationSubmitRequest,
} from '../models';

@Injectable()
export class HttpVerificationService extends VerificationService {
  private readonly api = inject(ApiService);
  private readonly session = inject(AuthSessionService);

  private latestUrls: {
    cida?: string;
    brn?: string;
    tax?: string | null;
    additional: string[];
  } = { additional: [] };

  override getVerificationStatus(): Observable<VerificationStatusResponse> {
    const cachedOrg = this.session.currentOrg();
    return forkJoin({
      status: this.api
        .get<BackendCompanyVerificationStatusResponse>('/contractor/company/verification')
        .pipe(
          catchError((err: unknown) => {
            const code = (err as { status?: number } | null)?.status;
            if (code === 404 && cachedOrg) {
              return of<BackendCompanyVerificationStatusResponse>({
                companyId: cachedOrg.id,
                legalName: cachedOrg.legalName,
                tradingName: cachedOrg.tradingName,
                businessRegNo: cachedOrg.businessRegNo,
                cidaGrade: cachedOrg.cidaGrade,
                locationSummary: cachedOrg.locationSummary,
                headOfficeAddress: cachedOrg.headOfficeAddress ?? '',
                verificationState: cachedOrg.verificationState,
                verifiedScopeLabel: cachedOrg.verifiedScopeLabel,
                verificationExpiresAt: cachedOrg.verificationExpiresAt,
                suspensionReason: cachedOrg.suspensionReason ?? null,
                suspendedAt: null,
                canSubmit: cachedOrg.verificationState === 'Unverified',
                canResubmit: false,
                latestSubmission: null,
                submissionHistory: [],
              });
            }
            return throwError(() => err);
          }),
        ),
      company: this.api
        .get<BackendContractorCompanyProfileResponse>('/contractor/company')
        .pipe(catchError(() => of(null))),
    }).pipe(
      map(({ status, company }) => {
        const org = this.buildOrganisation(status, company);
        this.session.setOrganisation(org);

        if (status.latestSubmission) {
          this.latestUrls = {
            cida: status.latestSubmission.cidaCertificateFileUrl,
            brn: status.latestSubmission.brnDocumentUrl,
            tax: status.latestSubmission.taxClearanceUrl,
            additional: [...(status.latestSubmission.additionalDocumentUrls ?? [])],
          };
        }

        const submissions = this.buildSubmissionList(status, org);
        return {
          organisation: org,
          currentSubmission: submissions[0] ?? null,
          submissions,
        };
      }),
    );
  }

  override updateCompanyProfile(request: CompanyProfileUpdateRequest): Observable<Organisation> {
    return this.api
      .patch<BackendContractorCompanyProfileResponse>('/contractor/company', {
        tradingName: request.tradingName,
        locationSummary: request.locationSummary,
        headOfficeAddress: request.headOfficeAddress,
        bio: request.bio,
        experienceYears: request.experienceYears,
        serviceCategories: request.serviceCategories,
        serviceDistricts: request.serviceDistricts,
      })
      .pipe(
        map((res) => {
          const org = mapCompanyProfileToOrg(res);
          this.session.setOrganisation(org);
          return org;
        }),
      );
  }

  override uploadEvidenceFile(
    file: File,
    docType: string,
  ): Observable<VerificationEvidenceFile> {
    const formData = new FormData();
    formData.append('File', file);
    formData.append('Category', 'Verification');

    return this.api.upload<BackendFileUploadResponse>('/files/upload', formData).pipe(
      map((res) => ({
        id: res.fileId,
        assetId: res.fileId,
        docType,
        fileName: res.fileName,
        fileUrl: res.fileUrl,
        sizeBytes: res.sizeBytes,
        sizeLabel: this.formatFileSize(res.sizeBytes),
        mimeType: res.contentType,
        uploadedAt: res.uploadedAt,
      })),
    );
  }

  override submitVerification(
    request: VerificationSubmitRequest,
  ): Observable<VerificationSubmissionReceipt> {
    const urls = this.resolveDocumentUrls(request.documents, false);
    if (!urls) {
      return throwError(
        () =>
          new ApiError('At least one uploaded document URL is required.', 400, {
            title: 'Missing Documents',
            status: 400,
          }),
      );
    }

    return this.api
      .post<BackendCompanyVerificationDetail>('/contractor/company/verification', {
        legalName: request.profile.legalName,
        tradingName: request.profile.tradingName,
        businessRegNo: request.profile.businessRegNo,
        cidaGrade: request.profile.cidaGrade,
        locationSummary: request.profile.locationSummary || request.profile.headOfficeAddress,
        headOfficeAddress: request.profile.headOfficeAddress,
        bio: request.profile.bio,
        experienceYears: request.profile.experienceYears,
        serviceCategories: request.profile.serviceCategories,
        serviceDistricts: request.profile.serviceDistricts,
        cidaCertificateFileUrl: urls.cida,
        brnDocumentUrl: urls.brn,
        taxClearanceUrl: urls.tax,
        additionalDocumentUrls: urls.additional,
      })
      .pipe(
        map((res) => this.mapReceipt(res, 'Verification package submitted for Admin review.')),
      );
  }

  override resubmitVerification(
    request: VerificationCorrectionRequest,
  ): Observable<VerificationSubmissionReceipt> {
    const urls = this.resolveDocumentUrls(request.documents, true);
    if (!urls) {
      return throwError(
        () =>
          new ApiError('Attach at least one updated compliance document before resubmitting.', 400, {
            title: 'Missing Documents',
            status: 400,
          }),
      );
    }

    return this.api
      .post<BackendCompanyVerificationDetail>('/contractor/company/verification/resubmit', {
        cidaCertificateFileUrl: urls.cida,
        brnDocumentUrl: urls.brn,
        taxClearanceUrl: urls.tax,
        additionalDocumentUrls: urls.additional,
        notes: request.notes || null,
      })
      .pipe(
        map((res) =>
          this.mapReceipt(res, `Verification v${res.evidenceVersion} resubmitted for review.`),
        ),
      );
  }

  override submitAppeal(
    request: VerificationAppealRequest,
  ): Observable<VerificationSubmissionReceipt> {
    const urls = this.resolveDocumentUrls(request.documents ?? [], true);
    if (!urls) {
      return throwError(
        () =>
          new ApiError('Attach compliance evidence before submitting an appeal.', 400, {
            title: 'Missing Documents',
            status: 400,
          }),
      );
    }

    return this.api
      .post<BackendCompanyVerificationDetail>('/contractor/company/verification/resubmit', {
        cidaCertificateFileUrl: urls.cida,
        brnDocumentUrl: urls.brn,
        taxClearanceUrl: urls.tax,
        additionalDocumentUrls: urls.additional,
        appealStatement: request.appealStatement,
      })
      .pipe(
        map((res) =>
          this.mapReceipt(res, 'Formal verification appeal submitted for Platform Admin review.'),
        ),
      );
  }

  private mapReceipt(
    res: BackendCompanyVerificationDetail,
    message: string,
  ): VerificationSubmissionReceipt {
    const state = mapVerificationState(res.companyVerificationState);
    const existingOrg = this.session.currentOrg();
    if (existingOrg) {
      this.session.setOrganisation({
        ...existingOrg,
        verificationState: state,
        verifiedScopeLabel: res.verifiedScopeLabel ?? existingOrg.verifiedScopeLabel,
        verificationExpiresAt: res.verificationExpiresAt ?? existingOrg.verificationExpiresAt,
      });
    }

    this.latestUrls = {
      cida: res.cidaCertificateFileUrl,
      brn: res.brnDocumentUrl,
      tax: res.taxClearanceUrl,
      additional: [...(res.additionalDocumentUrls ?? [])],
    };

    return {
      submissionId: res.verificationId,
      verificationState: state,
      evidenceVersion: res.evidenceVersion,
      submittedAt: res.submittedAt,
      message,
    };
  }

  private resolveDocumentUrls(
    docs: readonly VerificationEvidenceFile[],
    allowFallbackToLatest: boolean,
  ): { cida: string; brn: string; tax: string | null; additional: string[] } | null {
    const docUrls = docs
      .map((d) => ({
        docType: d.docType.toLowerCase(),
        url: d.fileUrl || (d.assetId ? `/api/v1/files/${d.assetId}` : ''),
      }))
      .filter((d) => d.url.length > 0);

    const findUrl = (keyword: string): string | undefined =>
      docUrls.find((d) => d.docType.includes(keyword))?.url;

    const firstUrl = docUrls[0]?.url;
    const cida =
      findUrl('cida') ??
      (allowFallbackToLatest ? this.latestUrls.cida : undefined) ??
      firstUrl;
    const brn =
      findUrl('brn') ??
      findUrl('business') ??
      (allowFallbackToLatest ? this.latestUrls.brn : undefined) ??
      firstUrl;
    const tax =
      findUrl('tax') ??
      findUrl('tin') ??
      (allowFallbackToLatest ? this.latestUrls.tax ?? null : null);

    if (!cida || !brn) {
      return null;
    }

    const used = new Set([cida, brn, ...(tax ? [tax] : [])]);
    const additional = docUrls
      .map((d) => d.url)
      .filter((url) => !used.has(url));

    return { cida, brn, tax, additional };
  }

  private buildOrganisation(
    status: BackendCompanyVerificationStatusResponse,
    company: BackendContractorCompanyProfileResponse | null,
  ): Organisation {
    if (company) {
      return {
        ...mapCompanyProfileToOrg(company),
        verificationState: mapVerificationState(status.verificationState),
        verifiedScopeLabel:
          status.verifiedScopeLabel ?? company.verifiedScopeLabel ?? 'Pending Verification',
        verificationExpiresAt: status.verificationExpiresAt ?? company.verificationExpiresAt,
        suspensionReason: status.suspensionReason ?? undefined,
        rejectionReason: status.latestSubmission?.rejectionRationale ?? undefined,
      };
    }

    return {
      id: status.companyId,
      legalName: status.legalName,
      tradingName: status.tradingName,
      businessRegNo: status.businessRegNo,
      cidaGrade: status.cidaGrade,
      ownerPmUserId: this.session.currentUser()?.id ?? '',
      locationSummary: status.locationSummary,
      headOfficeAddress: status.headOfficeAddress,
      serviceCategories: [],
      serviceDistricts: [],
      experienceYears: 0,
      onTimeRatePct: 0,
      ratingAvg: 0,
      reviewCount: 0,
      bio: '',
      portfolio: [],
      verificationState: mapVerificationState(status.verificationState),
      verifiedScopeLabel: status.verifiedScopeLabel ?? 'Pending Verification',
      verificationExpiresAt: status.verificationExpiresAt,
      suspensionReason: status.suspensionReason ?? undefined,
      rejectionReason: status.latestSubmission?.rejectionRationale ?? undefined,
    };
  }

  private buildSubmissionList(
    status: BackendCompanyVerificationStatusResponse,
    org: Organisation,
  ): VerificationSubmission[] {
    const user = this.session.currentUser();
    const latest = status.latestSubmission;
    const history = status.submissionHistory ?? [];

    if (history.length === 0 && !latest) {
      return [];
    }

    return history.map((item) => {
      const isLatest = latest && item.verificationId === latest.verificationId;
      const files: VerificationEvidenceFile[] = [];
      if (isLatest && latest) {
        files.push({
          docType: 'CIDA Grading Certificate',
          fileName: this.extractFileName(latest.cidaCertificateFileUrl),
          fileUrl: latest.cidaCertificateFileUrl,
          sizeLabel: 'Uploaded',
        });
        files.push({
          docType: 'Business Registration (BRN)',
          fileName: this.extractFileName(latest.brnDocumentUrl),
          fileUrl: latest.brnDocumentUrl,
          sizeLabel: 'Uploaded',
        });
        if (latest.taxClearanceUrl) {
          files.push({
            docType: 'Tax / TIN Certificate',
            fileName: this.extractFileName(latest.taxClearanceUrl),
            fileUrl: latest.taxClearanceUrl,
            sizeLabel: 'Uploaded',
          });
        }
        for (const extra of latest.additionalDocumentUrls ?? []) {
          files.push({
            docType: 'Additional Document',
            fileName: this.extractFileName(extra),
            fileUrl: extra,
            sizeLabel: 'Uploaded',
          });
        }
      }

      const mappedState = mapVerificationState(item.status);
      return {
        id: item.verificationId,
        orgId: status.companyId,
        companyName: status.tradingName || status.legalName,
        applicantName: user?.fullName ?? 'Contractor PM',
        applicantEmail: user?.email ?? '',
        businessRegNo: status.businessRegNo,
        cidaGrade: status.cidaGrade,
        accountStateSnapshot: user?.accountState ?? 'Active',
        verificationState: mappedState,
        currentEvidenceVersion: item.evidenceVersion,
        evidenceHistory:
          files.length > 0
            ? [
                {
                  version: item.evidenceVersion,
                  uploadedAt: item.submittedAt,
                  files,
                },
              ]
            : [],
        checklist: [],
        decisionHistory: item.reviewedAt
          ? [
              {
                id: `dec_${item.verificationId}`,
                evidenceVersion: item.evidenceVersion,
                decision: mappedState,
                verifiedScope: org.verifiedScopeLabel,
                expiresAt: org.verificationExpiresAt,
                reason: item.rejectionRationale ?? 'Reviewed by BuildZync Compliance',
                decidedByLabel: 'Platform Admin',
                timestamp: item.reviewedAt,
              },
            ]
          : [],
        appealStatement: item.appealStatement ?? undefined,
        submittedAt: item.submittedAt,
      };
    });
  }

  private extractFileName(url: string): string {
    const clean = url.split('?')[0];
    const parts = clean.split('/');
    return parts[parts.length - 1] || url;
  }

  private formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
}
