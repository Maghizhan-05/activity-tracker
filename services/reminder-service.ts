import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendActivityReminderEmail } from "@/lib/email/gmail";
import {
  DEFAULT_TIMEZONE,
  isWeekdayInTimezone,
  todayInTimezone,
} from "@/lib/utils/date";

export interface ReminderRunResult {
  date: string;
  timezone: string;
  isWeekday: boolean;
  ran: boolean;
  reason?: string;
  totalResources: number;
  sent: number;
  failed: number;
  skippedHasActivity: number;
  alreadyReminded: number;
  wouldSend?: number; // dry-run only
  failures: { email: string; error: string }[];
}

interface RunOptions {
  /** Ignore the weekday guard (Mon–Fri) — for manual testing only. */
  force?: boolean;
  /** Compute who would be emailed without sending or logging anything. */
  dryRun?: boolean;
}

function appDashboardUrl(): string {
  const base =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
    "http://localhost:3000";
  return `${base}/dashboard`;
}

/**
 * Core reminder job. Emails active resources who have NOT logged activity for
 * "today" (in the configured timezone), exactly once per day.
 *
 * Runs with the service-role client because there is no user session and it
 * must read every resource's activity. One user's failure never stops others.
 */
export async function runReminders(
  options: RunOptions = {},
): Promise<ReminderRunResult> {
  const tz = process.env.REMINDER_TIMEZONE || DEFAULT_TIMEZONE;
  const date = todayInTimezone(tz);
  const isWeekday = isWeekdayInTimezone(tz);

  const base: ReminderRunResult = {
    date,
    timezone: tz,
    isWeekday,
    ran: false,
    totalResources: 0,
    sent: 0,
    failed: 0,
    skippedHasActivity: 0,
    alreadyReminded: 0,
    failures: [],
  };

  // Weekend guard — do not send Sat/Sun unless explicitly forced.
  if (!isWeekday && !options.force) {
    return { ...base, ran: false, reason: "weekend" };
  }

  const supabase = createAdminClient();

  // Active resources.
  const { data: resources, error: resErr } = await supabase
    .from("profiles")
    .select("id, email, full_name")
    .eq("role", "resource")
    .eq("is_active", true);
  if (resErr) throw new Error(`Failed to load resources: ${resErr.message}`);

  // Who already logged activity today?
  const { data: todaysActivity, error: actErr } = await supabase
    .from("activities")
    .select("user_id")
    .eq("activity_date", date);
  if (actErr) throw new Error(`Failed to load activity: ${actErr.message}`);
  const loggedToday = new Set((todaysActivity ?? []).map((a) => a.user_id));

  // Who already has a reminder log for today (dedupe)?
  const { data: existingLogs, error: logErr } = await supabase
    .from("reminder_logs")
    .select("user_id")
    .eq("reminder_date", date);
  if (logErr) throw new Error(`Failed to load reminder logs: ${logErr.message}`);
  const alreadyLogged = new Set((existingLogs ?? []).map((l) => l.user_id));

  const result: ReminderRunResult = {
    ...base,
    ran: true,
    totalResources: resources?.length ?? 0,
    wouldSend: options.dryRun ? 0 : undefined,
  };

  const dashboardUrl = appDashboardUrl();

  for (const resource of resources ?? []) {
    if (alreadyLogged.has(resource.id)) {
      result.alreadyReminded += 1;
      continue;
    }

    if (loggedToday.has(resource.id)) {
      result.skippedHasActivity += 1;
      if (!options.dryRun) {
        await supabase.from("reminder_logs").insert({
          user_id: resource.id,
          reminder_date: date,
          email: resource.email,
          status: "skipped",
        });
      }
      continue;
    }

    // This resource should be reminded.
    if (options.dryRun) {
      result.wouldSend = (result.wouldSend ?? 0) + 1;
      continue;
    }

    // Claim the slot first — the unique (user_id, reminder_date) constraint
    // makes a concurrent second cron run conflict here instead of double-sending.
    const { error: claimErr } = await supabase.from("reminder_logs").insert({
      user_id: resource.id,
      reminder_date: date,
      email: resource.email,
      status: "sent",
    });
    if (claimErr) {
      // 23505 = unique violation → another run already handled this user.
      if ((claimErr as { code?: string }).code === "23505") {
        result.alreadyReminded += 1;
        continue;
      }
      result.failed += 1;
      result.failures.push({ email: resource.email, error: claimErr.message });
      continue;
    }

    const emailResult = await sendActivityReminderEmail({
      to: resource.email,
      fullName: resource.full_name,
      appUrl: dashboardUrl,
    });

    if (emailResult.ok) {
      result.sent += 1;
    } else {
      result.failed += 1;
      result.failures.push({
        email: resource.email,
        error: emailResult.error ?? "send failed",
      });
      // Correct the claimed row to reflect the failure.
      await supabase
        .from("reminder_logs")
        .update({
          status: "failed",
          error_message: emailResult.error ?? "send failed",
        })
        .eq("user_id", resource.id)
        .eq("reminder_date", date);
    }
  }

  return result;
}
