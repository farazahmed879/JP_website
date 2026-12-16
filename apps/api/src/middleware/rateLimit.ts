import { rateLimit } from "express-rate-limit";

const json = (message: string) => ({ error: { message } });

/** Login: 10 attempts per 15 minutes per IP (accounts also lock after repeated failures). */
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: json("Too many login attempts. Try again in a few minutes."),
});

/** Public forms: 5 submissions per 10 minutes per IP. */
export const formLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: json("Too many submissions. Please try again later."),
});

/** Token refresh: generous, but stops token-guessing loops. */
export const refreshLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: json("Too many requests."),
});

/** Everything under /api/admin: 600 requests per 5 minutes per IP. */
export const adminLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  limit: 600,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: json("Too many requests."),
});
