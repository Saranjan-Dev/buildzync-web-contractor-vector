import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize, forkJoin } from 'rxjs';
import { AuthSessionService } from '../../../../core/services/auth-session.service';
import { ToastService } from '../../../../core/services/toast.service';
import { VerificationService } from '../../../../core/services/verification.service';
import type {
  CompanyProfileUpdateRequest,
  Organisation,
  VerificationDocType,
  VerificationEvidenceFile,
  VerificationSubmission,
} from '../../../../data/models';
import {
  BzIconComponent,
  EmptyStateComponent,
  StatusBadgeComponent,
} from '../../../../shared/components';

const MAX_FILES_PER_BATCH = 3;
const MAX_FILE_BYTES = 10 * 1024 * 1024;

@Component({
  selector: 'app-company-verification',
  standalone: true,
  imports: [
    DatePipe,
    ReactiveFormsModule,
    BzIconComponent,
    StatusBadgeComponent,
    EmptyStateComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './company-verification.component.html',
  styleUrl: './company-verification.component.scss',
})
export class CompanyVerificationComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  private readonly verificationService = inject(VerificationService);
  private readonly session = inject(AuthSessionService);
  private readonly toast = inject(ToastService);

  readonly isLoading = signal<boolean>(true);
  readonly isSavingProfile = signal<boolean>(false);
  readonly isUploading = signal<boolean>(false);
  readonly isSubmitting = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);

  readonly organisation = signal<Organisation | null>(null);
  readonly currentSubmission = signal<VerificationSubmission | null>(null);
  readonly submissions = signal<readonly VerificationSubmission[]>([]);
  readonly stagedDocuments = signal<readonly VerificationEvidenceFile[]>([]);

  readonly selectedDocType = signal<VerificationDocType>('Business Registration (BRN)');
  readonly selectedCategories = signal<readonly string[]>([]);
  readonly selectedDistricts = signal<readonly string[]>([]);

  readonly cidaGrades: readonly string[] = [
    'C1',
    'C2',
    'C3',
    'C4',
    'C5',
    'C6',
    'C7',
    'C8',
    'C9',
    'CS1',
    'CS2',
    'SP',
  ];

  readonly docTypes: readonly VerificationDocType[] = [
    'Business Registration (BRN)',
    'CIDA Grading Certificate',
    'Tax / TIN Certificate',
    'Director NIC / Identity',
  ];

  readonly availableCategories: readonly string[] = [
    'Residential',
    'Luxury Villas',
    'Commercial',
    'Renovations',
    'Eco Homes',
    'Structural',
  ];

  readonly availableDistricts: readonly string[] = [
    'Colombo',
    'Gampaha',
    'Kalutara',
    'Kandy',
    'Galle',
    'Matara',
    'Kurunegala',
    'Negombo',
  ];

  readonly profileForm = this.fb.nonNullable.group({
    legalName: ['', [Validators.required, Validators.minLength(2)]],
    tradingName: ['', [Validators.required, Validators.minLength(2)]],
    businessRegNo: ['', [Validators.required, Validators.minLength(4)]],
    cidaGrade: ['C4', [Validators.required]],
    headOfficeAddress: ['', [Validators.required, Validators.minLength(5)]],
    locationSummary: [''],
    experienceYears: [0, [Validators.min(0), Validators.max(100)]],
    bio: [''],
  });

  readonly resubmissionNotesForm = this.fb.nonNullable.group({
    notes: [''],
  });

  readonly appealForm = this.fb.nonNullable.group({
    appealStatement: ['', [Validators.required, Validators.minLength(15)]],
  });

  readonly verificationState = computed(
    () => this.organisation()?.verificationState ?? this.session.verificationState(),
  );

  readonly canSubmitInitial = computed(() => this.verificationState() === 'Unverified');

  readonly canResubmitCorrections = computed(() => {
    const state = this.verificationState();
    return state === 'Rejected' || state === 'MoreInfoRequested' || state === 'Expired';
  });

  readonly canSubmitAppeal = computed(() => {
    const state = this.verificationState();
    const accountState = this.session.currentUser()?.accountState;
    return (
      state === 'Rejected' ||
      state === 'VerificationRevoked' ||
      accountState === 'Suspended'
    );
  });

  readonly isUnderReview = computed(() => {
    const state = this.verificationState();
    return state === 'UnderVerificationReview' || state === 'AppealSubmitted';
  });

  ngOnInit(): void {
    this.loadVerificationStatus();
  }

  loadVerificationStatus(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.verificationService
      .getVerificationStatus()
      .pipe(
        finalize(() => this.isLoading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (response) => {
          this.organisation.set(response.organisation);
          this.currentSubmission.set(response.currentSubmission);
          this.submissions.set(response.submissions);
          this.hydrateProfileForm(response.organisation);
        },
        error: (err: unknown) => {
          this.errorMessage.set(
            err instanceof Error ? err.message : 'Unable to load company verification status.',
          );
        },
      });
  }

  toggleCategory(category: string): void {
    this.selectedCategories.update((current) =>
      current.includes(category)
        ? current.filter((item) => item !== category)
        : [...current, category],
    );
  }

  toggleDistrict(district: string): void {
    this.selectedDistricts.update((current) =>
      current.includes(district)
        ? current.filter((item) => item !== district)
        : [...current, district],
    );
  }

  onDocTypeChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value as VerificationDocType;
    this.selectedDocType.set(value);
  }

  saveCompanyProfile(): void {
    this.errorMessage.set(null);
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }

    this.isSavingProfile.set(true);
    this.verificationService
      .updateCompanyProfile(this.buildProfilePayload())
      .pipe(
        finalize(() => this.isSavingProfile.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (updatedOrg) => {
          this.organisation.set(updatedOrg);
          this.toast.success('Profile saved', 'Company details updated successfully.');
        },
        error: (err: unknown) => {
          this.errorMessage.set(
            err instanceof Error ? err.message : 'Unable to save company profile.',
          );
        },
      });
  }

  onEvidenceFilesSelected(event: Event): void {
    this.errorMessage.set(null);
    const inputEl = event.target as HTMLInputElement;
    const files = Array.from(inputEl.files ?? []);
    inputEl.value = '';

    if (files.length === 0) {
      return;
    }

    if (files.length > MAX_FILES_PER_BATCH) {
      this.errorMessage.set(`Select at most ${MAX_FILES_PER_BATCH} files per batch.`);
      return;
    }

    const oversized = files.find((file) => file.size > MAX_FILE_BYTES);
    if (oversized) {
      this.errorMessage.set(`${oversized.name} exceeds the 10 MB per-file limit.`);
      return;
    }

    const docType = this.selectedDocType();
    this.isUploading.set(true);

    forkJoin(files.map((file) => this.verificationService.uploadEvidenceFile(file, docType)))
      .pipe(
        finalize(() => this.isUploading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (uploaded) => {
          this.stagedDocuments.update((prev) => [...prev, ...uploaded]);
          this.toast.info(
            'Documents attached',
            `${uploaded.length} file(s) staged for verification submission.`,
          );
        },
        error: (err: unknown) => {
          this.errorMessage.set(
            err instanceof Error ? err.message : 'Unable to upload compliance file(s).',
          );
        },
      });
  }

  removeStagedDocument(docId: string | undefined, fileName: string): void {
    this.stagedDocuments.update((docs) =>
      docs.filter((doc) => (docId ? doc.id !== docId : doc.fileName !== fileName)),
    );
  }

  submitVerificationPackage(): void {
    this.errorMessage.set(null);
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      this.errorMessage.set('Complete all required company profile fields before submitting.');
      return;
    }

    const docs = this.stagedDocuments();
    if (docs.length === 0) {
      this.errorMessage.set(
        'Upload at least one compliance document (BRN or CIDA certificate) before submitting.',
      );
      return;
    }

    this.isSubmitting.set(true);
    this.verificationService
      .submitVerification({
        profile: this.buildProfilePayload(),
        documents: docs,
      })
      .pipe(
        finalize(() => this.isSubmitting.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (receipt) => {
          this.stagedDocuments.set([]);
          this.toast.success('Verification submitted', receipt.message);
          this.loadVerificationStatus();
        },
        error: (err: unknown) => {
          this.errorMessage.set(
            err instanceof Error ? err.message : 'Unable to submit verification package.',
          );
        },
      });
  }

  resubmitVerificationCorrections(): void {
    this.errorMessage.set(null);
    const docs = this.stagedDocuments();
    if (docs.length === 0) {
      this.errorMessage.set('Attach at least one updated document before resubmitting.');
      return;
    }

    this.isSubmitting.set(true);
    this.verificationService
      .resubmitVerification({
        submissionId: this.currentSubmission()?.id ?? '',
        documents: docs,
        notes: this.resubmissionNotesForm.controls.notes.value.trim(),
      })
      .pipe(
        finalize(() => this.isSubmitting.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (receipt) => {
          this.stagedDocuments.set([]);
          this.resubmissionNotesForm.reset();
          this.toast.success('Corrections resubmitted', receipt.message);
          this.loadVerificationStatus();
        },
        error: (err: unknown) => {
          this.errorMessage.set(
            err instanceof Error ? err.message : 'Unable to resubmit verification evidence.',
          );
        },
      });
  }

  submitFormalAppeal(): void {
    this.errorMessage.set(null);
    if (this.appealForm.invalid) {
      this.appealForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.verificationService
      .submitAppeal({
        submissionId: this.currentSubmission()?.id ?? '',
        appealStatement: this.appealForm.controls.appealStatement.value.trim(),
        documents: this.stagedDocuments().length > 0 ? this.stagedDocuments() : undefined,
      })
      .pipe(
        finalize(() => this.isSubmitting.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (receipt) => {
          this.stagedDocuments.set([]);
          this.appealForm.reset();
          this.toast.success('Appeal submitted', receipt.message);
          this.loadVerificationStatus();
        },
        error: (err: unknown) => {
          this.errorMessage.set(
            err instanceof Error ? err.message : 'Unable to submit formal appeal.',
          );
        },
      });
  }

  private hydrateProfileForm(org: Organisation): void {
    this.profileForm.patchValue({
      legalName: org.legalName ?? '',
      tradingName: org.tradingName ?? '',
      businessRegNo: org.businessRegNo ?? '',
      cidaGrade: org.cidaGrade || 'C4',
      headOfficeAddress: org.headOfficeAddress ?? '',
      locationSummary: org.locationSummary ?? '',
      experienceYears: org.experienceYears ?? 0,
      bio: org.bio ?? '',
    });
    this.selectedCategories.set([...(org.serviceCategories ?? [])]);
    this.selectedDistricts.set([...(org.serviceDistricts ?? [])]);
  }

  private buildProfilePayload(): CompanyProfileUpdateRequest {
    const v = this.profileForm.getRawValue();
    return {
      legalName: v.legalName.trim(),
      tradingName: v.tradingName.trim(),
      businessRegNo: v.businessRegNo.trim(),
      cidaGrade: v.cidaGrade,
      headOfficeAddress: v.headOfficeAddress.trim(),
      locationSummary: v.locationSummary.trim(),
      experienceYears: Number(v.experienceYears) || 0,
      bio: v.bio.trim(),
      serviceCategories: this.selectedCategories(),
      serviceDistricts: this.selectedDistricts(),
    };
  }
}
