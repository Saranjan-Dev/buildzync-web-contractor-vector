import { HttpContextToken } from '@angular/common/http';
import { InjectionToken } from '@angular/core';

export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL');

/** Set to true on requests that must bypass Authorization header injection (e.g. sign-in, token refresh). */
export const SKIP_AUTH_CONTEXT = new HttpContextToken<boolean>(() => false);
