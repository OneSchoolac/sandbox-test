import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { errorMessage } from "../errors";
import * as api from "../services/messagesService";

export const messageKeys = {
  all: ["messages"] as const,
  options: ["messages", "options"] as const,
  list: (page: number) => ["messages", "list", page] as const,
  detail: (id: string, params: object) => ["messages", "detail", id, params] as const,
  preview: (body: api.MessageInput | null) => ["messages", "preview", body] as const,
};

export const useMessageOptions = () => useQuery({ queryKey: messageKeys.options, queryFn: api.getMessageOptions });
export const useMessages = (page: number) => useQuery({
  queryKey: messageKeys.list(page), queryFn: () => api.listMessages({ page, page_size: 20 }), placeholderData: keepPreviousData,
});
export const useMessage = (id: string | null, params: { page?: number; status?: api.DeliveryStatus }) => useQuery({
  queryKey: messageKeys.detail(id ?? "none", params), queryFn: () => api.getMessage(id!, params), enabled: !!id,
  placeholderData: keepPreviousData,
});
/** Live reach / SMS-parts check for the composer; `body` is debounced by the caller. */
export const useMessagePreview = (body: api.MessageInput | null) => useQuery({
  queryKey: messageKeys.preview(body), queryFn: () => api.previewMessage(body!), enabled: !!body,
  placeholderData: keepPreviousData, retry: false,
});
export const useSendMessage = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: api.sendMessage,
    onSuccess: async (data) => {
      await client.invalidateQueries({ queryKey: messageKeys.all });
      const queued = data.stats.queued;
      toast.success(`${queued} message${queued === 1 ? "" : "s"} queued${data.quota_ok ? "" : ". SMS quota used up: SMS/WhatsApp skipped, email sent"}`);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
};
