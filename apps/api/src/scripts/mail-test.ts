/**
 * Sends one test email with the SMTP settings in .env:
 *
 *   pnpm --filter @jp/api mail:test someone@example.com    # default: MAIL_TO
 */
import { env } from "../env";
import { missingMailSettings, sendMail } from "../lib/mail";

const to = process.argv[2] ?? env.MAIL_TO;
const missing = missingMailSettings().filter((name) => !(name === "MAIL_TO" && to));

if (missing.length > 0 || !to) {
  console.error(`Not sent. Set these in .env first: ${missing.join(", ") || "MAIL_TO"}`);
  process.exitCode = 1;
} else {
  try {
    const info = await sendMail({
      to,
      subject: "Test email from the Jami Partners website",
      text: "Email sending works. New enquiries and job applications will be sent like this.",
    });
    console.log(`Sent to ${String(to)}. Mail server answered: ${info.response}`);
  } catch (err) {
    console.error("Not sent:", err instanceof Error ? err.message : err);
    process.exitCode = 1;
  }
}
