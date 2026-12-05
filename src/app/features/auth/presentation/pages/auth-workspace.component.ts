import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize, interval } from 'rxjs';
import { AuthSessionService } from '../../../../core/services/auth-session.service';
import { AuthService } from '../../../../core/services/auth.service';
import { ToastService } from '../../../../core/services/toast.service';
import type { AuthResult, StaffInviteValidationResult } from '../../../../data/models';
import { BzIconComponent, StatusBadgeComponent } from '../../../../shared/components';

export type AuthMode =
  | 'signin'
  | 'register'
  | 'otp'
  | 'recovery'
  | 'reset'
  | 'forcePasswordChange'
  | 'staffInvite';

const passwordMatchValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const password = control.get('password')?.value as string | undefined;
  const confirmPassword = control.get('confirmPassword')?.value as string | undefined;
  if (!password || !confirmPassword) {
    return null;
  }
  return password === confirmPassword ? null : { passwordMismatch: true };
};

@Component({
  selector: 'app-auth-workspace',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, BzIconComponent, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './auth-workspace.component.html',
  styleUrl: './auth-workspace.component.scss',
})
export class AuthWorkspaceComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly authService = inject(AuthService);
  private readonly session = inject(AuthSessionService);
  private readonly toast = inject(ToastService);

  readonly mode = input<string>('signin');
  readonly token = input<string>('');
  readonly returnUrl = input<string>('');

  readonly activeMode = signal<AuthMode>('signin');
  readonly isSubmitting = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);
  readonly infoMessage = signal<string | null>(null);

  readonly pendingEmail = signal<string>('');
  readonly otpCooldown = signal<number>(0);
  readonly recoveryRequested = signal<boolean>(false);

  readonly inviteLoading = signal<boolean>(false);
  readonly inviteValidation = signal<StaffInviteValidationResult | null>(null);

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

  readonly signInForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    rememberDevice: [true],
  });

  readonly registerForm = this.fb.nonNullable.group(
    {
      fullName: ['', [Validators.required, Validators.minLength(2)]],
      legalName: ['', [Validators.required, Validators.minLength(2)]],
      tradingName: ['', [Validators.required, Validators.minLength(2)]],
      businessRegNo: ['', [Validators.required, Validators.minLength(4)]],
      cidaGrade: ['C4', [Validators.required]],
      email: ['', [Validators.required, Validators.email]],
      phone: [''],
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: [passwordMatchValidator] },
  );

  readonly otpForm = this.fb.nonNullable.group({
    code: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
  });

  readonly recoveryForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });

  readonly resetPasswordForm = this.fb.nonNullable.group(
    {
      token: ['', [Validators.required, Validators.minLength(4)]],
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: [passwordMatchValidator] },
  );

  readonly forcePasswordForm = this.fb.nonNullable.group(
    {
      currentPassword: ['', [Validators.required]],
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: [passwordMatchValidator] },
  );

  readonly staffInviteForm = this.fb.nonNullable.group(
    {
      fullName: ['', [Validators.required, Validators.minLength(2)]],
      phone: [''],
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: [passwordMatchValidator] },
  );

  readonly headingTitle = computed(() => {
    switch (this.activeMode()) {
      case 'register':
        return 'Register Contracting Firm';
      case 'otp':
        return 'Verify Work Email';
      case 'recovery':
        return 'Reset Account Password';
      case 'reset':
        return 'Complete Password Reset';
      case 'forcePasswordChange':
        return 'Set Your Permanent Password';
      case 'staffInvite':
        return 'Activate Site Staff Account';
      default:
        return 'Sign In to Contractor Portal';
    }
  });

  readonly headingSubtitle = computed(() => {
    switch (this.activeMode()) {
      case 'register':
        return 'Create a Main Contractor Project Manager account. Organisation verification follows email confirmation.';
      case 'otp':
        return `Enter the 6-digit verification code sent to ${this.pendingEmail() || 'your work email'}.`;
      case 'recovery':
        return 'Enter your registered work email to receive a password recovery token.';
      case 'reset':
        return 'Paste your recovery token and choose a strong new password (minimum 8 characters).';
      case 'forcePasswordChange':
        return 'Replace your temporary password before entering your assigned workspace.';
      case 'staffInvite':
        return 'Complete your one-time invitation to access projects explicitly assigned by your Project Manager.';
      default:
        return 'Access your verified company workspace or assigned construction site operations.';
    }
  });

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const inviteToken = params.get('token') || this.token();
      if (inviteToken) {
        this.activeMode.set('staffInvite');
        this.loadStaffInvitation(inviteToken);
      }
    });

    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((query) => {
      if (this.route.snapshot.paramMap.get('token') || this.token()) {
        return;
      }
      const modeParam = query.get('mode') || this.mode();
      const recoveryTokenParam = query.get('token');
      if (recoveryTokenParam && (!modeParam || modeParam === 'reset' || modeParam === 'recovery')) {
        this.resetPasswordForm.controls.token.setValue(recoveryTokenParam);
        this.setMode('reset', false);
        return;
      }
      this.setMode(this.normalizeMode(modeParam), false);
    });
  }

  switchMode(mode: AuthMode): void {
    this.setMode(mode, true);
  }

  submitSignIn(): void {
    this.clearMessages();
    if (this.signInForm.invalid) {
      this.signInForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    const value = this.signInForm.getRawValue();

    this.authService
      .signIn({
        email: value.email.trim(),
        password: value.password,
        rememberDevice: value.rememberDevice,
      })
      .pipe(
        finalize(() => this.isSubmitting.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (result) => this.handleAuthenticatedResult(result),
        error: (err: unknown) => this.handleError(err, 'Unable to sign in. Verify your credentials.'),
      });
  }

  startGoogleAuth(): void {
    this.clearMessages();
    this.isSubmitting.set(true);

    this.authService
      .startGoogleSignIn(this.returnUrl() || undefined)
      .pipe(
        finalize(() => this.isSubmitting.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (receipt) => {
          if (receipt.authorizationUrl) {
            window.location.assign(receipt.authorizationUrl);
          }
        },
        error: (err: unknown) =>
          this.handleError(err, 'Google Sign-In could not be initiated at this time.'),
      });
  }

  submitRegistration(): void {
    this.clearMessages();
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    const v = this.registerForm.getRawValue();

    this.authService
      .registerContractor({
        fullName: v.fullName.trim(),
        legalName: v.legalName.trim(),
        tradingName: v.tradingName.trim(),
        businessRegNo: v.businessRegNo.trim(),
        cidaGrade: v.cidaGrade,
        email: v.email.trim(),
        phone: v.phone.trim() || undefined,
        password: v.password,
      })
      .pipe(
        finalize(() => this.isSubmitting.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (receipt) => {
          if (!receipt.verificationRequired && this.session.isAuthenticated()) {
            this.toast.success(
              'Firm registered',
              'Complete your company CIDA/BRN verification to unlock tenders.',
            );
            this.routePostAuth();
            return;
          }
          this.pendingEmail.set(receipt.email);
          this.activeMode.set('otp');
          this.infoMessage.set(
            `Verification code sent to ${receipt.email}. Complete email verification to continue to Company Verification.`,
          );
          this.startOtpCooldown(60);
        },
        error: (err: unknown) =>
          this.handleError(err, 'Registration failed. Review your firm details and try again.'),
      });
  }

  submitOtp(): void {
    this.clearMessages();
    if (this.otpForm.invalid) {
      this.otpForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    const code = this.otpForm.controls.code.value.trim();

    this.authService
      .verifyEmailOtp({
        email: this.pendingEmail(),
        code,
      })
      .pipe(
        finalize(() => this.isSubmitting.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (result) => {
          this.toast.success('Email verified', 'Complete company verification to unlock tenders.');
          this.handleAuthenticatedResult(result);
        },
        error: (err: unknown) =>
          this.handleError(err, 'Verification code could not be confirmed.'),
      });
  }

  resendOtp(): void {
    if (this.otpCooldown() > 0 || !this.pendingEmail()) {
      return;
    }

    this.clearMessages();
    this.isSubmitting.set(true);
    this.authService
      .resendEmailOtp(this.pendingEmail())
      .pipe(
        finalize(() => this.isSubmitting.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (receipt) => {
          this.infoMessage.set(receipt.message ?? 'A fresh verification code has been sent.');
          this.startOtpCooldown(60);
        },
        error: (err: unknown) => this.handleError(err, 'Unable to resend verification code.'),
      });
  }

  submitRecovery(): void {
    this.clearMessages();
    if (this.recoveryForm.invalid) {
      this.recoveryForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.authService
      .startPasswordRecovery({ email: this.recoveryForm.controls.email.value.trim() })
      .pipe(
        finalize(() => this.isSubmitting.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (receipt) => {
          this.recoveryRequested.set(true);
          this.infoMessage.set(
            receipt.message ?? 'If an account matches this email, recovery instructions were sent.',
          );
        },
        error: (err: unknown) => this.handleError(err, 'Unable to start password recovery.'),
      });
  }

  submitRecoveryComplete(): void {
    this.clearMessages();
    if (this.resetPasswordForm.invalid) {
      this.resetPasswordForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    const v = this.resetPasswordForm.getRawValue();

    this.authService
      .completePasswordRecovery({
        token: v.token.trim(),
        newPassword: v.password,
      })
      .pipe(
        finalize(() => this.isSubmitting.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.resetPasswordForm.reset({ token: '', password: '', confirmPassword: '' });
          this.recoveryRequested.set(false);
          this.toast.success(
            'Password reset complete',
            'Your password has been updated and active sessions were revoked.',
          );
          this.setMode('signin', true);
          this.infoMessage.set(
            'Your password has been reset and previous sessions were revoked. Sign in with your new password.',
          );
        },
        error: (err: unknown) =>
          this.handleError(err, 'Unable to complete password reset. Check your recovery token.'),
      });
  }

  submitForcePasswordChange(): void {
    this.clearMessages();
    if (this.forcePasswordForm.invalid) {
      this.forcePasswordForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    const v = this.forcePasswordForm.getRawValue();

    this.authService
      .completeForcePasswordChange({
        currentPassword: v.currentPassword,
        newPassword: v.password,
      })
      .pipe(
        finalize(() => this.isSubmitting.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.toast.success('Password updated', 'Your permanent password is now active.');
          this.routePostAuth();
        },
        error: (err: unknown) => this.handleError(err, 'Unable to update password.'),
      });
  }

  submitStaffInviteAccept(): void {
    this.clearMessages();
    const validation = this.inviteValidation();
    if (!validation?.valid) {
      return;
    }
    if (this.staffInviteForm.invalid) {
      this.staffInviteForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    const v = this.staffInviteForm.getRawValue();

    this.authService
      .acceptStaffInvite({
        token: validation.token,
        fullName: v.fullName.trim(),
        phone: v.phone.trim() || undefined,
        password: v.password,
      })
      .pipe(
        finalize(() => this.isSubmitting.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (result) => {
          this.toast.success('Invitation activated', 'Welcome to your assigned site workspace.');
          this.handleAuthenticatedResult(result);
        },
        error: (err: unknown) => this.handleError(err, 'Unable to activate staff invitation.'),
      });
  }

  private loadStaffInvitation(token: string): void {
    this.clearMessages();
    this.inviteLoading.set(true);
    this.inviteValidation.set(null);

    this.authService
      .validateStaffInvite(token)
      .pipe(
        finalize(() => this.inviteLoading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (result) => {
          this.inviteValidation.set(result);
          if (result.valid && result.inviteeName) {
            this.staffInviteForm.controls.fullName.setValue(result.inviteeName);
          }
        },
        error: (err: unknown) =>
          this.handleError(err, 'Could not validate this invitation link.'),
      });
  }

  private handleAuthenticatedResult(result: AuthResult): void {
    if (result.user.mustChangePassword) {
      this.activeMode.set('forcePasswordChange');
      this.infoMessage.set('Please set a permanent password to continue.');
      return;
    }

    this.routePostAuth();
  }

  private routePostAuth(): void {
    if (this.session.isOrgRestricted()) {
      void this.router.navigate(['/restricted/suspended']);
      return;
    }

    if (this.session.isPm()) {
      const state = this.session.verificationState();
      if (state === 'Unverified') {
        void this.router.navigate(['/contractor/verification']);
        return;
      }
      if (state === 'UnderVerificationReview' || state === 'AppealSubmitted') {
        void this.router.navigate(['/restricted/pending-verification']);
        return;
      }
      if (state === 'Rejected' || state === 'MoreInfoRequested' || state === 'Expired') {
        void this.router.navigate(['/restricted/verification-rejected']);
        return;
      }

      const target = this.returnUrl();
      if (target && target.startsWith('/contractor')) {
        void this.router.navigateByUrl(target);
        return;
      }
      void this.router.navigate(['/contractor/dashboard']);
      return;
    }

    const target = this.returnUrl();
    if (target && target.startsWith('/supervisor')) {
      void this.router.navigateByUrl(target);
      return;
    }
    void this.router.navigate(['/supervisor/dashboard']);
  }

  private setMode(mode: AuthMode, updateQuery: boolean): void {
    this.activeMode.set(mode);
    this.clearMessages();
    if (updateQuery && mode !== 'staffInvite') {
      void this.router.navigate(['/auth'], {
        queryParams: { mode },
        replaceUrl: true,
      });
    }
  }

  private normalizeMode(raw: string | null | undefined): AuthMode {
    switch (raw) {
      case 'register':
      case 'otp':
      case 'recovery':
      case 'reset':
      case 'forcePasswordChange':
        return raw;
      default:
        return 'signin';
    }
  }

  private startOtpCooldown(seconds: number): void {
    this.otpCooldown.set(seconds);
    const sub = interval(1000)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        const next = this.otpCooldown() - 1;
        this.otpCooldown.set(Math.max(0, next));
        if (next <= 0) {
          sub.unsubscribe();
        }
      });
  }

  private clearMessages(): void {
    this.errorMessage.set(null);
    this.infoMessage.set(null);
  }

  private handleError(err: unknown, fallback: string): void {
    const message =
      err instanceof Error && err.message ? err.message : fallback;
    this.errorMessage.set(message);
  }
}
