import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BzIconComponent, FeaturePlaceholderComponent } from '../../../../shared/components';

@Component({
  selector: 'app-landing-page',
  standalone: true,
  imports: [RouterLink, BzIconComponent, FeaturePlaceholderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="bz-public-page">
      <header class="bz-public-bar">
        <div class="bz-public-brand">
          <span class="bz-public-mark">BZ</span>
          <span>BuildZync Contractor &amp; Site Operations</span>
        </div>
        <div class="bz-public-actions">
          <a class="bz-btn bz-btn-secondary bz-btn-sm" [routerLink]="['/auth']" [queryParams]="{ mode: 'register' }">
            Register Firm
          </a>
          <a class="bz-btn bz-btn-primary bz-btn-sm" [routerLink]="['/auth']" [queryParams]="{ mode: 'signin' }">
            <app-bz-icon name="lock" [size]="14" />
            <span>Sign In</span>
          </a>
        </div>
      </header>

      <main class="bz-public-main">
        <app-feature-placeholder
          screenId="CON-SCR-001"
          title="Public Landing & Verified Contractor Directory"
          subtitle="Discover CIDA-verified BuildZync contracting firms or sign in to your company workspace."
          roleScope="Public / Guest"
          icon="building"
        />
      </main>
    </div>
  `,
  styles: [
    `
      .bz-public-page {
        min-height: 100vh;
        background: var(--bz-bg);
      }

      .bz-public-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: var(--bz-space-4) var(--bz-space-6);
        background: var(--bz-surface);
        border-bottom: 1px solid var(--bz-border);
      }

      .bz-public-brand {
        display: flex;
        align-items: center;
        gap: var(--bz-space-3);
        font-family: var(--bz-font-display);
        font-weight: 800;
        color: var(--bz-slate-900);
      }

      .bz-public-mark {
        width: 32px;
        height: 32px;
        border-radius: var(--bz-radius-xs);
        background: var(--bz-orange);
        color: #ffffff;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }

      .bz-public-actions {
        display: flex;
        gap: var(--bz-space-2);
      }

      .bz-public-main {
        max-width: 1120px;
        margin: 0 auto;
        padding: var(--bz-space-6);
      }
    `,
  ],
})
export class LandingPageComponent {}
