# TECHNICAL_DESIGN

## Purpose

This document describes technical architecture and implementation details for the Node.js STDIO MCP server.

## Runtime

- Node.js 20+
- TypeScript
- MCP transport: STDIO
- Packaging target: run as CLI (`bin`) and publish for `npx`

## Main Dependencies

- `@modelcontextprotocol/sdk` - MCP server and stdio transport
- `axios` - HTTP client
- `tough-cookie` + `axios-cookiejar-support` - session cookies
- `cheerio` - WebForms hidden input parsing
- `zod` - input validation
- `pino` - structured logs

## Source Layout

- `src/index.ts` - process bootstrap and server startup
- `src/mcp/server.ts` - tool registration and response shaping
- `src/mcp/tools/*` - tool handlers
- `src/infra/auth/*` - login flow and session manager
- `src/infra/http/client.ts` - shared HTTP client config
- `src/infra/api/*` - endpoint wrappers
- `src/domain/mappers.ts` - upstream payload -> normalized output
- `src/config/env.ts` - environment config validation
- `src/shared/*` - constants, logger, error classes

## Authentication Flow (WebForms)

1. `GET /iprzedszkole/Authentication/Login.aspx`
2. Parse hidden fields:
   - `__VIEWSTATE`
   - `__VIEWSTATEGENERATOR`
   - `__EVENTVALIDATION`
3. Submit form with hidden fields and credentials:
   - `ctl00$cphContent$txtDatabase`
   - `ctl00$cphContent$txtLogin`
   - `ctl00$cphContent$txtPassword`
   - `ctl00$cphContent$ButtonLogin`
4. Probe authenticated endpoint:
   - `POST /iprzedszkole/Pages/PanelRodzica/ws_PanelRodzica.asmx/GetPanelRodzica`

Session is stored in cookie jar for entire process lifetime.

## Session Strategy

- `SessionManager.ensureAuthenticated()` before business calls
- On `AUTH_FAILED`:
  - mark session invalid
  - relogin once
  - retry request once
- login attempts are mutex-protected (`loginInFlight`) to avoid parallel duplicate logins

## HTTP Behavior

Defaults:
- timeout from env
- `withCredentials: true`
- redirect handling enabled

JSON call headers:
- `Content-Type: application/json; charset=UTF-8`
- `X-Requested-With: XMLHttpRequest`
- `Origin`
- `Referer`

Form call header:
- `Content-Type: application/x-www-form-urlencoded`

## Mapping Strategy

- Upstream responses use root `d` field (`asmx` style)
- Mappers isolate upstream field names from MCP contract
- Contract stability rule: tool output fields should not change when upstream adds extra properties

## Error Model

App-level error classes in `src/shared/errors.ts`:
- `BadInputError` -> `BAD_INPUT`
- `AuthError` -> `AUTH_FAILED`
- `UpstreamError` -> `UPSTREAM_UNAVAILABLE`
- `ParseError` -> `PARSE_ERROR`

Unexpected errors map to `INTERNAL`.

## Configuration

Environment variables are validated at startup:
- `PRZEDSZKOLE_BASE_URL` (default)
- `PRZEDSZKOLE_DATABASE` (required)
- `PRZEDSZKOLE_LOGIN` (required)
- `PRZEDSZKOLE_PASSWORD` (required)
- `PRZEDSZKOLE_CHILD_ID` (optional default child)
- `PRZEDSZKOLE_TIMEOUT_MS` (default `15000`)
- `LOG_LEVEL` (default `info`)

## Security Notes

- No credential logging
- Cookie jar not persisted to disk
- Password only in process memory
- Keep logs sanitized

## Known Technical Risks

1. WebForms login page shape may change (hidden input names).
2. Upstream may add anti-bot checks not visible in HAR.
3. Message/detail field names can vary by tenant version.
4. Node `undici` warning on old Node patch versions; prefer latest Node 20 LTS patch.

## Next Technical Steps

1. Add mapper unit tests with HAR-derived fixtures.
2. Add integration smoke command for auth + one endpoint.
3. Add health/readiness tool for MCP clients.
4. Add optional response encoding repair only if runtime proves mojibake issue.
