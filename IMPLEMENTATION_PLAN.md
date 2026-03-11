# IMPLEMENTATION_PLAN

## 1. Goal and Scope

Build a Node.js MCP server (STDIO transport) runnable with `npx`, integrating with `iprzedszkole.progman.pl` using only endpoints proven in captured HAR files.

Current scope is read-only:
- Tablica ogloszen (announcements)
- Wiadomosci (messages)
- Jadlospis (meal plan)

Out of scope for phase 1:
- Sending messages
- Marking messages as read/unread
- Any write/mutation operation not present in HAR

---

## 2. Evidence-Based Endpoints (from HAR)

Only these endpoints should be implemented in phase 1, because they are confirmed by HAR captures:

### Authentication + bootstrapping
- `POST /iprzedszkole/Authentication/Login.aspx` (302 observed)
- `POST /iprzedszkole/Pages/PanelRodzica/ws_PanelRodzica.asmx/GetPanelRodzica` (200)

### Tablica ogloszen
- `POST /iprzedszkole/Pages/PanelRodzica/Ogloszenia/ws_Ogloszenia.asmx/pobierzListeDziecka` (200)

### Jadlospis
- `POST /iprzedszkole/Pages/PanelRodzica/Jadlospis/ws_JadlospisPr.asmx/pobierzListe` (200)

### Wiadomosci
- `POST /iprzedszkole/Pages/Komunikator/ws_Komunikator.asmx/GetListDataOdebrane` (200)
- `POST /iprzedszkole/Pages/Komunikator/ws_Komunikator.asmx/GetListDataWyslane` (200)
- `POST /iprzedszkole/Pages/Komunikator/ws_Komunikator.asmx/pobierzRekord` (200)
- Optional directory endpoints observed and safe to expose later:
  - `POST /iprzedszkole/Pages/Komunikator/ws_Komunikator.asmx/pobierzListeUzytkownikow`
  - `POST /iprzedszkole/Pages/Komunikator/ws_Komunikator.asmx/pobierzListeOpiekonow`
  - `POST /iprzedszkole/Pages/Komunikator/ws_Komunikator.asmx/pobierzListeGrup`

Note: HAR has redacted cookies, but this does not block implementation. Cookie handling should be automatic via cookie jar.

---

## 3. Target Runtime and Packaging

### Runtime
- Node.js 20+
- TypeScript (recommended) or modern JS

### MCP transport
- STDIO only (required)
- Server must run as CLI process (no HTTP server needed)

### NPX usage model
- Package should expose a `bin` entry, e.g. `przedszkole-mcp`
- Local run during development:
  - `npx tsx src/index.ts` (dev)
  - or `npm run build && node dist/index.js` (prod-like)
- Published run:
  - `npx <package-name>`

---

## 4. Recommended Technology Stack

- `@modelcontextprotocol/sdk` - MCP server SDK
- `axios` - HTTP client
- `tough-cookie` + `axios-cookiejar-support` - cookie/session persistence
- `cheerio` - parse hidden WebForms fields from login HTML
- `zod` - validate tool input/output contracts
- `pino` (or simple structured logger) - diagnostics

---

## 5. Project Architecture and Folder Structure

```text
przedszkole-mcp/
  hars/
    *.har
  src/
    index.ts                        # MCP server bootstrap (STDIO)
    config/
      env.ts                        # env parsing (credentials, timeouts, base URL)
    mcp/
      server.ts                     # tool registration
      tools/
        get-announcements.ts
        get-meal-plan.ts
        get-messages.ts
        get-message-detail.ts
    domain/
      models.ts                     # normalized domain DTOs
      mappers.ts                    # HAR-API response -> normalized DTO
    infra/
      http/
        client.ts                   # axios + cookie jar + defaults
        retries.ts                  # retry rules for auth/session expiry
      auth/
        webforms-auth.ts            # login flow implementation
        session-manager.ts          # session state + relogin lock
      api/
        panel.api.ts                # GetPanelRodzica + child context
        ogloszenia.api.ts           # announcements endpoint wrapper
        jadlospis.api.ts            # meal plan endpoint wrapper
        komunikator.api.ts          # messages endpoints wrappers
    shared/
      errors.ts
      types.ts
      constants.ts
  test/
    unit/
      mappers.test.ts
      auth.test.ts
    fixtures/
      har-derived/                  # sanitized payload samples
  IMPLEMENTATION_PLAN.md
  package.json
  tsconfig.json
  README.md
```

