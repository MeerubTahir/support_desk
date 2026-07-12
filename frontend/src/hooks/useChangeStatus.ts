import { useMutation, useQueryClient } from "@tanstack/react-query";
import { App } from "antd";
import { changeTicketStatus } from "../api/tickets";
import type { Ticket, TicketStatus } from "../types";

export function useChangeStatus(ticketId: number) {
  const queryClient = useQueryClient();
  const { message } = App.useApp();

  return useMutation({
    mutationFn: (status: TicketStatus) => changeTicketStatus(ticketId, status),
    onMutate: async (status) => {
      await queryClient.cancelQueries({ queryKey: ["ticket", ticketId] });
      const previous = queryClient.getQueryData<Ticket>(["ticket", ticketId]);
      if (previous) {
        queryClient.setQueryData<Ticket>(["ticket", ticketId], { ...previous, status });
      }
      return { previous };
    },
    onError: (_error, _status, context) => {
      if (context?.previous) {
        queryClient.setQueryData(["ticket", ticketId], context.previous);
      }
      message.error("Couldn't update status — reverted.");
    },
    onSuccess: () => {
      message.success("Status updated.");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["ticket", ticketId] });
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
    },
  });
}
