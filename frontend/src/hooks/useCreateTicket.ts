import { useMutation, useQueryClient } from "@tanstack/react-query";
import { App } from "antd";
import { createTicket, type CreateTicketPayload } from "../api/tickets";

export function useCreateTicket() {
  const queryClient = useQueryClient();
  const { message } = App.useApp();

  return useMutation({
    mutationFn: (payload: CreateTicketPayload) => createTicket(payload),
    onSuccess: () => {
      message.success("Ticket created.");
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
    },
    onError: () => {
      message.error("Couldn't create the ticket — check the form and try again.");
    },
  });
}