Design principles:
- `infra` contains protocol/session details.
- `domain` contains stable app-level models exposed to MCP tools.
- `mcp/tools` should only orchestrate input validation + service calls + formatted output.

---

## 6. Authentication Design (WebForms Session)

## 6.1 Why this design
HAR proves login is ASP.NET WebForms with hidden anti-forgery/state fields and then authenticated XHR calls. Therefore the client must replicate browser form submit + cookie session.

## 6.2 Credentials input
Read from env variables:
- `PRZEDSZKOLE_BASE_URL` default: `https://iprzedszkole.progman.pl`
- `PRZEDSZKOLE_DATABASE`
- `PRZEDSZKOLE_LOGIN`
- `PRZEDSZKOLE_PASSWORD`

Never expose these through MCP tool arguments.

## 6.3 Login algorithm
1. `GET /iprzedszkole/Authentication/Login.aspx`
2. Parse hidden inputs from HTML:
   - `__VIEWSTATE`
   - `__VIEWSTATEGENERATOR`
   - `__EVENTVALIDATION`
   - `__EVENTTARGET` (empty)
   - `__EVENTARGUMENT` (empty)
3. Build `application/x-www-form-urlencoded` body with hidden fields + known credential fields from HAR:
   - `ctl00%24cphContent%24txtDatabase`
   - `ctl00%24cphContent%24txtLogin`
   - `ctl00%24cphContent%24txtPassword`
   - `ctl00%24cphContent%24ButtonLogin`
4. `POST /iprzedszkole/Authentication/Login.aspx`
5. Expect redirect (`302`) and persisted cookies in jar.
6. Validate session by calling one lightweight authenticated endpoint proven in HAR:
   - `POST /iprzedszkole/Pages/PanelRodzica/ws_PanelRodzica.asmx/GetPanelRodzica`

## 6.4 Session lifecycle
- Keep one shared cookie jar per MCP server process.
- Before first business request, ensure authenticated session exists.
- On auth failure symptoms (302 to login, HTML login page, 401/403):
  - acquire relogin mutex
  - refresh session once
  - replay original request once
- If still failing: return typed MCP error (`AUTH_FAILED`).

## 6.5 Required request headers (based on HAR)
For JSON endpoints:
- `Content-Type: application/json; charset=UTF-8` (or `utf-8`)
- `X-Requested-With: XMLHttpRequest`
- `Origin: https://iprzedszkole.progman.pl`
- `Referer: matching panel page` (recommended to mirror browser behavior)

---

## 7. Child Context and IDs

HAR payloads include `idDziecko` (example: `"235"`).

Implementation requirement:
- `idDziecko` must be configurable and not hardcoded.
- Source priority:
  1. Tool argument (`childId`) if provided
  2. `PRZEDSZKOLE_CHILD_ID` env default

`GetPanelRodzica` response should be parsed for available child metadata if present and used for validation/UI hints.

---

## 8. MCP Tools - Feature Implementation Details

All tools must:
- Validate inputs with `zod`
- Ensure session
- Call endpoint wrappers
- Map raw API response (`d`, `ListK`, etc.) to normalized JSON
- Return stable schema to MCP client

## 8.1 Reading: Tablica ogloszen

### Endpoint (HAR-proven)
- `POST /iprzedszkole/Pages/PanelRodzica/Ogloszenia/ws_Ogloszenia.asmx/pobierzListeDziecka`

### Request body pattern (from HAR)
```json
{
  "param": {
    "strona": 1,
    "iloscNaStrone": 4,
    "iloscRekordow": -1,
    "kolumnaSort": null,
    "kierunekSort": 0,
    "maxIloscZaznaczonych": 0
  },
  "idDziecko": "235",
  "czyWszystkie": true,
  "dzien": null
}
```

### MCP tool
- Name: `get_announcements`
- Input:
  - `childId?: string`
  - `page?: number` (default 1)
  - `pageSize?: number` (default 10)
  - `all?: boolean` (default true)
- Output fields:
  - `id`
  - `author`
  - `title`
  - `content`
  - `eventDate`
  - `addedAt`

## 8.2 Reading: Jadlospis

### Endpoint (HAR-proven)
- `POST /iprzedszkole/Pages/PanelRodzica/Jadlospis/ws_JadlospisPr.asmx/pobierzListe`

### Request body pattern (from HAR)
```json
{ "idDziecko": "235", "tydzien": 0 }
```

### MCP tool
- Name: `get_meal_plan`
- Input:
  - `childId?: string`
  - `weekOffset?: number` (default 0)
