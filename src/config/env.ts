import { z } from "zod";
import { DEFAULT_BASE_URL } from "../shared/constants.js";

const envSchema = z.object({
  PRZEDSZKOLE_BASE_URL: z.string().url().default(DEFAULT_BASE_URL),
  PRZEDSZKOLE_DATABASE: z.string().min(1),
  PRZEDSZKOLE_LOGIN: z.string().min(1),
  PRZEDSZKOLE_PASSWORD: z.string().min(1),
  PRZEDSZKOLE_CHILD_ID: z.string().min(1).optional(),
  PRZEDSZKOLE_TIMEOUT_MS: z.coerce.number().int().positive().default(15000),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
});

export type AppConfig = z.infer<typeof envSchema>;

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  return envSchema.parse(env);
}
