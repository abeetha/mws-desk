import { httpClient } from '@/api/httpClient';
import type {
  AuthenticatedUserResponse,
  LoginRequest,
  LoginResponse,
} from '@/types/api';

export const authApi = {
  async login(payload: LoginRequest): Promise<LoginResponse> {
    const body: LoginRequest = {
      email: payload.email.trim(),
      password: payload.password,
      ...(payload.tenantSlug?.trim() ? { tenantSlug: payload.tenantSlug.trim().toLowerCase() } : {}),
    };
    const { data } = await httpClient.post<LoginResponse>('/auth/login', body);
    return data;
  },

  async me(): Promise<AuthenticatedUserResponse> {
    const { data } = await httpClient.get<AuthenticatedUserResponse>('/auth/me');
    return data;
  },

  async logout(): Promise<void> {
    await httpClient.post('/auth/logout');
  },
};
