import "server-only";
import nodemailer, { type Transporter } from "nodemailer";

export interface EmailResult {
  ok: boolean;
  error?: string;
}

interface SmtpConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  from: string;
}

function readSmtpConfig(): SmtpConfig {
  const host = process.env.GMAIL_SMTP_HOST || "smtp.gmail.com";
  const port = Number(process.env.GMAIL_SMTP_PORT || "465");
  const user = process.env.GMAIL_SMTP_USER || "";
  const password = process.env.GMAIL_SMTP_PASSWORD || "";
  const from = process.env.GMAIL_FROM || user;

  if (!user || !password) {
    throw new Error(
      "Missing Gmail SMTP configuration (GMAIL_SMTP_USER / GMAIL_SMTP_PASSWORD).",
    );
  }
  return { host, port, user, password, from };
}

let cachedTransporter: Transporter | null = null;

function getTransporter(config: SmtpConfig): Transporter {
  if (cachedTransporter) return cachedTransporter;
  cachedTransporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.port === 465, // implicit TLS on 465, STARTTLS otherwise
    auth: { user: config.user, pass: config.password },
  });
  return cachedTransporter;
}

interface ReminderEmailInput {
  to: string;
  fullName: string;
  /** Absolute URL to the activity tracker (dashboard). */
  appUrl: string;
}

function buildReminderEmail(input: ReminderEmailInput): {
  subject: string;
  text: string;
  html: string;
} {
  const firstName = input.fullName.split(" ")[0] || "there";
  const subject = "Daily Activity Tracker Reminder";

  const text = [
    `Hi ${firstName},`,
    "",
    "This is your daily reminder to update your activity tracker.",
    "Please make sure today's work has been recorded.",
    "",
    `Open your activity tracker: ${input.appUrl}`,
    "",
    "Thanks,",
    "Activity Tracker",
  ].join("\n");

  const html = `<!doctype html>
<html>
  <body style="margin:0;background:#f4f5f7;padding:24px;font-family:Arial,Helvetica,sans-serif;color:#1f2430;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr><td align="center">
        <table role="presentation" width="480" cellpadding="0" cellspacing="0"
          style="background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e6e8ec;">
          <tr><td style="background:#4f46e5;padding:20px 28px;color:#ffffff;font-size:16px;font-weight:bold;">
            Activity Tracker
          </td></tr>
          <tr><td style="padding:28px;">
            <p style="margin:0 0 16px;font-size:15px;">Hi ${firstName},</p>
            <p style="margin:0 0 16px;font-size:15px;line-height:1.5;">
              This is your daily reminder to update your activity tracker.
              Please make sure today's work has been recorded.
            </p>
            <p style="margin:24px 0;">
              <a href="${input.appUrl}"
                style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;
                padding:12px 22px;border-radius:8px;font-size:14px;font-weight:bold;">
                Open Activity Tracker
              </a>
            </p>
            <p style="margin:0;font-size:13px;color:#6b7280;">Thanks,<br/>Activity Tracker</p>
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`;

  return { subject, text, html };
}

/**
 * Send a single activity-reminder email. Never throws — returns a result so the
 * reminder job can continue processing other users if one send fails.
 */
export async function sendActivityReminderEmail(
  input: ReminderEmailInput,
): Promise<EmailResult> {
  try {
    const config = readSmtpConfig();
    const transporter = getTransporter(config);
    const { subject, text, html } = buildReminderEmail(input);

    await transporter.sendMail({
      from: config.from,
      to: input.to,
      subject,
      text,
      html,
    });
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Unknown email error",
    };
  }
}

/** Verify SMTP connectivity/credentials (used by the reminder dry-run). */
export async function verifySmtp(): Promise<EmailResult> {
  try {
    const config = readSmtpConfig();
    await getTransporter(config).verify();
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "SMTP verification failed",
    };
  }
}
