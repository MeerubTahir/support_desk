import { apiClient } from "./client";
import type { Ticket, TicketListResponse, TicketStatus, TicketPriority } from "../types";

export interface TicketListParams {
  page?: number;
  perPage?: number;
  status?: TicketStatus;
  priority?: TicketPriority;
  assigneeId?: number;
  search?: string;
  sort?: string;
}

export async function listTickets(params: TicketListParams): Promise<TicketListResponse> {
  // Flat bracket-notation keys avoid axios's unreliable nested-object param serialization
  // and match Ransack's expected `q[predicate]=value` query shape directly.
  const query: Record<string, string | number> = {};
  if (params.page) query.page = params.page;
  if (params.perPage) query.per_page = params.perPage;
  if (params.sort) query.sort = params.sort;
  if (params.status) query["q[status_eq]"] = params.status;
  if (params.priority) query["q[priority_eq]"] = params.priority;
  if (params.assigneeId) query["q[assignee_id_eq]"] = params.assigneeId;
  if (params.search) query["q[subject_or_description_cont]"] = params.search;

  const { data } = await apiClient.get<TicketListResponse>("/tickets", { params: query });
  return data;
}

export async function getTicket(id: number): Promise<Ticket> {
  const { data } = await apiClient.get<Ticket>(`/tickets/${id}`);
  return data;
}

export interface CreateTicketPayload {
  subject: string;
  description?: string;
  priority?: TicketPriority;
  requester_email: string;
}

export async function createTicket(payload: CreateTicketPayload): Promise<Ticket> {
  const { data } = await apiClient.post<Ticket>("/tickets", { ticket: payload });
  return data;
}

export async function changeTicketStatus(id: number, status: TicketStatus): Promise<Ticket> {
  const { data } = await apiClient.patch<Ticket>(`/tickets/${id}`, { ticket: { status } });
  return data;
}

export async function assignTicket(id: number, agentId: number): Promise<Ticket> {
  const { data } = await apiClient.patch<Ticket>(`/tickets/${id}/assign`, { agent_id: agentId });
  return data;
}

export async function addComment(ticketId: number, body: string) {
  const { data } = await apiClient.post(`/tickets/${ticketId}/comments`, { comment: { body } });
  return data;
}
