import { useMutation, useQueryClient } from "@tanstack/react-query";
import { App } from "antd";
import { addComment } from "../api/tickets";

export function useAddComment(ticketId: number) {
  const queryClient = useQueryClient();
  const { message } = App.useApp();

  return useMutation({
    mutationFn: (body: string) => addComment(ticketId, body),
    onSuccess: () => {
      message.success("Comment added.");
      queryClient.invalidateQueries({ queryKey: ["ticket", ticketId] });
    },
    onError: () => {
      message.error("Couldn't add comment — please try again.");
    },
  });
}
