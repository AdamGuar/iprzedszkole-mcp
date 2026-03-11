import pino from "pino";

export function createLogger(level: "debug" | "info" | "warn" | "error") {
  return pino({
    level,
    redact: {
      paths: [
        "password",
        "headers.authorization",
        "headers.cookie",
        "request.password",
        "request.body.ctl00$cphContent$txtPassword",
      ],
      censor: "[redacted]",
    },
  });
}
