import type { ErrorRequestHandler, RequestHandler } from "express";
import { isProd } from "../env";
import { logger } from "../logger";

/** Throw this from route handlers for expected errors (validation, auth, not found...). */
export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
  }
}

export const notFound: RequestHandler = (_req, _res, next) => next(new HttpError(404, "Not found"));

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  const status =
    err instanceof HttpError ? err.status : typeof err?.status === "number" ? err.status : 500;
  if (status >= 500) logger.error({ err, url: req.originalUrl }, "request failed");
  res.status(status).json({
    error: {
      message: status >= 500 && isProd ? "Internal server error" : (err.message ?? "Error"),
      ...(err instanceof HttpError && err.details ? { details: err.details } : {}),
    },
  });
};
