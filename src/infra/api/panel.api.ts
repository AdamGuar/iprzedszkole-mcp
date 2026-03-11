import { ENDPOINTS, REFERERS } from "../../shared/constants.js";
import type { HttpClient } from "../http/client.js";

export type PanelResponse = {
  d?: {
    rekord?: {
      DzieciList?: Array<{ Id?: string | number; Name?: string }>;
    };
  };
};

export async function getPanelRodzica(http: HttpClient): Promise<PanelResponse> {
  return http.postJson<PanelResponse>(ENDPOINTS.panel, {}, {
    headers: {
      Referer: new URL(REFERERS.start, http.axios.defaults.baseURL).toString(),
      Origin: http.axios.defaults.baseURL,
    },
  });
}
