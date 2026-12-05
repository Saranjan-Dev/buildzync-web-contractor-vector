import { HttpErrorResponse } from '@angular/common/http';
import type { ApiProblemDetails } from '../../data/models';

export class ApiError extends Error {
  readonly status: number;
  readonly problem: ApiProblemDetails;
  readonly correlationId: string | null;
  readonly errorCode: string | null;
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
    this.correlationId = correlationId ?? problem.correlationId ?? problem.traceId ?? null;
    this.errorCode = problem.errorCode ?? null;
    this.fieldErrors = normalizeFieldErrors(problem);
  }

  static fromHttpError(error: HttpErrorResponse, fallbackCorrelationId: string | null = null): ApiError {
    const correlationId =
      error.headers?.get('X-Correlation-ID') ?? fallbackCorrelationId;

    const payload = error.error;
    if (isProblemDetails(payload)) {
      const normalizedFields = normalizeFieldErrors(payload);
      const baseMsg = payload.detail || payload.title || `Request failed (${error.status})`;
      const firstFieldMsg = getFirstFieldMessage(normalizedFields);
      const isGenericDetail =
        !payload.detail ||
        payload.detail === 'One or more request fields failed validation.';
      const msg =
        firstFieldMsg && isGenericDetail
          ? `${baseMsg} (${firstFieldMsg})`
          : baseMsg;

      return new ApiError(
        msg,
        error.status,
        payload,
        payload.correlationId ?? payload.traceId ?? correlationId,
      );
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

function normalizeFieldErrors(
  problem: ApiProblemDetails,
): Readonly<Record<string, readonly string[]>> {
  const result: Record<string, string[]> = {};

  if (problem.errors) {
    for (const [key, messages] of Object.entries(problem.errors)) {
      if (Array.isArray(messages) && messages.length > 0) {
        result[key] = [...messages];
      }
    }
  }

  if (Array.isArray(problem.fieldErrors)) {
    for (const item of problem.fieldErrors) {
      if (!item || typeof item.field !== 'string') {
        continue;
      }
      const fieldKey = item.field || 'general';
      const msg = item.message || item.code || 'Invalid value.';
      if (!result[fieldKey]) {
        result[fieldKey] = [];
      }
      if (!result[fieldKey].includes(msg)) {
        result[fieldKey].push(msg);
      }
    }
  }

  return result;
}

function getFirstFieldMessage(
  fieldErrors: Readonly<Record<string, readonly string[]>>,
): string | null {
  for (const [field, msgs] of Object.entries(fieldErrors)) {
    if (msgs.length > 0) {
      return field && field !== 'general' ? `${field}: ${msgs[0]}` : msgs[0];
    }
  }
  return null;
}

function isProblemDetails(value: unknown): value is ApiProblemDetails {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Partial<ApiProblemDetails>;
  return (
    typeof candidate.title === 'string' &&
    (typeof candidate.status === 'number' || typeof candidate.detail === 'string')
  );
}
