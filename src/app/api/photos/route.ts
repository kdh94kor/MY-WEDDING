import fs from "fs";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import {
  generateId,
  isValidAdminPasscode,
  readDb,
  UPLOADS_DIR,
  writeDb,
} from "@/lib/db";
import { PhotoDisplayMode, PhotoSlotKey } from "@/lib/types";

const VALID_SLOTS: PhotoSlotKey[] = ["hero", "greeting", "gallery", "venue"];
const VALID_MODES: PhotoDisplayMode[] = ["single", "slide", "grid"];
const VALID_GRID_COLS = new Set([1, 2, 3, 4]);
const ALLOWED_EXTS = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif"]);

export async function GET() {
  const db = readDb();
  return NextResponse.json({
    photoSections: db.settings.photoSections,
    ogImageUrl: db.settings.ogImageUrl ?? null,
  });
}

export async function POST(req: NextRequest) {
  const db = readDb();
  const passcode = req.headers.get("x-admin-passcode") ?? "";
  if (!isValidAdminPasscode(passcode, db)) {
    return NextResponse.json({ error: "관리자 인증이 필요합니다." }, { status: 401 });
  }

  const formData = await req.formData().catch(() => null);
  if (!formData) {
    return NextResponse.json({ error: "잘못된 요청입니다." }, { status: 400 });
  }

  const file = formData.get("file");
  const slot = String(formData.get("slot") ?? "gallery");
  const caption = String(formData.get("caption") ?? "").trim();

  if (slot !== "og" && !VALID_SLOTS.includes(slot as PhotoSlotKey)) {
    return NextResponse.json({ error: "올바른 사진 위치를 선택해주세요." }, { status: 400 });
  }
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "이미지 파일을 선택해주세요." }, { status: 400 });
  }
  if (file.size > 10 * 1024 * 1024) {
    return NextResponse.json({ error: "이미지 용량은 10MB 이하만 가능합니다." }, { status: 400 });
  }

  const ext = path.extname(file.name).toLowerCase() || ".jpg";
  if (!ALLOWED_EXTS.has(ext)) {
    return NextResponse.json(
      { error: "JPG, PNG, WEBP, GIF 형식의 이미지만 업로드 가능합니다." },
      { status: 400 }
    );
  }

  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }

  const photoId = generateId(slot === "og" ? "og" : "photo");
  const filename = `${photoId}${ext}`;
  const filePath = path.join(UPLOADS_DIR, filename);
  const buffer = Buffer.from(await file.arrayBuffer());
  fs.writeFileSync(filePath, buffer);

  const sections = db.settings.photoSections!;

  if (slot === "og") {
    if (db.settings.ogImageUrl) {
      const oldPath = path.join(UPLOADS_DIR, path.basename(db.settings.ogImageUrl));
      if (fs.existsSync(oldPath)) {
        fs.unlinkSync(oldPath);
      }
    }
    db.settings.ogImageUrl = `/api/uploads/${filename}`;
    writeDb(db);
    return NextResponse.json(
      { ogImageUrl: db.settings.ogImageUrl, photoSections: sections },
      { status: 201 }
    );
  }

  sections[slot as PhotoSlotKey].photos.push({
    id: photoId,
    url: `/api/uploads/${filename}`,
    caption: caption || undefined,
  });

  writeDb(db);
  return NextResponse.json({ photoSections: sections }, { status: 201 });
}

export async function PUT(req: NextRequest) {
  const db = readDb();
  const passcode = req.headers.get("x-admin-passcode") ?? "";
  if (!isValidAdminPasscode(passcode, db)) {
    return NextResponse.json({ error: "관리자 인증이 필요합니다." }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const slot = String(body.slot ?? "") as PhotoSlotKey;
  if (!VALID_SLOTS.includes(slot)) {
    return NextResponse.json({ error: "올바른 사진 위치를 선택해주세요." }, { status: 400 });
  }

  const sections = db.settings.photoSections!;
  const current = sections[slot];

  if (body.mode !== undefined && VALID_MODES.includes(body.mode)) {
    current.mode = body.mode;
  }
  if (body.gridCols !== undefined && VALID_GRID_COLS.has(Number(body.gridCols))) {
    current.gridCols = Number(body.gridCols) as 1 | 2 | 3 | 4;
  }
  if (body.enabled !== undefined) {
    current.enabled = Boolean(body.enabled);
  }
  if (Array.isArray(body.photos)) {
    current.photos = body.photos;
  }

  writeDb(db);
  return NextResponse.json({ photoSections: sections });
}

export async function DELETE(req: NextRequest) {
  const db = readDb();
  const passcode = req.headers.get("x-admin-passcode") ?? "";
  if (!isValidAdminPasscode(passcode, db)) {
    return NextResponse.json({ error: "관리자 인증이 필요합니다." }, { status: 401 });
  }

  const slot = String(req.nextUrl.searchParams.get("slot") ?? "");
  const photoId = String(req.nextUrl.searchParams.get("photoId") ?? "");

  const sections = db.settings.photoSections!;

  if (slot === "og") {
    if (db.settings.ogImageUrl) {
      const oldPath = path.join(UPLOADS_DIR, path.basename(db.settings.ogImageUrl));
      if (fs.existsSync(oldPath)) {
        fs.unlinkSync(oldPath);
      }
    }
    db.settings.ogImageUrl = undefined;
    writeDb(db);
    return NextResponse.json({ ogImageUrl: null, photoSections: sections });
  }

  if (!VALID_SLOTS.includes(slot as PhotoSlotKey) || !photoId) {
    return NextResponse.json({ error: "잘못된 요청입니다." }, { status: 400 });
  }

  const slotKey = slot as PhotoSlotKey;
  const target = sections[slotKey].photos.find((p) => p.id === photoId);
  if (!target) {
    return NextResponse.json({ error: "사진을 찾을 수 없습니다." }, { status: 404 });
  }

  const filename = path.basename(target.url);
  const filePath = path.join(UPLOADS_DIR, filename);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }

  sections[slotKey].photos = sections[slotKey].photos.filter((p) => p.id !== photoId);
  writeDb(db);

  return NextResponse.json({ photoSections: sections });
}
