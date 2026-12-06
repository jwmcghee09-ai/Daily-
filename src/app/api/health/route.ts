import fs from "node:fs";
import { NextResponse } from "next/server";
import { getDatabaseFilePath } from "@/lib/db";
import { isEmailDeliveryConfigured } from "@/lib/mailer";
export const runtime = "nodejs";

export async function GET() {
  const dbPath = getDatabaseFilePath();
  const dbExists = fs.existsSync(dbPath);

  return NextResponse.json({
    ok: true,
    service: "spectre-web",
    build: "myrmidon-v1",
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    checks: {
      databaseFileExists: dbExists,
      // True only when an outbound email provider (Postmark or SMTP) is set up,
      // i.e. account-verification / password-reset emails can actually send.
      // No secrets are exposed — just whether it's configured.
      emailDeliveryConfigured: isEmailDeliveryConfigured(),
    },
  });
}
