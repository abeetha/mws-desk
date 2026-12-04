import { httpClient } from '@/api/httpClient';
import type {
  AssignTicketRequest,
  CreateTicketRequest,
  PageResponse,
  TicketActivityResponse,
  TicketListQueryParams,
  TicketResponse,
  UpdateTicketPriorityRequest,
  UpdateTicketStatusRequest,
} from '@/types/api';

export const ticketsApi = {
  async list(params: TicketListQueryParams = {}): Promise<PageResponse<TicketResponse>> {
    const query: Record<string, string | number | boolean> = {};
    if (params.status) query.status = params.status;
    if (params.priority) query.priority = params.priority;
    if (params.assignedToMe !== undefined) query.assignedToMe = params.assignedToMe;
    if (params.page !== undefined) query.page = params.page;
    if (params.size !== undefined) query.size = params.size;
    if (params.sortBy) query.sortBy = params.sortBy;
    if (params.sortDir) query.sortDir = params.sortDir;

    const { data } = await httpClient.get<PageResponse<TicketResponse>>('/tickets', {
      params: query,
    });
    return data;
  },

  async getById(id: string): Promise<TicketResponse> {
    const { data } = await httpClient.get<TicketResponse>(`/tickets/${id}`);
    return data;
  },

  async create(payload: CreateTicketRequest): Promise<TicketResponse> {
    const { data } = await httpClient.post<TicketResponse>('/tickets', payload);
    return data;
  },

  async assign(id: string, payload: AssignTicketRequest): Promise<TicketResponse> {
    const { data } = await httpClient.post<TicketResponse>(`/tickets/${id}/assign`, payload);
    return data;
  },

  async updateStatus(id: string, payload: UpdateTicketStatusRequest): Promise<TicketResponse> {
    const { data } = await httpClient.patch<TicketResponse>(`/tickets/${id}/status`, payload);
    return data;
  },

  async updatePriority(id: string, payload: UpdateTicketPriorityRequest): Promise<TicketResponse> {
    const { data } = await httpClient.patch<TicketResponse>(`/tickets/${id}/priority`, payload);
    return data;
  },

  async listActivities(id: string): Promise<TicketActivityResponse[]> {
    const { data } = await httpClient.get<TicketActivityResponse[]>(`/tickets/${id}/activities`);
    return data;
  },
};
