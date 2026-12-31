import { NextRequest, NextResponse } from "next/server";
import { generateId, isValidAdminPasscode, readDb, writeDb } from "@/lib/db";
import { ShuttleLocation } from "@/lib/types";

export async function GET(req: NextRequest) {
  const db = readDb();
  const includeInactive = req.nextUrl.searchParams.get("all") === "true";

  const locationsWithCounts = db.locations
    .filter((loc) => includeInactive || loc.isActive)
    .map((loc) => {
      const activeRes = db.reservations.filter(
        (r) => r.locationId === loc.id && r.status === "confirmed"
      );
      const toVenueCount = activeRes
        .filter((r) => r.tripType === "round_trip" || r.tripType === "one_way_to_venue")
        .reduce((sum, r) => sum + r.passengerCount, 0);
      const fromVenueCount = activeRes
        .filter((r) => r.tripType === "round_trip" || r.tripType === "one_way_from_venue")
        .reduce((sum, r) => sum + r.passengerCount, 0);

      return {
        ...loc,
        toVenueCount,
        fromVenueCount,
      };
    });

  return NextResponse.json({ locations: locationsWithCounts });
}

export async function POST(req: NextRequest) {
  const db = readDb();
  const passcode = req.headers.get("x-admin-passcode") ?? "";
  if (!isValidAdminPasscode(passcode, db)) {
    return NextResponse.json({ error: "관리자 인증이 필요합니다." }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const name = String(body.name ?? "").trim();
  const region = String(body.region ?? "").trim();
  const boardingPoint = String(body.boardingPoint ?? "").trim();
  const departureTimeToVenue = String(body.departureTimeToVenue ?? "").trim();
  const departureTimeFromVenue = String(body.departureTimeFromVenue ?? "").trim();
  const capacity = Number(body.capacity ?? 45);
  const notes = String(body.notes ?? "").trim();

  if (!name || !boardingPoint || !departureTimeToVenue || !departureTimeFromVenue) {
    return NextResponse.json(
      { error: "탑승장소명, 상세위치, 가는 편 시간, 오는 편 시간을 모두 입력해주세요." },
      { status: 400 }
    );
  }

  const newLocation: ShuttleLocation = {
    id: generateId("loc"),
    name,
    region: region || "기타",
    boardingPoint,
    departureTimeToVenue,
    departureTimeFromVenue,
    capacity: Number.isFinite(capacity) && capacity > 0 ? capacity : 45,
    isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
    notes: notes || undefined,
  };

  db.locations.push(newLocation);
  writeDb(db);

  return NextResponse.json({ location: newLocation }, { status: 201 });
}
