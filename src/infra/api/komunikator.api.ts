import { ENDPOINTS, REFERERS } from "../../shared/constants.js";
import type { HttpClient } from "../http/client.js";

export type MessageBox = "inbox" | "outbox";

export type MessageListRequest = {
  box: MessageBox;
  page: number;
  pageSize: number;
};

export type MessageListResponse = {
  d?: {
    ListData?: unknown[];
  };
};

export type MessageDetailResponse = {
  d?: {
    rekord?: unknown;
  };
};

export async function fetchMessages(http: HttpClient, req: MessageListRequest): Promise<MessageListResponse> {
  const isInbox = req.box === "inbox";
  const path = isInbox ? ENDPOINTS.messagesInbox : ENDPOINTS.messagesOutbox;
  const view = isInbox ? "Odebrane" : "Wyslane";

  return http.postJson<MessageListResponse>(path, {
    args: {
      ListDataStrInfo: {
        strona: req.page,
        iloscNaStrone: req.pageSize,
        kolumnaSort: null,
        kierunekSort: null,
        rowCount: -1,
        filtr: [],
      },
      listViewName: view,
    },
  }, {
    headers: {
      Referer: new URL(REFERERS.messages, http.axios.defaults.baseURL).toString(),
      Origin: http.axios.defaults.baseURL,
    },
  });
}

export async function fetchMessageDetail(http: HttpClient, messageId: number): Promise<MessageDetailResponse> {
  return http.postJson<MessageDetailResponse>(ENDPOINTS.messageDetail, {
    id: messageId,
    replyId: "",
    forwardId: "",
  }, {
    headers: {
      Referer: new URL(REFERERS.messages, http.axios.defaults.baseURL).toString(),
      Origin: http.axios.defaults.baseURL,
    },
  });
}
