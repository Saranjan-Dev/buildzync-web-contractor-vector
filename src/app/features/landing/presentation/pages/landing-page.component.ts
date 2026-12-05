import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthSessionService } from '../../../../core/services/auth-session.service';
import { BzIconComponent } from '../../../../shared/components';

interface ValueProp {
  readonly icon: string;
  readonly title: string;
  readonly description: string;
  readonly tag: string;
}

interface OnboardingStep {
  readonly stepNumber: string;
  readonly title: string;
  readonly detail: string;
}

@Component({
  selector: 'app-landing-page',
  standalone: true,
  imports: [RouterLink, BzIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './landing-page.component.html',
  styleUrl: './landing-page.component.scss',
})
export class LandingPageComponent {
  readonly session = inject(AuthSessionService);

  readonly workspaceRoute = computed(() => {
    if (!this.session.isAuthenticated()) {
      return '/auth';
    }
    if (this.session.isPm()) {
      return this.session.isVerified() ? '/contractor/dashboard' : '/contractor/verification';
    }
    return '/supervisor/dashboard';
  });

  readonly valueProps: readonly ValueProp[] = [
    {
      icon: 'shield',
      title: 'CIDA & BRN Verified Credibility',
      description:
        'Present your Business Registration, CIDA grading, and compliance record to verified Project Owners across Sri Lanka.',
      tag: 'Trust & Compliance',
    },
    {
      icon: 'clipboard',
      title: 'Private Tenders & Structured BOQ',
      description:
        'Receive direct quotation requests and private 2-3 firm tenders with versioned BOQ submissions and dual-confirmed agreements.',
      tag: 'Commercial Workflow',
    },
    {
      icon: 'truck',
      title: 'Scoped Field Operations & GRN',
      description:
        'Invite Site Supervisors to assigned sites only for daily progress logs, attendance muster, and gate delivery attestation—without exposing firm margins.',
      tag: 'Role-Scoped Security',
    },
    {
      icon: 'dollar-sign',
      title: 'Milestone Claims & Bank Clearance',
      description:
        'Track milestone claims, variations, and external bank remittance receipts with full PM financial verification and audit history.',
      tag: 'Financial Clarity',
    },
  ];

  readonly onboardingSteps: readonly OnboardingStep[] = [
    {
      stepNumber: '01',
      title: 'Register Your Contracting Firm',
      detail:
        'Create your Main Contractor Project Manager account with legal name, BRN, and CIDA grade, then verify your work email.',
    },
    {
      stepNumber: '02',
      title: 'Submit Compliance Evidence',
      detail:
        'Upload your Business Registration (BRN), CIDA certificate, TIN clearance, and signatory ID in the Company Verification portal.',
    },
    {
      stepNumber: '03',
      title: 'Complete Platform Verification',
      detail:
        'Track your submission status in real time. If corrections are requested, upload updated documents with full version history.',
    },
    {
      stepNumber: '04',
      title: 'Bid, Build & Coordinate Sites',
      detail:
        'Once verified, unlock private tenders, active project workspaces, and tokenised invitations for your Site Supervisors.',
    },
  ];
}
