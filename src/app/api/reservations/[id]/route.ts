import { NextRequest, NextResponse } from "next/server";
import { isValidAdminPasscode, readDb, writeDb } from "@/lib/db";
import { canCancelReservation, normalizePhone } from "@/lib/date";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const db = readDb();
  const passcode = req.headers.get("x-admin-passcode") ?? "";
  const isAdmin = isValidAdminPasscode(passcode, db);

  const idx = db.reservations.findIndex((r) => r.id === id);
  if (idx === -1) {
    return NextResponse.json({ error: "신청 내역을 찾을 수 없습니다." }, { status: 404 });
  }

  const reservation = db.reservations[idx];
  const body = await req.json().catch(() => ({}));

  if (!isAdmin) {
    const reqName = String(body.name ?? "").trim();
    const reqPhone = normalizePhone(String(body.phone ?? ""));
    if (reservation.name !== reqName || reservation.phone !== reqPhone) {
      return NextResponse.json({ error: "본인 확인 정보가 일치하지 않습니다." }, { status: 403 });
    }

    const { allowed, deadlineDate } = canCancelReservation(db.settings.weddingDate);
    if (!allowed) {
      return NextResponse.json(
        {
          error: `취소 가능 기한(예식일 2일 전: ${deadlineDate})이 지나 취소할 수 없습니다. 신랑/신부 측에 직접 연락 부탁드립니다.`,
        },
        { status: 400 }
      );
    }
  }

  if (reservation.status === "cancelled") {
    return NextResponse.json({ error: "이미 취소된 신청입니다." }, { status: 400 });
  }

  db.reservations[idx] = {
    ...reservation,
    status: "cancelled",
    cancelledAt: new Date().toISOString(),
  };

  writeDb(db);
  return NextResponse.json({ reservation: db.reservations[idx] });
}
