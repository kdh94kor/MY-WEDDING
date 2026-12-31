import { NextRequest, NextResponse } from "next/server";
import { isValidAdminPasscode, readDb, writeDb } from "@/lib/db";

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const db = readDb();
  const passcode = req.headers.get("x-admin-passcode") ?? "";
  if (!isValidAdminPasscode(passcode, db)) {
    return NextResponse.json({ error: "관리자 인증이 필요합니다." }, { status: 401 });
  }

  const idx = db.locations.findIndex((l) => l.id === id);
  if (idx === -1) {
    return NextResponse.json({ error: "탑승장소를 찾을 수 없습니다." }, { status: 404 });
  }

  const body = await req.json().catch(() => ({}));
  const current = db.locations[idx];

  db.locations[idx] = {
    ...current,
    ...(body.name !== undefined && { name: String(body.name).trim() }),
    ...(body.region !== undefined && { region: String(body.region).trim() }),
    ...(body.boardingPoint !== undefined && { boardingPoint: String(body.boardingPoint).trim() }),
    ...(body.departureTimeToVenue !== undefined && {
      departureTimeToVenue: String(body.departureTimeToVenue).trim(),
    }),
    ...(body.departureTimeFromVenue !== undefined && {
      departureTimeFromVenue: String(body.departureTimeFromVenue).trim(),
    }),
    ...(body.capacity !== undefined && {
      capacity: Math.max(1, Number(body.capacity) || current.capacity),
    }),
    ...(body.isActive !== undefined && { isActive: Boolean(body.isActive) }),
    ...(body.notes !== undefined && { notes: String(body.notes).trim() || undefined }),
  };

  writeDb(db);
  return NextResponse.json({ location: db.locations[idx] });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const db = readDb();
  const passcode = req.headers.get("x-admin-passcode") ?? "";
  if (!isValidAdminPasscode(passcode, db)) {
    return NextResponse.json({ error: "관리자 인증이 필요합니다." }, { status: 401 });
  }

  const exists = db.locations.some((l) => l.id === id);
  if (!exists) {
    return NextResponse.json({ error: "탑승장소를 찾을 수 없습니다." }, { status: 404 });
  }

  db.locations = db.locations.filter((l) => l.id !== id);
  writeDb(db);
  return NextResponse.json({ ok: true });
}