- Output fields:
  - `date`
  - `weekday`
  - `isToday`
  - `isFreeDay`
  - `meals[]`:
    - `name`
    - `description`

## 8.3 Reading: Wiadomosci (inbox/outbox)

### Endpoints (HAR-proven)
- `POST /iprzedszkole/Pages/Komunikator/ws_Komunikator.asmx/GetListDataOdebrane`
- `POST /iprzedszkole/Pages/Komunikator/ws_Komunikator.asmx/GetListDataWyslane`
- `POST /iprzedszkole/Pages/Komunikator/ws_Komunikator.asmx/pobierzRekord`

### Request body patterns (from HAR)
Inbox/outbox list:
```json
{
  "args": {
    "ListDataStrInfo": {
      "strona": 0,
      "iloscNaStrone": 20,
      "kolumnaSort": null,
      "kierunekSort": null,
      "rowCount": -1,
      "filtr": []
    },
    "listViewName": "Odebrane"
  }
}
```
(`listViewName: "Wyslane"` for outbox)

Message detail:
```json
{ "id": 93030, "replyId": "", "forwardId": "" }
```

### MCP tools
1. `get_messages`
- Input:
  - `box: "inbox" | "outbox"` (default `inbox`)
  - `page?: number` (default 0)
  - `pageSize?: number` (default 20)
- Output fields:
  - `id`
  - `subject`
  - `sender`
  - `sentAt`
  - `isNew`
  - `hasAttachment`
  - `preview`

2. `get_message_detail`
- Input:
  - `messageId: number`
- Output fields:
  - `id`
  - `subject`
  - `sender`
  - `recipients`
  - `sentAt`
  - `body`
  - `attachments[]`

---

## 9. Normalization and Encoding

Observed payload text in HAR includes mojibake artifacts (likely HAR encoding/display issue). The runtime client should:
- Trust HTTP charset from server (`utf-8`) and decode normally.
- Implement optional repair utility only if real runtime responses reproduce mojibake.
- Keep raw source fields available for debugging in logs, but return normalized Polish text in tool output when possible.

---

## 10. Error Handling Contract

Map low-level failures to stable MCP error codes:
- `AUTH_FAILED` - login failed or session refresh failed
- `UPSTREAM_UNAVAILABLE` - timeout/network/5xx
- `BAD_INPUT` - invalid tool arguments
- `PARSE_ERROR` - unexpected upstream payload structure

Each tool response should include:
- human-readable message
- retriable flag (`true/false`)
- optional upstream status code/path for diagnostics

---

## 11. Logging and Observability

Log structured events (without credentials/cookies):
- `auth.login.start|success|failure`
- `api.call` with endpoint, status, latency
- `auth.session.refresh`
- `tool.invocation` with tool name + sanitized args

Add debug mode via env:
- `LOG_LEVEL=debug|info|warn|error`

---

## 12. Security Requirements

- Never log `PRZEDSZKOLE_PASSWORD` or raw login form payload.
- Keep credentials only in process memory.
- Do not persist cookie jar to disk in phase 1.
- Return minimal PII in logs.

---

## 13. Delivery Plan (Milestones)

1. Foundation
- Create project skeleton, MCP STDIO bootstrap, env config, logger.

2. Auth + Session
- Implement WebForms login flow and session manager with retry/relogin.

3. Feature: Jadlospis
- Implement API wrapper + mapper + `get_meal_plan` tool.

4. Feature: Tablica ogloszen
- Implement API wrapper + mapper + `get_announcements` tool.

5. Feature: Wiadomosci
- Implement list/detail wrappers + mappers + `get_messages` and `get_message_detail` tools.

6. Hardening
- Error mapping, timeouts, retries, unit tests for mappers and auth HTML parsing.

7. Docs
- README with env setup, local run, and MCP client integration examples.

---

## 14. Acceptance Criteria

- Server starts via STDIO and can be launched through `npx`.
- Successful authenticated flow against production endpoint using provided credentials.
- Tools return data for:
  - announcements
  - meal plan
  - inbox/outbox messages + message detail
- Session expiry handled transparently with relogin + retry once.
- No write operations invoked.
- Only HAR-proven endpoints used.

---

## 15. Open Items for Next HAR Capture (Phase 2)

To expand safely beyond read-only, capture HAR for:
- Sending new message
- Reply/forward flows
- Attachment download
- Any child-switch flow (if multiple children)

This will allow adding mutation tools with endpoint-level proof.
