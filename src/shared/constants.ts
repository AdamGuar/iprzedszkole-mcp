export const DEFAULT_BASE_URL = "https://iprzedszkole.progman.pl";

export const ENDPOINTS = {
  loginPage: "/iprzedszkole/Authentication/Login.aspx",
  panel: "/iprzedszkole/Pages/PanelRodzica/ws_PanelRodzica.asmx/GetPanelRodzica",
  announcements: "/iprzedszkole/Pages/PanelRodzica/Ogloszenia/ws_Ogloszenia.asmx/pobierzListeDziecka",
  mealPlan: "/iprzedszkole/Pages/PanelRodzica/Jadlospis/ws_JadlospisPr.asmx/pobierzListe",
  messagesInbox: "/iprzedszkole/Pages/Komunikator/ws_Komunikator.asmx/GetListDataOdebrane",
  messagesOutbox: "/iprzedszkole/Pages/Komunikator/ws_Komunikator.asmx/GetListDataWyslane",
  messageDetail: "/iprzedszkole/Pages/Komunikator/ws_Komunikator.asmx/pobierzRekord",
} as const;

export const REFERERS = {
  announcements: "/iprzedszkole/Pages/PanelRodzica/Ogloszenia/Ogloszenia.aspx",
  mealPlan: "/iprzedszkole/Pages/PanelRodzica/Jadlospis/Jadlospis.aspx",
  messages: "/iprzedszkole/Pages/PanelRodzica/Wiadomosci/Wiadomosci.aspx",
  start: "/iprzedszkole/Pages/PanelRodzica/Start/Start.aspx",
} as const;
