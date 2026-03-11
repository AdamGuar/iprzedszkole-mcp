import type { Logger } from "pino";
import { AuthError } from "../../shared/errors.js";
import type { HttpClient } from "../http/client.js";
import { loginWebForms, type LoginInput } from "./webforms-auth.js";

export class SessionManager {
  private loginInFlight: Promise<void> | null = null;
  private authenticated = false;

  constructor(
    private readonly http: HttpClient,
    private readonly creds: LoginInput,
    private readonly logger: Logger,
  ) {}

  async ensureAuthenticated(): Promise<void> {
    if (this.authenticated) {
      return;
    }
    await this.refreshSession();
  }

  async refreshSession(): Promise<void> {
    if (this.loginInFlight) {
      return this.loginInFlight;
    }

    this.loginInFlight = (async () => {
      try {
        await loginWebForms(this.http, this.creds, this.logger);
        this.authenticated = true;
      } catch (error) {
        this.authenticated = false;
        if (error instanceof AuthError) {
          throw error;
        }
        throw new AuthError("Login flow failed", { cause: String(error) });
      } finally {
        this.loginInFlight = null;
      }
    })();

    return this.loginInFlight;
  }

  markUnauthenticated(): void {
    this.authenticated = false;
  }
}
