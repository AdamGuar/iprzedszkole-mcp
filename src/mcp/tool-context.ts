import type { HttpClient } from "../infra/http/client.js";
import type { SessionManager } from "../infra/auth/session-manager.js";

export type ToolContext = {
  http: HttpClient;
  session: SessionManager;
  defaultChildId?: string;
  callWithAuthRetry: <T>(fn: () => Promise<T>) => Promise<T>;
};
