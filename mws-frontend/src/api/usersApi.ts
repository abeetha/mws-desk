import { httpClient } from '@/api/httpClient';
import type {
  CreateTenantUserRequest,
  RoleCode,
  TenantUserResponse,
  UpdateMembershipStatusRequest,
} from '@/types/api';

export const usersApi = {
  async list(role?: RoleCode): Promise<TenantUserResponse[]> {
    const { data } = await httpClient.get<TenantUserResponse[]>('/users', {
      params: role ? { role } : undefined,
    });
    return data;
  },

  async create(payload: CreateTenantUserRequest): Promise<TenantUserResponse> {
    const { data } = await httpClient.post<TenantUserResponse>('/users', payload);
    return data;
  },

  async updateStatus(
    userId: string,
    payload: UpdateMembershipStatusRequest
  ): Promise<TenantUserResponse> {
    const { data } = await httpClient.patch<TenantUserResponse>(
      `/users/${userId}/status`,
      payload
    );
    return data;
  },
};
