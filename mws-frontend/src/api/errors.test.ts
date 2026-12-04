import { AxiosError, AxiosHeaders } from 'axios';
import { describe, expect, it } from 'vitest';
import { ApiClientError, normalizeApiError } from '@/api/errors';

describe('normalizeApiError', () => {
  it('extracts structured backend ApiErrorResponse payloads including fieldErrors', () => {
    const axiosErr = new AxiosError(
      'Request failed with status code 400',
      'ERR_BAD_REQUEST',
      undefined,
      undefined,
      {
        status: 400,
        statusText: 'Bad Request',
        headers: {},
        config: { headers: new AxiosHeaders() },
        data: {
          timestamp: '2026-11-30T00:00:00Z',
          status: 400,
          error: 'Bad Request',
          code: 'VALIDATION_ERROR',
          message: 'Request validation failed.',
          path: '/api/v1/tickets',
          fieldErrors: {
            title: 'Title must be between 3 and 200 characters.',
          },
        },
      }
    );

    const normalized = normalizeApiError(axiosErr);
    expect(normalized).toBeInstanceOf(ApiClientError);
    expect(normalized.status).toBe(400);
    expect(normalized.code).toBe('VALIDATION_ERROR');
    expect(normalized.message).toBe('Request validation failed.');
    expect(normalized.fieldErrors?.title).toBe('Title must be between 3 and 200 characters.');
  });

  it('normalizes 403 forbidden and network failures cleanly', () => {
    const forbiddenErr = new AxiosError(
      'Forbidden',
      'ERR_BAD_REQUEST',
      undefined,
      undefined,
      {
        status: 403,
        statusText: 'Forbidden',
        headers: {},
        config: { headers: new AxiosHeaders() },
        data: {},
      }
    );

    const normalized403 = normalizeApiError(forbiddenErr);
    expect(normalized403.status).toBe(403);
    expect(normalized403.code).toBe('FORBIDDEN');

    const networkErr = new AxiosError('Network Error', 'ERR_NETWORK');
    const normalizedNet = normalizeApiError(networkErr);
    expect(normalizedNet.status).toBe(0);
    expect(normalizedNet.code).toBe('NETWORK_ERROR');
    expect(normalizedNet.message).toMatch(/unable to reach the mws api server/i);
  });
});
