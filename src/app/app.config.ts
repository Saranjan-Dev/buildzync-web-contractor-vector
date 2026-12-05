import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { environment } from '../environments/environment';
import { routes } from './app.routes';
import { API_BASE_URL } from './core/config/api.config';
import { authInterceptor } from './core/http/auth.interceptor';
import { AuthStubService } from './core/services/auth-stub.service';
import { AuthService } from './core/services/auth.service';
import { ClientDirectoryStubService } from './core/services/client-directory-stub.service';
import { ClientDirectoryService } from './core/services/client-directory.service';
import { CompanyAiVaultStubService } from './core/services/company-ai-vault-stub.service';
import { CompanyAiVaultService } from './core/services/company-ai-vault.service';
import { DashboardStubService } from './core/services/dashboard-stub.service';
import { DashboardService } from './core/services/dashboard.service';
import { ProjectPortfolioStubService } from './core/services/project-portfolio-stub.service';
import { ProjectPortfolioService } from './core/services/project-portfolio.service';
import { ProjectWorkspaceStubService } from './core/services/project-workspace-stub.service';
import { ProjectWorkspaceService } from './core/services/project-workspace.service';
import { ReportsSettingsStubService } from './core/services/reports-settings-stub.service';
import { ReportsSettingsService } from './core/services/reports-settings.service';
import { SiteSupervisorStubService } from './core/services/site-supervisor-stub.service';
import { SiteSupervisorService } from './core/services/site-supervisor.service';
import { StaffManagementStubService } from './core/services/staff-management-stub.service';
import { StaffManagementService } from './core/services/staff-management.service';
import { TenderQuotationStubService } from './core/services/tender-quotation-stub.service';
import { TenderQuotationService } from './core/services/tender-quotation.service';
import { VerificationStubService } from './core/services/verification-stub.service';
import { VerificationService } from './core/services/verification.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(withFetch(), withInterceptors([authInterceptor])),
    { provide: API_BASE_URL, useValue: environment.apiBaseUrl },
    { provide: AuthService, useClass: AuthStubService },
    { provide: VerificationService, useClass: VerificationStubService },
    { provide: DashboardService, useClass: DashboardStubService },
    { provide: TenderQuotationService, useClass: TenderQuotationStubService },
    { provide: ProjectPortfolioService, useClass: ProjectPortfolioStubService },
    { provide: ClientDirectoryService, useClass: ClientDirectoryStubService },
    { provide: StaffManagementService, useClass: StaffManagementStubService },
    { provide: ProjectWorkspaceService, useClass: ProjectWorkspaceStubService },
    { provide: SiteSupervisorService, useClass: SiteSupervisorStubService },
    { provide: CompanyAiVaultService, useClass: CompanyAiVaultStubService },
    { provide: ReportsSettingsService, useClass: ReportsSettingsStubService },
  ],
};
