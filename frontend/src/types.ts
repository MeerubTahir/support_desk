export type Role = "admin" | "agent";
export type TicketStatus = "open" | "in_progress" | "resolved" | "closed";
export type TicketPriority = "low" | "medium" | "high";

export interface User {
  id: number;
  email: string;
  name: string;
  role: Role;
}

export interface CommentEntry {
  id: number;
  body: string;
  author: { id: number; name: string };
  created_at: string;
}

export interface AuditLogEntry {
  id: number;
  from_status: TicketStatus;
  to_status: TicketStatus;
  user: { id: number; name: string };
  created_at: string;
}

export interface Ticket {
  id: number;
  subject: string;
  description: string | null;
  status: TicketStatus;
  priority: TicketPriority;
  requester_email: string;
  assignee: { id: number; name: string; email: string } | null;
  created_at: string;
  updated_at: string;
  comments?: CommentEntry[];
  audit_log?: AuditLogEntry[];
}

export interface PageMeta {
  page: number;
  items: number;
  count: number;
  pages: number;
}

export interface TicketListResponse {
  tickets: Ticket[];
  meta: PageMeta;
}

export interface LoginResponse {
  token: string;
  user: User;
}

export interface ApiErrorBody {
  error?: string;
  errors?: string[];
}
