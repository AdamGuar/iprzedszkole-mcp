# przedszkole-mcp

Node.js MCP server (STDIO) for selected read-only features from `iprzedszkole.progman.pl`, based on HAR-confirmed endpoints.

## Documentation

- [SPEC.md](./SPEC.md) - business logic and tool contracts
- [TECHNICAL_DESIGN.md](./TECHNICAL_DESIGN.md) - technical architecture and implementation details
- [IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md) - phased delivery plan

## Implemented tools

- `get_announcements`
- `get_meal_plan`
- `get_messages`
- `get_message_detail`

## Required environment variables

- `PRZEDSZKOLE_DATABASE`
- `PRZEDSZKOLE_LOGIN`
- `PRZEDSZKOLE_PASSWORD`

Optional:

- `PRZEDSZKOLE_BASE_URL` (default `https://iprzedszkole.progman.pl`)
- `PRZEDSZKOLE_CHILD_ID`
- `PRZEDSZKOLE_TIMEOUT_MS` (default `15000`)
- `LOG_LEVEL` (`debug|info|warn|error`, default `info`)

## Local development

```bash
npm install
cp .env.example .env
# fill credentials in .env
npm run dev
```

## Build

```bash
npm run build
npm start
```

## NPX usage

After publishing package:

```bash
npx przedszkole-mcp
```
