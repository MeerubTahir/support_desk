import { Tag } from "antd";
import type { TicketPriority, TicketStatus } from "../types";

const STATUS_COLORS: Record<TicketStatus, string> = {
  open: "blue",
  in_progress: "gold",
  resolved: "green",
  closed: "default",
};

const STATUS_LABELS: Record<TicketStatus, string> = {
  open: "Open",
  in_progress: "In Progress",
  resolved: "Resolved",
  closed: "Closed",
};

export function StatusTag({ status }: { status: TicketStatus }) {
  return <Tag color={STATUS_COLORS[status]}>{STATUS_LABELS[status]}</Tag>;
}

const PRIORITY_COLORS: Record<TicketPriority, string> = {
  low: "default",
  medium: "orange",
  high: "red",
};

export function PriorityTag({ priority }: { priority: TicketPriority }) {
  return <Tag color={PRIORITY_COLORS[priority]}>{priority.toUpperCase()}</Tag>;
}
