import { NextRequest, NextResponse } from "next/server";
import { isValidAdminPasscode, readDb, writeDb } from "@/lib/db";

export async function GET() {
  const db = readDb();
  const { adminPasscode: _, ...publicSettings } = db.settings;
  return NextResponse.json({
    settings: publicSettings,
    passcodeManagedByEnv: Boolean(process.env.ADMIN_PASSCODE),
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const passcode = String(body.passcode ?? "");
  const db = readDb();
  if (isValidAdminPasscode(passcode, db)) {
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ ok: false, error: "비밀번호가 올바르지 않습니다." }, { status: 401 });
}

export async function PUT(req: NextRequest) {
  const db = readDb();
  const passcode = req.headers.get("x-admin-passcode") ?? "";
  if (!isValidAdminPasscode(passcode, db)) {
    return NextResponse.json({ error: "관리자 인증이 필요합니다." }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const updated = {
    ...db.settings,
    ...(body.groomName !== undefined && { groomName: String(body.groomName).trim() }),
    ...(body.brideName !== undefined && { brideName: String(body.brideName).trim() }),
    ...(body.groomFather !== undefined && { groomFather: String(body.groomFather).trim() }),
    ...(body.groomMother !== undefined && { groomMother: String(body.groomMother).trim() }),
    ...(body.brideFather !== undefined && { brideFather: String(body.brideFather).trim() }),
    ...(body.brideMother !== undefined && { brideMother: String(body.brideMother).trim() }),
    ...(body.weddingDate !== undefined && { weddingDate: String(body.weddingDate).trim() }),
    ...(body.weddingTime !== undefined && { weddingTime: String(body.weddingTime).trim() }),
    ...(body.venueName !== undefined && { venueName: String(body.venueName).trim() }),
    ...(body.venueHall !== undefined && { venueHall: String(body.venueHall).trim() }),
    ...(body.venueAddress !== undefined && { venueAddress: String(body.venueAddress).trim() }),
    ...(body.greetingTitle !== undefined && { greetingTitle: String(body.greetingTitle).trim() }),
    ...(body.greetingMessage !== undefined && { greetingMessage: String(body.greetingMessage) }),
    ...(!process.env.ADMIN_PASSCODE && body.newPasscode && String(body.newPasscode).trim().length >= 4
      ? { adminPasscode: String(body.newPasscode).trim() }
      : {}),
  };

  db.settings = updated;
  writeDb(db);

  const { adminPasscode: _, ...publicSettings } = updated;
  return NextResponse.json({
    settings: publicSettings,
    passcodeManagedByEnv: Boolean(process.env.ADMIN_PASSCODE),
  });
}
