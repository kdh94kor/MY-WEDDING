import fs from "fs";
import path from "path";
import crypto from "crypto";
import { DatabaseSchema, PhotoSectionConfig, PhotoSlotKey } from "./types";

const DATA_DIR = path.resolve(process.cwd(), process.env.DATA_DIR || "data");
const DB_FILE = path.join(DATA_DIR, "db.json");
export const UPLOADS_DIR = path.join(DATA_DIR, "uploads");

export function createDefaultPhotoSections(): Record<PhotoSlotKey, PhotoSectionConfig> {
  return {
    hero: { slot: "hero", mode: "single", enabled: true, gridCols: 2, photos: [] },
    greeting: { slot: "greeting", mode: "single", enabled: true, gridCols: 2, photos: [] },
    gallery: { slot: "gallery", mode: "slide", enabled: true, gridCols: 2, photos: [] },
    venue: { slot: "venue", mode: "single", enabled: true, gridCols: 2, photos: [] },
  };
}

function buildDefaultDb(): DatabaseSchema {
  return {
    settings: {
      groomName: process.env.DEFAULT_GROOM_NAME || "신랑성함",
      brideName: process.env.DEFAULT_BRIDE_NAME || "신부성함",
      groomFather: "신랑부친",
      groomMother: "신랑모친",
      brideFather: "신부부친",
      brideMother: "신부모친",
      weddingDate: process.env.DEFAULT_WEDDING_DATE || "2027-01-01",
      weddingTime: process.env.DEFAULT_WEDDING_TIME || "12:00",
      venueName: process.env.DEFAULT_VENUE_NAME || "예식장명",
      venueHall: process.env.DEFAULT_VENUE_HALL || "OO홀",
      venueAddress: process.env.DEFAULT_VENUE_ADDRESS || "서울특별시 OO구 OO로 123",
      greetingTitle: "저희 두 사람이 하나 되는 날",
      greetingMessage:
        "서로의 다른 계절을 지나\n같은 봄날에 서게 되었습니다.\n\n먼 길 귀한 걸음으로 축복해 주시는\n모든 분들의 마음을 깊이 새기며\n행복하게 잘 살겠습니다.\n\n지방에서 오시는 분들을 위해\n왕복 전세 셔틀버스를 준비하였으니\n편안하게 오셔서 자리를 빛내주세요.",
      adminPasscode: process.env.ADMIN_PASSCODE || "1234",
      photoSections: createDefaultPhotoSections(),
    },
    locations: [
      {
        id: "loc-sample-1",
        name: "출발지 A (예시)",
        region: "권역 A",
        boardingPoint: "OO역 대형버스 승강장",
        departureTimeToVenue: "08:00",
        departureTimeFromVenue: "15:00",
        capacity: 45,
        isActive: true,
        notes: "출발 15분 전까지 탑승 완료 부탁드립니다.",
      },
      {
        id: "loc-sample-2",
        name: "출발지 B (예시)",
        region: "권역 B",
        boardingPoint: "OO터미널 관광버스 주차장 앞",
        departureTimeToVenue: "09:00",
        departureTimeFromVenue: "15:00",
        capacity: 45,
        isActive: true,
        notes: "기사님 연락처는 출발 전날 문자로 안내됩니다.",
      },
    ],
    reservations: [],
  };
}

function ensureDbFile(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(buildDefaultDb(), null, 2), "utf-8");
  }
}

export function isValidAdminPasscode(passcode: string, db: DatabaseSchema): boolean {
  if (!passcode) return false;
  const expected = process.env.ADMIN_PASSCODE || db.settings.adminPasscode;
  return passcode === expected;
}

export function readDb(): DatabaseSchema {
  ensureDbFile();
  const raw = fs.readFileSync(DB_FILE, "utf-8");
  const parsed = JSON.parse(raw) as DatabaseSchema;
  const defaults = createDefaultPhotoSections();
  const mergeSlot = (key: PhotoSlotKey): PhotoSectionConfig => {
    const existing = parsed.settings.photoSections?.[key];
    return existing
      ? { ...defaults[key], ...existing, gridCols: existing.gridCols ?? 2 }
      : defaults[key];
  };
  parsed.settings.photoSections = {
    hero: mergeSlot("hero"),
    greeting: mergeSlot("greeting"),
    gallery: mergeSlot("gallery"),
    venue: mergeSlot("venue"),
  };
  return parsed;
}

export function writeDb(data: DatabaseSchema): void {
  ensureDbFile();
  const tmpFile = `${DB_FILE}.${crypto.randomBytes(4).toString("hex")}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), "utf-8");
  fs.renameSync(tmpFile, DB_FILE);
}

export function generateId(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(4).toString("hex")}`;
}
