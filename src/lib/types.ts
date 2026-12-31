export type TripType = "round_trip" | "one_way_to_venue" | "one_way_from_venue";

export type ReservationStatus = "confirmed" | "cancelled";

export type PhotoSlotKey = "hero" | "greeting" | "gallery" | "venue";
export type PhotoDisplayMode = "single" | "slide" | "grid";

export interface WeddingPhotoItem {
  id: string;
  url: string;
  caption?: string;
}

export interface PhotoSectionConfig {
  slot: PhotoSlotKey;
  mode: PhotoDisplayMode;
  enabled: boolean;
  gridCols?: 1 | 2 | 3 | 4;
  photos: WeddingPhotoItem[];
}

export interface WeddingSettings {
  groomName: string;
  brideName: string;
  groomFather: string;
  groomMother: string;
  brideFather: string;
  brideMother: string;
  weddingDate: string; // YYYY-MM-DD
  weddingTime: string; // HH:mm
  venueName: string; // Destination B
  venueHall: string;
  venueAddress: string;
  greetingTitle: string;
  greetingMessage: string;
  adminPasscode: string;
  ogImageUrl?: string;
  photoSections?: Record<PhotoSlotKey, PhotoSectionConfig>;
}

export interface ShuttleLocation {
  id: string;
  name: string; // Departure A (e.g. "출발지 A")
  region: string; // e.g. "권역 A"
  boardingPoint: string; // e.g. "OO역 대형버스 승강장"
  departureTimeToVenue: string; // A -> B (e.g. "07:30")
  departureTimeFromVenue: string; // B -> A (e.g. "15:30")
  capacity: number; // max seats per direction
  isActive: boolean;
  notes?: string;
}

export interface ShuttleReservation {
  id: string;
  name: string;
  phone: string; // normalized digits only e.g. "01012345678"
  locationId: string;
  locationNameSnapshot: string;
  tripType: TripType;
  passengerCount: number;
  status: ReservationStatus;
  memo?: string;
  createdAt: string;
  cancelledAt?: string;
}

export interface DatabaseSchema {
  settings: WeddingSettings;
  locations: ShuttleLocation[];
  reservations: ShuttleReservation[];
}
