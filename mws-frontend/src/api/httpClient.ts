import axios from 'axios';
import { normalizeApiError } from '@/api/errors';
import { tokenStore } from '@/api/tokenStore';

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.trim() || 'http://localhost:8082/api/v1';

type UnauthorizedListener = (message: string) => void;

let unauthorizedListener: UnauthorizedListener | null = null;

export function registerUnauthorizedListener(listener: UnauthorizedListener | null): void {
  unauthorizedListener = listener;
}

export const httpClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
  timeout: 15000,
});

httpClient.interceptors.request.use((config) => {
  const token = tokenStore.getAccessToken();
  const url = config.url ?? '';
  const isLoginRequest = url.endsWith('/auth/login');

  if (token && !isLoginRequest) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});

httpClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const normalized = normalizeApiError(error);
    const requestUrl = axios.isAxiosError(error) ? (error.config?.url ?? '') : '';
    const isAuthLifecycleEndpoint =
      requestUrl.endsWith('/auth/login') || requestUrl.endsWith('/auth/logout');

    if (normalized.status === 401 && !isAuthLifecycleEndpoint && tokenStore.getAccessToken()) {
      unauthorizedListener?.(normalized.message);
    }

    return Promise.reject(normalized);
  }
);
