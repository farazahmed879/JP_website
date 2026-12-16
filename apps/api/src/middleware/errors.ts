import type { ErrorRequestHandler, RequestHandler } from "express";
import multer from "multer";
import mongoose from "mongoose";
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

/** Turns library errors into the same JSON shape as HttpError. */
function normalise(err: unknown): HttpError | null {
  if (err instanceof HttpError) return err;
  if (err instanceof multer.MulterError) {
    const field = err.field ?? "file";
    const message =
      err.code === "LIMIT_FILE_SIZE"
        ? "The uploaded file is too large."
        : "The upload was not accepted.";
    return new HttpError(400, message, { [field]: message });
  }
  if (err instanceof mongoose.Error.CastError) return new HttpError(404, "Not found");
  if (err instanceof mongoose.Error.ValidationError) return new HttpError(400, "Invalid data");
  if (typeof err === "object" && err && (err as { code?: number }).code === 11000)
    return new HttpError(409, "Already exists");
  return null;
}

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  const known = normalise(err);
  const status = known?.status ?? (typeof err?.status === "number" ? err.status : 500);
  if (status >= 500) logger.error({ err, url: req.originalUrl }, "request failed");
  res.status(status).json({
    error: {
      message:
        known?.message ??
        (status >= 500 && isProd ? "Internal server error" : (err?.message ?? "Error")),
      ...(known?.details ? { details: known.details } : {}),
    },
  });
};
