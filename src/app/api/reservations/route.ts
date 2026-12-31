import { NextRequest, NextResponse } from "next/server";
import { generateId, isValidAdminPasscode, readDb, writeDb } from "@/lib/db";
import { normalizePhone } from "@/lib/date";
import { ShuttleReservation, TripType } from "@/lib/types";

const VALID_TRIP_TYPES: TripType[] = ["round_trip", "one_way_to_venue", "one_way_from_venue"];

export async function GET(req: NextRequest) {
  const db = readDb();
  const passcode = req.headers.get("x-admin-passcode") ?? "";
  const isAdmin = isValidAdminPasscode(passcode, db);

  if (isAdmin) {
    const reservations = [...db.reservations].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    return NextResponse.json({ reservations });
  }

  const name = (req.nextUrl.searchParams.get("name") ?? "").trim();
  const phone = normalizePhone(req.nextUrl.searchParams.get("phone") ?? "");

  if (!name || !phone) {
    return NextResponse.json(
      { error: "이름과 연락처를 모두 입력해주세요." },
      { status: 400 }
    );
  }

  const matches = db.reservations
    .filter((r) => r.name === name && r.phone === phone)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return NextResponse.json({ reservations: matches });
}

export async function POST(req: NextRequest) {
  const db = readDb();
  const body = await req.json().catch(() => ({}));

  const name = String(body.name ?? "").trim();
  const phone = normalizePhone(String(body.phone ?? ""));
  const locationId = String(body.locationId ?? "").trim();
  const tripType = String(body.tripType ?? "round_trip") as TripType;
  const passengerCount = Math.max(1, Math.min(10, Number(body.passengerCount ?? 1) || 1));
  const memo = String(body.memo ?? "").trim();

  if (!name) {
    return NextResponse.json({ error: "성함을 입력해주세요." }, { status: 400 });
  }
  if (phone.length < 10 || phone.length > 11) {
    return NextResponse.json({ error: "올바른 휴대폰 번호를 입력해주세요." }, { status: 400 });
  }
  if (!VALID_TRIP_TYPES.includes(tripType)) {
    return NextResponse.json({ error: "올바른 탑승 구분을 선택해주세요." }, { status: 400 });
  }

  const location = db.locations.find((l) => l.id === locationId && l.isActive);
  if (!location) {
    return NextResponse.json({ error: "유효한 탑승장소를 선택해주세요." }, { status: 400 });
  }

  // Check seat capacity per direction
  const activeRes = db.reservations.filter(
    (r) => r.locationId === location.id && r.status === "confirmed"
  );
  const currentToVenue = activeRes
    .filter((r) => r.tripType === "round_trip" || r.tripType === "one_way_to_venue")
    .reduce((sum, r) => sum + r.passengerCount, 0);
  const currentFromVenue = activeRes
    .filter((r) => r.tripType === "round_trip" || r.tripType === "one_way_from_venue")
    .reduce((sum, r) => sum + r.passengerCount, 0);

  const needsToVenue = tripType === "round_trip" || tripType === "one_way_to_venue";
  const needsFromVenue = tripType === "round_trip" || tripType === "one_way_from_venue";

  if (needsToVenue && currentToVenue + passengerCount > location.capacity) {
    return NextResponse.json(
      { error: "가는 편(예식장행) 잔여 좌석이 부족합니다." },
      { status: 409 }
    );
  }
  if (needsFromVenue && currentFromVenue + passengerCount > location.capacity) {
    return NextResponse.json(
      { error: "오는 편(귀가행) 잔여 좌석이 부족합니다." },
      { status: 409 }
    );
  }

  const reservation: ShuttleReservation = {
    id: generateId("res"),
    name,
    phone,
    locationId: location.id,
    locationNameSnapshot: location.name,
    tripType,
    passengerCount,
    status: "confirmed",
    memo: memo || undefined,
    createdAt: new Date().toISOString(),
  };

  db.reservations.push(reservation);
  writeDb(db);

  return NextResponse.json({ reservation }, { status: 201 });
}
