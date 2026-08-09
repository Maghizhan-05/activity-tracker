import { NextResponse, type NextRequest } from "next/server";
import { runReminders } from "@/services/reminder-service";

// Nodemailer requires the Node.js runtime (not Edge).
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isAuthorized(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;

  const auth = request.headers.get("authorization");
  if (auth === `Bearer ${secret}`) return true;

  // Convenience header for manual/local testing.
  const headerSecret = request.headers.get("x-cron-secret");
  if (headerSecret === secret) return true;

  return false;
}

async function handle(request: NextRequest) {
  if (!process.env.CRON_SECRET) {
    // Never run without a configured secret.
    return NextResponse.json(
      { ok: false, error: "Reminder endpoint is not configured." },
      { status: 500 },
    );
  }

  if (!isAuthorized(request)) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const dryRun = searchParams.get("dryRun") === "1";
  const force = searchParams.get("force") === "1";

  try {
    const result = await runReminders({ dryRun, force });
    return NextResponse.json({ ok: true, result });
  } catch (err) {
    // Log the real error server-side; return a generic message.
    console.error("[reminders] run failed:", err);
    return NextResponse.json(
      { ok: false, error: "Reminder run failed." },
      { status: 500 },
    );
  }
}

// Vercel Cron issues a GET; manual testing can use POST.
export async function GET(request: NextRequest) {
  return handle(request);
}

export async function POST(request: NextRequest) {
  return handle(request);
}
