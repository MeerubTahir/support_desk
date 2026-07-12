import { useMutation, useQueryClient } from "@tanstack/react-query";
import { App } from "antd";
import { assignTicket } from "../api/tickets";
import type { Ticket, User } from "../types";

interface AssignVars {
  agent: Pick<User, "id" | "name" | "email">;
}

export function useAssignTicket(ticketId: number) {
  const queryClient = useQueryClient();
  const { message } = App.useApp();

  return useMutation({
    mutationFn: ({ agent }: AssignVars) => assignTicket(ticketId, agent.id),
    onMutate: async ({ agent }) => {
      await queryClient.cancelQueries({ queryKey: ["ticket", ticketId] });
      const previous = queryClient.getQueryData<Ticket>(["ticket", ticketId]);
      if (previous) {
        queryClient.setQueryData<Ticket>(["ticket", ticketId], {
          ...previous,
          assignee: agent,
          status: previous.status === "open" ? "in_progress" : previous.status,
        });
      }
      return { previous };
    },
    onError: (_error, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(["ticket", ticketId], context.previous);
      }
      message.error("Couldn't reassign — reverted.");
    },
    onSuccess: () => {
      message.success("Ticket reassigned.");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["ticket", ticketId] });
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
    },
  });
}
