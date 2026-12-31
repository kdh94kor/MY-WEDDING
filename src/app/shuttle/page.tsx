import { readDb } from "@/lib/db";
import { canCancelReservation } from "@/lib/date";
import { ShuttleClient, LocationWithCounts } from "@/components/ShuttleClient";

export const dynamic = "force-dynamic";

export default async function ShuttlePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const sp = await searchParams;
  const db = readDb();
  const { adminPasscode: _, ...publicSettings } = db.settings;

  const activeLocations: LocationWithCounts[] = db.locations
    .filter((l) => l.isActive)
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

      return { ...loc, toVenueCount, fromVenueCount };
    });

  const cancelPolicy = canCancelReservation(db.settings.weddingDate);
  const initialTab = sp.tab === "lookup" ? "lookup" : "apply";

  return (
    <ShuttleClient
      settings={publicSettings}
      initialLocations={activeLocations}
      initialTab={initialTab}
      cancelPolicy={cancelPolicy}
    />
  );
}
