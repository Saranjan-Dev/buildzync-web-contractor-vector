import { HttpClient, HttpContext, HttpErrorResponse, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';
import { API_BASE_URL, SKIP_AUTH_CONTEXT } from '../config/api.config';
import { ApiError } from './api-error';

export type QueryParamPrimitive = string | number | boolean;
export type QueryParamValue = QueryParamPrimitive | readonly QueryParamPrimitive[] | null | undefined;

export interface ApiRequestOptions {
  params?: Readonly<Record<string, QueryParamValue>>;
  headers?: Readonly<Record<string, string>>;
  idempotencyKey?: string;
  skipAuth?: boolean;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  get<T>(path: string, options?: ApiRequestOptions): Observable<T> {
    return this.http
      .get<T>(this.resolveUrl(path), this.buildHttpOptions(options))
      .pipe(catchError((err: unknown) => this.handleError(err)));
  }

  post<T, TBody = unknown>(path: string, body: TBody, options?: ApiRequestOptions): Observable<T> {
    return this.http
      .post<T>(this.resolveUrl(path), body, this.buildHttpOptions(options))
      .pipe(catchError((err: unknown) => this.handleError(err)));
  }

  put<T, TBody = unknown>(path: string, body: TBody, options?: ApiRequestOptions): Observable<T> {
    return this.http
      .put<T>(this.resolveUrl(path), body, this.buildHttpOptions(options))
      .pipe(catchError((err: unknown) => this.handleError(err)));
  }

  patch<T, TBody = unknown>(path: string, body: TBody, options?: ApiRequestOptions): Observable<T> {
    return this.http
      .patch<T>(this.resolveUrl(path), body, this.buildHttpOptions(options))
      .pipe(catchError((err: unknown) => this.handleError(err)));
  }

  delete<T>(path: string, options?: ApiRequestOptions): Observable<T> {
    return this.http
      .delete<T>(this.resolveUrl(path), this.buildHttpOptions(options))
      .pipe(catchError((err: unknown) => this.handleError(err)));
  }

  upload<T>(path: string, formData: FormData, options?: ApiRequestOptions): Observable<T> {
    return this.http
      .post<T>(this.resolveUrl(path), formData, this.buildHttpOptions(options))
      .pipe(catchError((err: unknown) => this.handleError(err)));
  }

  private resolveUrl(path: string): string {
    if (path.startsWith('http://') || path.startsWith('https://')) {
      return path;
    }
    const cleanBase = this.baseUrl.replace(/\/+$/, '');
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    return `${cleanBase}${cleanPath}`;
  }

  private buildHttpOptions(options?: ApiRequestOptions): {
    headers: HttpHeaders;
    params: HttpParams;
    context: HttpContext;
  } {
    let headers = new HttpHeaders({
      'X-Correlation-ID': this.createCorrelationId(),
    });

    if (options?.idempotencyKey) {
      headers = headers.set('Idempotency-Key', options.idempotencyKey);
    }

    if (options?.headers) {
      for (const [key, value] of Object.entries(options.headers)) {
        headers = headers.set(key, value);
      }
    }

    let params = new HttpParams();
    if (options?.params) {
      for (const [key, rawValue] of Object.entries(options.params)) {
        if (rawValue === null || rawValue === undefined) {
          continue;
        }
        if (Array.isArray(rawValue)) {
          for (const item of rawValue) {
            params = params.append(key, String(item));
          }
        } else {
          params = params.set(key, String(rawValue));
        }
      }
    }

    const context = new HttpContext().set(SKIP_AUTH_CONTEXT, options?.skipAuth === true);
    return { headers, params, context };
  }

  private handleError(error: unknown): Observable<never> {
    if (error instanceof HttpErrorResponse) {
      return throwError(() => ApiError.fromHttpError(error));
    }
    return throwError(() => error);
  }

  private createCorrelationId(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return `bz-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }
}
