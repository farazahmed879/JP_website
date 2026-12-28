import { createTransport, type Transporter } from "nodemailer";
import { env, siteOrigin } from "../env";
import { logger } from "../logger";

/**
 * Emails the team about a new enquiry or job application. The entry is always saved first (admin >
 * Inbox); the email is a notification on top, so a mail problem never loses one. Without SMTP
 * settings nothing is sent.
 */

const from = env.MAIL_FROM ?? env.SMTP_USER;

/** The settings still needed before email can be sent. */
export function missingMailSettings(): string[] {
  return [
    !env.SMTP_HOST && "SMTP_HOST",
    !from && "SMTP_USER (or MAIL_FROM)",
    env.SMTP_USER && !env.SMTP_PASS && "SMTP_PASS",
    !env.MAIL_TO && "MAIL_TO",
  ].filter((name): name is string => Boolean(name));
}

let transport: Transporter | undefined;
function getTransport() {
  const secure = env.SMTP_PORT === 465;
  transport ??= createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure,
    // Other ports start unencrypted: never send the password before switching to TLS.
    requireTLS: !secure && Boolean(env.SMTP_USER),
    auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
    connectionTimeout: 15_000,
    greetingTimeout: 15_000,
    socketTimeout: 30_000,
  });
  return transport;
}

type Mail = { to: string | string[]; subject: string; text: string; replyTo?: string };

/** Sends now and throws on failure. */
export async function sendMail({ to, subject, text, replyTo }: Mail) {
  return getTransport().sendMail({
    from: { name: "Jami Partners Website", address: from! },
    to,
    replyTo,
    subject: subject.replace(/\s+/g, " ").slice(0, 200),
    text, // plain text only: what visitors typed is never treated as HTML
  });
}

type Notice = {
  subject: string;
  /** Label and answer; empty answers are left out. */
  fields: [label: string, value: string | undefined][];
  /** The visitor: replying to the email answers them. */
  replyTo: string;
  /** Where the entry is in the admin, e.g. "/admin/leads". */
  adminPath: string;
  to?: string[];
};

/** Tell the team, without making the visitor wait. Failures are logged, never thrown. */
export function notifyTeam({ subject, fields, replyTo, adminPath, to = env.MAIL_TO }: Notice) {
  const missing = missingMailSettings();
  if (missing.length > 0 || !to) {
    logger.warn({ missing }, "email is not set up: the entry is only in the admin");
    return;
  }
  const lines = fields.filter(([, value]) => value).map(([label, value]) => `${label}: ${value}`);
  const text = [...lines, "", `Open it in the admin: ${siteOrigin}${adminPath}`].join("\n");
  sendMail({ to, subject, text, replyTo }).then(
    () => logger.info({ subject: adminPath }, "notification email sent"),
    (err: unknown) => logger.error({ err }, "notification email failed (the entry is saved)"),
  );
}
