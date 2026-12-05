import { HttpErrorResponse } from '@angular/common/http';
import type { ApiProblemDetails } from '../../data/models';

export class ApiError extends Error {
  readonly status: number;
  readonly problem: ApiProblemDetails;
  readonly correlationId: string | null;
  readonly fieldErrors: Readonly<Record<string, readonly string[]>>;

  constructor(
    message: string,
    status: number,
    problem: ApiProblemDetails,
    correlationId: string | null = null,
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.problem = problem;
    this.correlationId = correlationId;
    this.fieldErrors = problem.errors ?? {};
  }

  static fromHttpError(error: HttpErrorResponse, fallbackCorrelationId: string | null = null): ApiError {
    const correlationId =
      error.headers?.get('X-Correlation-ID') ?? fallbackCorrelationId;

    const payload = error.error;
    if (isProblemDetails(payload)) {
      const msg = payload.detail || payload.title || `Request failed (${error.status})`;
      return new ApiError(msg, error.status, payload, payload.correlationId ?? correlationId);
    }

    const fallbackTitle = error.status === 0
      ? 'Network error — unable to reach BuildZync API'
      : error.statusText || `HTTP Error ${error.status}`;

    const problem: ApiProblemDetails = {
      title: fallbackTitle,
      status: error.status,
      detail: typeof payload === 'string' && payload.trim().length > 0 ? payload : undefined,
      correlationId: correlationId ?? undefined,
    };

    return new ApiError(problem.detail ?? problem.title, error.status, problem, correlationId);
  }
}

function isProblemDetails(value: unknown): value is ApiProblemDetails {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Partial<ApiProblemDetails>;
  return typeof candidate.title === 'string' && typeof candidate.status === 'number';
}
