export class AppError extends Error {
  public readonly code: string;
  public readonly retriable: boolean;
  public readonly details?: Record<string, unknown>;

  constructor(code: string, message: string, retriable = false, details?: Record<string, unknown>) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.retriable = retriable;
    this.details = details;
  }
}

export class AuthError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super("AUTH_FAILED", message, true, details);
    this.name = "AuthError";
  }
}

export class UpstreamError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super("UPSTREAM_UNAVAILABLE", message, true, details);
    this.name = "UpstreamError";
  }
}

export class ParseError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super("PARSE_ERROR", message, false, details);
    this.name = "ParseError";
  }
}

export class BadInputError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super("BAD_INPUT", message, false, details);
    this.name = "BadInputError";
  }
}
