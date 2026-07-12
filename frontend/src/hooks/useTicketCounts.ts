import { useQueries } from "@tanstack/react-query";
import { listTickets } from "../api/tickets";
import type { TicketStatus } from "../types";

const STATUSES: TicketStatus[] = ["open", "in_progress", "resolved", "closed"];

export function useTicketCounts() {
  const results = useQueries({
    queries: STATUSES.map((status) => ({
      queryKey: ["ticket-count", status],
      queryFn: () => listTickets({ status, perPage: 1 }),
      select: (data: Awaited<ReturnType<typeof listTickets>>) => data.meta.count,
    })),
  });

  const counts: Record<TicketStatus, number | undefined> = {
    open: results[0].data,
    in_progress: results[1].data,
    resolved: results[2].data,
    closed: results[3].data,
  };

  return { counts, isLoading: results.some((r) => r.isLoading) };
}
