import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { catchError, firstValueFrom, of } from 'rxjs';
import { environment } from '../environments/environment';
import { routes } from './app.routes';
import { API_BASE_URL } from './core/config/api.config';
import { authInterceptor } from './core/http/auth.interceptor';
import { AuthService } from './core/services/auth.service';
import { ClientDirectoryService } from './core/services/client-directory.service';
import { CompanyAiVaultService } from './core/services/company-ai-vault.service';
import { ContractorAiService } from './core/services/contractor-ai.service';
import { CostingService } from './core/services/costing.service';
import { DashboardService } from './core/services/dashboard.service';
import { OwnerDecisionsService } from './core/services/owner-decisions.service';
import { ProcurementService } from './core/services/procurement.service';
import { ProjectPortfolioService } from './core/services/project-portfolio.service';
import { ProjectWorkspaceService } from './core/services/project-workspace.service';
import { ReportsSettingsService } from './core/services/reports-settings.service';
import { SiteSupervisorService } from './core/services/site-supervisor.service';
import { StaffManagementService } from './core/services/staff-management.service';
import { TenderQuotationService } from './core/services/tender-quotation.service';
import { VerificationService } from './core/services/verification.service';
import { HttpAuthService } from './data/services/http-auth.service';
import { HttpClientDirectoryService } from './data/services/http-client-directory.service';
import { HttpCompanyAiVaultService } from './data/services/http-company-ai-vault.service';
import { HttpContractorAiService } from './data/services/http-contractor-ai.service';
import { HttpCostingService } from './data/services/http-costing.service';
import { HttpDashboardService } from './data/services/http-dashboard.service';
import { HttpOwnerDecisionsService } from './data/services/http-owner-decisions.service';
import { HttpProcurementService } from './data/services/http-procurement.service';
import { HttpProjectPortfolioService } from './data/services/http-project-portfolio.service';
import { HttpProjectWorkspaceService } from './data/services/http-project-workspace.service';
import { HttpReportsSettingsService } from './data/services/http-reports-settings.service';
import { HttpSiteSupervisorService } from './data/services/http-site-supervisor.service';
import { HttpStaffManagementService } from './data/services/http-staff-management.service';
import { HttpTenderQuotationService } from './data/services/http-tender-quotation.service';
import { HttpVerificationService } from './data/services/http-verification.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(withFetch(), withInterceptors([authInterceptor])),
    { provide: API_BASE_URL, useValue: environment.apiBaseUrl },
    { provide: AuthService, useClass: HttpAuthService },
    { provide: VerificationService, useClass: HttpVerificationService },
    { provide: DashboardService, useClass: HttpDashboardService },
    { provide: TenderQuotationService, useClass: HttpTenderQuotationService },
    { provide: ProjectPortfolioService, useClass: HttpProjectPortfolioService },
    { provide: ClientDirectoryService, useClass: HttpClientDirectoryService },
    { provide: StaffManagementService, useClass: HttpStaffManagementService },
    { provide: ProjectWorkspaceService, useClass: HttpProjectWorkspaceService },
    { provide: SiteSupervisorService, useClass: HttpSiteSupervisorService },
    { provide: CompanyAiVaultService, useClass: HttpCompanyAiVaultService },
    { provide: ReportsSettingsService, useClass: HttpReportsSettingsService },
    { provide: ProcurementService, useClass: HttpProcurementService },
    { provide: CostingService, useClass: HttpCostingService },
    { provide: OwnerDecisionsService, useClass: HttpOwnerDecisionsService },
    { provide: ContractorAiService, useClass: HttpContractorAiService },
    provideAppInitializer(() => {
      const authService = inject(AuthService);
      return firstValueFrom(authService.hydrateSession().pipe(catchError(() => of(null))));
    }),
  ],
};
