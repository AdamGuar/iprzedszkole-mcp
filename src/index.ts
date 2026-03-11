import type { Logger } from "pino";
import { loadConfig } from "./config/env.js";
import { createHttpClient } from "./infra/http/client.js";
import { SessionManager } from "./infra/auth/session-manager.js";
import { createLogger } from "./shared/logger.js";
import { createMcpServer } from "./mcp/server.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { AuthError } from "./shared/errors.js";

async function callWithAuthRetry<T>(
  fn: () => Promise<T>,
  session: SessionManager,
  logger: Logger,
): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    if (!(error instanceof AuthError)) {
      throw error;
    }

    logger.warn({ event: "auth.session.refresh" }, "Retrying after auth error");
    session.markUnauthenticated();
    await session.refreshSession();
    return fn();
  }
}

async function main(): Promise<void> {
  const config = loadConfig();
  const logger = createLogger(config.LOG_LEVEL);

  const http = createHttpClient(config.PRZEDSZKOLE_BASE_URL, config.PRZEDSZKOLE_TIMEOUT_MS);
  const session = new SessionManager(
    http,
    {
      database: config.PRZEDSZKOLE_DATABASE,
      login: config.PRZEDSZKOLE_LOGIN,
      password: config.PRZEDSZKOLE_PASSWORD,
    },
    logger,
  );

  const ctx = {
    http,
    session,
    defaultChildId: config.PRZEDSZKOLE_CHILD_ID,
    callWithAuthRetry: <T>(fn: () => Promise<T>) => callWithAuthRetry(fn, session, logger),
  };

  const server = createMcpServer(ctx, logger);
  const transport = new StdioServerTransport();

  await server.connect(transport);
  logger.info({ event: "mcp.started" }, "przedszkole-mcp started");
}

main().catch((error) => {
  // eslint-disable-next-line no-console
  console.error(error);
  process.exit(1);
});
