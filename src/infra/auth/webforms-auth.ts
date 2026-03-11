import * as cheerio from "cheerio";
import type { Logger } from "pino";
import { ENDPOINTS, REFERERS } from "../../shared/constants.js";
import { AuthError, ParseError } from "../../shared/errors.js";
import type { HttpClient } from "../http/client.js";

export type LoginInput = {
  database: string;
  login: string;
  password: string;
};

function extractHiddenFields(html: string): Record<string, string> {
  const $ = cheerio.load(html);
  const fields: Record<string, string> = {};

  $("input[type='hidden']").each((_, el) => {
    const name = $(el).attr("name");
    const value = $(el).attr("value") ?? "";
    if (name) {
      fields[name] = value;
    }
  });

  const required = ["__VIEWSTATE", "__VIEWSTATEGENERATOR", "__EVENTVALIDATION"];
  const missing = required.filter((key) => !fields[key]);
  if (missing.length > 0) {
    throw new ParseError("Missing required hidden WebForms fields", { missing });
  }

  return fields;
}

function ensureLooksAuthenticated(payload: unknown): boolean {
  if (!payload || typeof payload !== "object") {
    return false;
  }
  const root = payload as Record<string, unknown>;
  return root.d !== undefined;
}

export async function loginWebForms(http: HttpClient, input: LoginInput, logger: Logger): Promise<void> {
  logger.info({ event: "auth.login.start" }, "Starting login");

  const loginPageResponse = await http.axios.get<string>(ENDPOINTS.loginPage, {
    headers: { Referer: new URL(REFERERS.start, http.axios.defaults.baseURL).toString() },
    responseType: "text",
  });

  if (loginPageResponse.status >= 400) {
    throw new AuthError("Failed to load login page", { status: loginPageResponse.status });
  }

  const html = typeof loginPageResponse.data === "string" ? loginPageResponse.data : "";
  if (!html) {
    throw new AuthError("Login page HTML is empty");
  }

  const hidden = extractHiddenFields(html);
  const form = new URLSearchParams();

  for (const [key, value] of Object.entries(hidden)) {
    form.set(key, value);
  }

  if (!form.has("__EVENTTARGET")) form.set("__EVENTTARGET", "");
  if (!form.has("__EVENTARGUMENT")) form.set("__EVENTARGUMENT", "");

  form.set("ctl00$cphContent$txtDatabase", input.database);
  form.set("ctl00$cphContent$txtLogin", input.login);
  form.set("ctl00$cphContent$txtPassword", input.password);
  form.set("ctl00$cphContent$ButtonLogin", "Zaloguj");

  const loginResponse = await http.axios.post(ENDPOINTS.loginPage, form.toString(), {
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    maxRedirects: 5,
    validateStatus: () => true,
  });

  if (loginResponse.status >= 400) {
    throw new AuthError("Login submit failed", { status: loginResponse.status });
  }

  const panelProbe = await http.axios.post(ENDPOINTS.panel, "{}", {
    headers: {
      "Content-Type": "application/json; charset=UTF-8",
      "X-Requested-With": "XMLHttpRequest",
      Referer: new URL(REFERERS.start, http.axios.defaults.baseURL).toString(),
      Origin: http.axios.defaults.baseURL,
    },
    validateStatus: () => true,
  });

  if (panelProbe.status >= 400 || !ensureLooksAuthenticated(panelProbe.data)) {
    throw new AuthError("Login validation failed", { status: panelProbe.status });
  }

  logger.info({ event: "auth.login.success" }, "Login successful");
}
