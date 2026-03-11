import { ENDPOINTS, REFERERS } from "../../shared/constants.js";
import type { HttpClient } from "../http/client.js";

export type AnnouncementsRequest = {
  childId: string;
  page: number;
  pageSize: number;
  all: boolean;
};

export type AnnouncementsResponse = {
  d?: {
    ListK?: unknown[];
  };
};

export async function fetchAnnouncements(http: HttpClient, req: AnnouncementsRequest): Promise<AnnouncementsResponse> {
  return http.postJson<AnnouncementsResponse>(ENDPOINTS.announcements, {
    param: {
      strona: req.page,
      iloscNaStrone: req.pageSize,
      iloscRekordow: -1,
      kolumnaSort: null,
      kierunekSort: 0,
      maxIloscZaznaczonych: 0,
    },
    idDziecko: req.childId,
    czyWszystkie: req.all,
    dzien: null,
  }, {
    headers: {
      Referer: new URL(REFERERS.announcements, http.axios.defaults.baseURL).toString(),
      Origin: http.axios.defaults.baseURL,
    },
  });
}
