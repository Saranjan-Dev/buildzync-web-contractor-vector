import { Observable } from 'rxjs';
import type {
  CompanyProfileUpdateRequest,
  Organisation,
  VerificationAppealRequest,
  VerificationCorrectionRequest,
  VerificationEvidenceFile,
  VerificationStatusResponse,
  VerificationSubmissionReceipt,
  VerificationSubmitRequest,
} from '../../data/models';

/**
 * Injectable company verification contract aligned to BuildZync API v2.4.
 *
 * Swap `VerificationStubService` for the .NET `VerificationApiService` in `app.config.ts`
 * with a single provider line change.
 */
export abstract class VerificationService {
  /** GET /v1/contractor/company/verification + /v1/contractor/company/verification-submissions */
  abstract getVerificationStatus(): Observable<VerificationStatusResponse>;

  /** PUT /v1/contractor/company/profile */
  abstract updateCompanyProfile(request: CompanyProfileUpdateRequest): Observable<Organisation>;

  /** POST /v1/files (signed upload + /complete) */
  abstract uploadEvidenceFile(
    file: File,
    docType: string,
  ): Observable<VerificationEvidenceFile>;

  /** POST /v1/contractor/company/verification */
  abstract submitVerification(
    request: VerificationSubmitRequest,
  ): Observable<VerificationSubmissionReceipt>;

  /** POST /v1/contractor/company/verification-submissions/{submissionId}/corrections */
  abstract resubmitVerification(
    request: VerificationCorrectionRequest,
  ): Observable<VerificationSubmissionReceipt>;

  /** POST /v1/contractor/company/verification-submissions/{submissionId}/appeal */
  abstract submitAppeal(
    request: VerificationAppealRequest,
  ): Observable<VerificationSubmissionReceipt>;
}
