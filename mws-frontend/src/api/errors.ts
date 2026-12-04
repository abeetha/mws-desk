import axios from 'axios';
import type { ApiErrorResponse } from '@/types/api';

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fieldErrors: Record<string, string> | undefined;
  readonly path: string | undefined;

  constructor(
    message: string,
    status: number,
    code: string,
    fieldErrors?: Record<string, string>,
    path?: string
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
    this.path = path;
  }
}

function isApiErrorPayload(data: unknown): data is ApiErrorResponse {
  return (
    typeof data === 'object' &&
    data !== null &&
    'message' in data &&
    typeof (data as { message: unknown }).message === 'string'
  );
}

export function normalizeApiError(error: unknown): ApiClientError {
  if (error instanceof ApiClientError) {
    return error;
  }

  if (axios.isAxiosError(error)) {
    const status = error.response?.status ?? 0;
    const data: unknown = error.response?.data;

    if (isApiErrorPayload(data)) {
      return new ApiClientError(
        data.message,
        data.status ?? status,
        data.code ?? 'API_ERROR',
        data.fieldErrors,
        data.path
      );
    }

    if (!error.response) {
      return new ApiClientError(
        'Unable to reach the MWS API server. Please verify the backend is running.',
        0,
        'NETWORK_ERROR'
      );
    }

    if (status === 401) {
      return new ApiClientError(
        'Authentication required or session expired. Please sign in again.',
        401,
        'UNAUTHORIZED'
      );
    }

    if (status === 403) {
      return new ApiClientError(
        'You do not have permission to perform this action.',
        403,
        'FORBIDDEN'
      );
    }

    if (status === 404) {
      return new ApiClientError(
        'The requested resource was not found.',
        404,
        'RESOURCE_NOT_FOUND'
      );
    }

    return new ApiClientError(
      error.message || 'An unexpected server error occurred.',
      status,
      'HTTP_ERROR'
    );
  }

  if (error instanceof Error) {
    return new ApiClientError(error.message, 0, 'UNEXPECTED_ERROR');
  }

  return new ApiClientError('An unexpected error occurred.', 0, 'UNEXPECTED_ERROR');
}

export function getErrorMessage(error: unknown, fallback = 'Something went wrong.'): string {
  const normalized = normalizeApiError(error);
  return normalized.message || fallback;
}
