import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import {
  deleteOtherAsset,
  otherAssetsTotal,
  readOtherAssets,
  readPortfolioState,
  upsertOtherAsset,
} from "@/lib/db";

export const runtime = "nodejs";

// Net worth = tradeable portfolio + manually-valued property / other assets.
// Property lives in its own table and never touches the risk engine.
function payload(userId: string) {
  const assets = readOtherAssets(userId);
  const propertyTotal = otherAssetsTotal(userId);
  let portfolioTotal = 0;
  try {
    const state = readPortfolioState(userId);
    portfolioTotal = state.holdings.reduce((sum, h) => sum + (Number(h.value) || 0), 0);
  } catch {
    portfolioTotal = 0;
  }
  return {
    assets,
    propertyTotal,
    portfolioTotal,
    netWorth: portfolioTotal + propertyTotal,
  };
}

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }
  return NextResponse.json(payload(user.id));
}

interface UpsertBody {
  id?: unknown;
  label?: unknown;
  value?: unknown;
  costBase?: unknown;
  note?: unknown;
  kind?: unknown;
}

export async function POST(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }
  let body: UpsertBody;
  try {
    body = (await request.json()) as UpsertBody;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const label = typeof body.label === "string" ? body.label : "";
  const value = Number(body.value);
  if (!label.trim()) {
    return NextResponse.json({ error: "A name for the property is required." }, { status: 400 });
  }
  if (!Number.isFinite(value) || value < 0) {
    return NextResponse.json({ error: "Enter a valid value." }, { status: 400 });
  }
  try {
    upsertOtherAsset(user.id, {
      id: typeof body.id === "string" ? body.id : undefined,
      kind: typeof body.kind === "string" ? body.kind : "property",
      label,
      value,
      costBase: body.costBase == null ? 0 : Number(body.costBase),
      note: typeof body.note === "string" ? body.note : "",
    });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Could not save." }, { status: 400 });
  }
  return NextResponse.json(payload(user.id));
}

export async function DELETE(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!id) {
    return NextResponse.json({ error: "Missing id." }, { status: 400 });
  }
  deleteOtherAsset(user.id, id);
  return NextResponse.json(payload(user.id));
}
