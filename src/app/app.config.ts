import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { environment } from '../environments/environment';
import { routes } from './app.routes';
import { API_BASE_URL } from './core/config/api.config';
import { authInterceptor } from './core/http/auth.interceptor';
import { AuthStubService } from './core/services/auth-stub.service';
import { AuthService } from './core/services/auth.service';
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
  ],
};
