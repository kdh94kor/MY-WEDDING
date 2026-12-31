"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bus,
  Lock,
  Plus,
  Settings,
  Trash2,
  Users,
  CheckCircle2,
  Edit3,
  Image as ImageIcon,
  ArrowUp,
  ArrowDown,
  Upload,
  X,
} from "lucide-react";
import {
  PhotoDisplayMode,
  PhotoSectionConfig,
  PhotoSlotKey,
  ShuttleLocation,
  ShuttleReservation,
  TripType,
  WeddingSettings,
} from "@/lib/types";
import { formatPhoneDisplay } from "@/lib/date";

interface LocationWithCounts extends ShuttleLocation {
  toVenueCount: number;
  fromVenueCount: number;
}

const TRIP_BADGE: Record<TripType, string> = {
  round_trip: "왕복 (A↔B)",
  one_way_to_venue: "편도 (A→B)",
  one_way_from_venue: "편도 (B→A)",
};

const PHOTO_SLOTS: { key: PhotoSlotKey; label: string; desc: string }[] = [
  { key: "hero", label: "최상단 히어로", desc: "신랑·신부 이름 바로 아래" },
  { key: "greeting", label: "인사말 아래", desc: "혼주 성함 안내 바로 아래" },
  { key: "gallery", label: "웨딩 갤러리", desc: "중간 전용 갤러리 섹션" },
  { key: "venue", label: "오시는 길", desc: "예식장 안내 카드 아래" },
];

const PHOTO_MODES: { key: PhotoDisplayMode; label: string }[] = [
  { key: "single", label: "한 장만" },
  { key: "slide", label: "슬라이드" },
  { key: "grid", label: "격자(2열)" },
];

export default function AdminPage() {
  const [passcode, setPasscode] = useState("");
  const [authedCode, setAuthedCode] = useState<string | null>(null);
  const [authError, setAuthError] = useState("");

  const [tab, setTab] = useState<"locations" | "reservations" | "photos" | "settings">(
    "locations"
  );
  const [locations, setLocations] = useState<LocationWithCounts[]>([]);
  const [reservations, setReservations] = useState<ShuttleReservation[]>([]);
  const [settings, setSettings] = useState<Omit<WeddingSettings, "adminPasscode"> | null>(null);
  const [photoSections, setPhotoSections] = useState<Record<
    PhotoSlotKey,
    PhotoSectionConfig
  > | null>(null);
  const [activePhotoSlot, setActivePhotoSlot] = useState<PhotoSlotKey>("gallery");
  const [photoCaption, setPhotoCaption] = useState("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingOg, setUploadingOg] = useState(false);

  // Location form state
  const [editingLocId, setEditingLocId] = useState<string | null>(null);
  const [locForm, setLocForm] = useState({
    name: "",
    region: "",
    boardingPoint: "",
    departureTimeToVenue: "07:30",
    departureTimeFromVenue: "15:00",
    capacity: 45,
    notes: "",
    isActive: true,
  });
  const [showLocModal, setShowLocModal] = useState(false);

  // Reservation filters
  const [filterLoc, setFilterLoc] = useState("all");
  const [filterTrip, setFilterTrip] = useState("all");
  const [filterStatus, setFilterStatus] = useState<"all" | "confirmed" | "cancelled">("confirmed");

  // Settings form
  const [passcodeManagedByEnv, setPasscodeManagedByEnv] = useState(false);
  const [newPasscode, setNewPasscode] = useState("");
  const [saveNotice, setSaveNotice] = useState("");

  const loadAll = useCallback(async (code: string) => {
    const [locRes, resRes, setRes] = await Promise.all([
      fetch("/api/locations?all=true"),
      fetch("/api/reservations", { headers: { "x-admin-passcode": code } }),
      fetch("/api/settings"),
    ]);

    if (locRes.ok) {
      const d = await locRes.json();
      setLocations(d.locations);
    }
    if (resRes.ok) {
      const d = await resRes.json();
      setReservations(d.reservations);
    }
    if (setRes.ok) {
      const d = await setRes.json();
      setSettings(d.settings);
      setPasscodeManagedByEnv(Boolean(d.passcodeManagedByEnv));
      if (d.settings?.photoSections) {
        setPhotoSections(d.settings.photoSections);
      }
    }
  }, []);

  useEffect(() => {
    const saved = sessionStorage.getItem("wedding_admin_code");
    if (saved) {
      fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode: saved }),
      }).then((r) => {
        if (r.ok) {
          setAuthedCode(saved);
          loadAll(saved);
        } else {
          sessionStorage.removeItem("wedding_admin_code");
        }
      });
    }
  }, [loadAll]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    const res = await fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ passcode }),
    });
    if (res.ok) {
      sessionStorage.setItem("wedding_admin_code", passcode);
      setAuthedCode(passcode);
      await loadAll(passcode);
    } else {
      setAuthError("비밀번호가 올바르지 않습니다.");
    }
  };

  const openNewLoc = () => {
    setEditingLocId(null);
    setLocForm({
      name: "",
      region: "",
      boardingPoint: "",
      departureTimeToVenue: "07:30",
      departureTimeFromVenue: "15:00",
      capacity: 45,
      notes: "",
      isActive: true,
    });
    setShowLocModal(true);
  };

  const openEditLoc = (loc: LocationWithCounts) => {
    setEditingLocId(loc.id);
    setLocForm({
      name: loc.name,
      region: loc.region,
      boardingPoint: loc.boardingPoint,
      departureTimeToVenue: loc.departureTimeToVenue,
      departureTimeFromVenue: loc.departureTimeFromVenue,
      capacity: loc.capacity,
      notes: loc.notes ?? "",
      isActive: loc.isActive,
    });
    setShowLocModal(true);
  };

  const handleSaveLoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authedCode) return;

    const url = editingLocId ? `/api/locations/${editingLocId}` : "/api/locations";
    const method = editingLocId ? "PUT" : "POST";

    const res = await fetch(url, {
      method,
      headers: {
        "Content-Type": "application/json",
        "x-admin-passcode": authedCode,
      },
      body: JSON.stringify(locForm),
    });

    if (res.ok) {
      setShowLocModal(false);
      await loadAll(authedCode);
    } else {
      const d = await res.json();
      alert(d.error || "저장에 실패했습니다.");
    }
  };

  const handleDeleteLoc = async (id: string, name: string) => {
    if (!authedCode) return;
    if (!confirm(`'${name}' 탑승장소를 삭제하시겠습니까?`)) return;

    const res = await fetch(`/api/locations/${id}`, {
      method: "DELETE",
      headers: { "x-admin-passcode": authedCode },
    });
    if (res.ok) {
      await loadAll(authedCode);
    }
  };

  const handleToggleLocActive = async (loc: LocationWithCounts) => {
    if (!authedCode) return;
    await fetch(`/api/locations/${loc.id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "x-admin-passcode": authedCode,
      },
      body: JSON.stringify({ isActive: !loc.isActive }),
    });
    await loadAll(authedCode);
  };

  const handleAdminCancelRes = async (id: string) => {
    if (!authedCode) return;
    if (!confirm("관리자 권한으로 이 신청을 취소하시겠습니까?")) return;

    const res = await fetch(`/api/reservations/${id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "x-admin-passcode": authedCode,
      },
      body: JSON.stringify({}),
    });
    if (res.ok) {
      await loadAll(authedCode);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authedCode || !settings) return;
    setSaveNotice("");

    const canChangePasscode = !passcodeManagedByEnv && newPasscode.trim().length >= 4;
    const nextCode = canChangePasscode ? newPasscode.trim() : authedCode;

    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "x-admin-passcode": authedCode,
      },
      body: JSON.stringify({
        ...settings,
        newPasscode: canChangePasscode ? nextCode : undefined,
      }),
    });

    if (res.ok) {
      if (canChangePasscode) {
        sessionStorage.setItem("wedding_admin_code", nextCode);
        setAuthedCode(nextCode);
        setNewPasscode("");
      }
      setSaveNotice("설정이 저장되었습니다.");
      setTimeout(() => setSaveNotice(""), 3000);
      await loadAll(nextCode);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !authedCode) return;
    setUploadingPhoto(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("slot", activePhotoSlot);
      if (photoCaption.trim()) fd.append("caption", photoCaption.trim());

      const res = await fetch("/api/photos", {
        method: "POST",
        headers: { "x-admin-passcode": authedCode },
        body: fd,
      });
      const d = await res.json();
      if (res.ok) {
        setPhotoSections(d.photoSections);
        setPhotoCaption("");
      } else {
        alert(d.error || "업로드에 실패했습니다.");
      }
    } finally {
      setUploadingPhoto(false);
      e.target.value = "";
    }
  };

  const handleUpdatePhotoConfig = async (
    slot: PhotoSlotKey,
    patch: Partial<Pick<PhotoSectionConfig, "mode" | "enabled" | "photos" | "gridCols">>
  ) => {
    if (!authedCode) return;
    const res = await fetch("/api/photos", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "x-admin-passcode": authedCode,
      },
      body: JSON.stringify({ slot, ...patch }),
    });
    if (res.ok) {
      const d = await res.json();
      setPhotoSections(d.photoSections);
    }
  };

  const handleOgUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !authedCode) return;
    setUploadingOg(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("slot", "og");

      const res = await fetch("/api/photos", {
        method: "POST",
        headers: { "x-admin-passcode": authedCode },
        body: fd,
      });
      const d = await res.json();
      if (res.ok) {
        setSettings((prev) => (prev ? { ...prev, ogImageUrl: d.ogImageUrl } : prev));
      } else {
        alert(d.error || "썸네일 업로드에 실패했습니다.");
      }
    } finally {
      setUploadingOg(false);
      e.target.value = "";
    }
  };

  const handleDeleteOg = async () => {
    if (!authedCode) return;
    if (!confirm("공유 썸네일을 삭제하시겠습니까?")) return;
    const res = await fetch("/api/photos?slot=og", {
      method: "DELETE",
      headers: { "x-admin-passcode": authedCode },
    });
    if (res.ok) {
      setSettings((prev) => (prev ? { ...prev, ogImageUrl: undefined } : prev));
    }
  };

  const handleDeletePhoto = async (slot: PhotoSlotKey, photoId: string) => {
    if (!authedCode) return;
    if (!confirm("이 사진을 삭제하시겠습니까?")) return;
    const res = await fetch(`/api/photos?slot=${slot}&photoId=${photoId}`, {
      method: "DELETE",
      headers: { "x-admin-passcode": authedCode },
    });
    if (res.ok) {
      const d = await res.json();
      setPhotoSections(d.photoSections);
    }
  };

  const handleMovePhoto = async (slot: PhotoSlotKey, idx: number, dir: -1 | 1) => {
    if (!photoSections) return;
    const list = [...photoSections[slot].photos];
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= list.length) return;
    [list[idx], list[targetIdx]] = [list[targetIdx], list[idx]];
    await handleUpdatePhotoConfig(slot, { photos: list });
  };

  if (!authedCode) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center bg-[#fcfaf7] px-6">
        <div className="rounded-2xl border border-[#e5dbcd] bg-white p-6 shadow-xs">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#f3ece2] text-[#7c634d]">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="mt-3 text-center font-serif text-lg font-medium text-[#2f2a25]">
            관리자 인증
          </h1>
          <p className="mt-1 text-center text-xs text-[#7c6e60]">
            셔틀버스 탑승장소 및 신청 현황을 관리합니다.
          </p>

          <form onSubmit={handleLogin} className="mt-5 space-y-3">
            <input
              type="password"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="관리자 비밀번호"
              className="w-full rounded-xl border border-[#dfd5c8] px-4 py-3 text-sm outline-none focus:border-[#7c634d]"
            />
            {authError && <p className="text-xs text-red-600">{authError}</p>}
            <button
              type="submit"
              className="w-full rounded-xl bg-[#7c634d] py-3 text-sm font-medium text-white hover:bg-[#69523f]"
            >
              로그인
            </button>
          </form>

          <div className="mt-4 text-center">
            <Link href="/" className="text-xs text-[#8a7b6c] hover:underline">
              ← 청첩장으로 돌아가기
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const confirmedRes = reservations.filter((r) => r.status === "confirmed");
  const totalToVenue = confirmedRes
    .filter((r) => r.tripType === "round_trip" || r.tripType === "one_way_to_venue")
    .reduce((s, r) => s + r.passengerCount, 0);
  const totalFromVenue = confirmedRes
    .filter((r) => r.tripType === "round_trip" || r.tripType === "one_way_from_venue")
    .reduce((s, r) => s + r.passengerCount, 0);

  const filteredReservations = reservations.filter((r) => {
    if (filterLoc !== "all" && r.locationId !== filterLoc) return false;
    if (filterTrip !== "all" && r.tripType !== filterTrip) return false;
    if (filterStatus !== "all" && r.status !== filterStatus) return false;
    return true;
  });

  return (
    <main className="mx-auto min-h-screen max-w-2xl bg-[#fcfaf7] pb-16 shadow-[0_0_40px_rgba(47,42,37,0.06)]">
      {/* Header */}
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-[#ece4d8] bg-[#fcfaf7]/95 px-5 py-4 backdrop-blur">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6b5e51] hover:text-[#2f2a25]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>청첩장</span>
        </Link>
        <span className="font-serif text-sm font-semibold text-[#2f2a25]">셔틀버스 관리자</span>
        <button
          type="button"
          onClick={() => {
            sessionStorage.removeItem("wedding_admin_code");
            setAuthedCode(null);
          }}
          className="text-xs text-[#8a7b6c] hover:text-[#2f2a25]"
        >
          로그아웃
        </button>
      </header>

      {/* Summary Stats */}
      <section className="grid grid-cols-3 gap-2.5 border-b border-[#ece4d8] bg-[#f5efe6]/70 px-5 py-4">
        <div className="rounded-xl bg-white p-3 text-center">
          <p className="text-[11px] text-[#7c6e60]">확정 신청건</p>
          <p className="mt-0.5 text-lg font-bold text-[#2f2a25]">{confirmedRes.length}건</p>
        </div>
        <div className="rounded-xl bg-white p-3 text-center">
          <p className="text-[11px] text-[#7c6e60]">가는 편 (A→B)</p>
          <p className="mt-0.5 text-lg font-bold text-[#7c634d]">{totalToVenue}명</p>
        </div>
        <div className="rounded-xl bg-white p-3 text-center">
          <p className="text-[11px] text-[#7c6e60]">오는 편 (B→A)</p>
          <p className="mt-0.5 text-lg font-bold text-[#7c634d]">{totalFromVenue}명</p>
        </div>
      </section>

      {/* Tabs */}
      <div className="grid grid-cols-4 border-b border-[#ece4d8] bg-white">
        <button
          type="button"
          onClick={() => setTab("locations")}
          className={`flex items-center justify-center gap-1 py-3.5 text-xs font-medium ${
            tab === "locations" ? "border-b-2 border-[#7c634d] text-[#2f2a25]" : "text-[#9b8976]"
          }`}
        >
          <Bus className="h-3.5 w-3.5" />
          <span>탑승장소</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("reservations")}
          className={`flex items-center justify-center gap-1 py-3.5 text-xs font-medium ${
            tab === "reservations"
              ? "border-b-2 border-[#7c634d] text-[#2f2a25]"
              : "text-[#9b8976]"
          }`}
        >
          <Users className="h-3.5 w-3.5" />
          <span>신청자</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("photos")}
          className={`flex items-center justify-center gap-1 py-3.5 text-xs font-medium ${
            tab === "photos" ? "border-b-2 border-[#7c634d] text-[#2f2a25]" : "text-[#9b8976]"
          }`}
        >
          <ImageIcon className="h-3.5 w-3.5" />
          <span>사진 관리</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("settings")}
          className={`flex items-center justify-center gap-1 py-3.5 text-xs font-medium ${
            tab === "settings" ? "border-b-2 border-[#7c634d] text-[#2f2a25]" : "text-[#9b8976]"
          }`}
        >
          <Settings className="h-3.5 w-3.5" />
          <span>예식 설정</span>
        </button>
      </div>

      {/* Tab 1: Locations Management */}
      {tab === "locations" && (
        <section className="px-5 pt-5">
          <div className="flex items-center justify-between">
            <p className="text-xs text-[#6b5e51]">
              출발지점(A)과 왕복 스케줄(A→B, B→A)을 등록하고 관리합니다.
            </p>
            <button
              type="button"
              onClick={openNewLoc}
              className="inline-flex items-center gap-1 rounded-lg bg-[#7c634d] px-3 py-2 text-xs font-medium text-white hover:bg-[#69523f]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>장소 추가</span>
            </button>
          </div>

          <div className="mt-4 space-y-3">
            {locations.map((loc) => (
              <div
                key={loc.id}
                className={`rounded-2xl border p-4 ${
                  loc.isActive
                    ? "border-[#e5dbcd] bg-white"
                    : "border-stone-200 bg-stone-50 opacity-70"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-[#2f2a25]">{loc.name}</span>
                      <span className="rounded-full bg-[#efe7dc] px-2 py-0.5 text-[10px] text-[#6b5e51]">
                        {loc.region}
                      </span>
                      {!loc.isActive && (
                        <span className="rounded-full bg-stone-200 px-2 py-0.5 text-[10px] text-stone-600">
                          비활성
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[#6b5e51]">{loc.boardingPoint}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditLoc(loc)}
                      className="rounded-lg p-1.5 text-[#6b5e51] hover:bg-[#f5efe6]"
                      title="수정"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteLoc(loc.id, loc.name)}
                      className="rounded-lg p-1.5 text-red-500 hover:bg-red-50"
                      title="삭제"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-[#faf6f0] p-3 text-xs">
                  <div>
                    <span className="text-[11px] text-[#8a7b6c]">가는 편 (A→B)</span>
                    <p className="font-semibold text-[#2f2a25]">
                      {loc.departureTimeToVenue} 출발 ({loc.toVenueCount}/{loc.capacity}명)
                    </p>
                  </div>
                  <div>
                    <span className="text-[11px] text-[#8a7b6c]">오는 편 (B→A)</span>
                    <p className="font-semibold text-[#2f2a25]">
                      {loc.departureTimeFromVenue} 출발 ({loc.fromVenueCount}/{loc.capacity}명)
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between text-[11px]">
                  <span className="text-[#8a7b6c]">{loc.notes || ""}</span>
                  <button
                    type="button"
                    onClick={() => handleToggleLocActive(loc)}
                    className="font-medium text-[#7c634d] hover:underline"
                  >
                    {loc.isActive ? "운영 중지하기" : "운영 재개하기"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Tab 2: Reservations List */}
      {tab === "reservations" && (
        <section className="px-5 pt-5">
          <div className="grid grid-cols-3 gap-2">
            <select
              value={filterLoc}
              onChange={(e) => setFilterLoc(e.target.value)}
              className="rounded-lg border border-[#dfd5c8] bg-white px-2.5 py-2 text-xs"
            >
              <option value="all">전체 장소</option>
              {locations.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
            <select
              value={filterTrip}
              onChange={(e) => setFilterTrip(e.target.value)}
              className="rounded-lg border border-[#dfd5c8] bg-white px-2.5 py-2 text-xs"
            >
              <option value="all">전체 구분</option>
              <option value="round_trip">왕복</option>
              <option value="one_way_to_venue">편도 (A→B)</option>
              <option value="one_way_from_venue">편도 (B→A)</option>
            </select>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as "all" | "confirmed" | "cancelled")}
              className="rounded-lg border border-[#dfd5c8] bg-white px-2.5 py-2 text-xs"
            >
              <option value="confirmed">신청완료</option>
              <option value="cancelled">취소됨</option>
              <option value="all">전체 상태</option>
            </select>
          </div>

          <div className="mt-4 space-y-2.5">
            {filteredReservations.length === 0 ? (
              <div className="rounded-2xl border border-[#e5dbcd] bg-white p-8 text-center text-xs text-[#7c6e60]">
                조건에 해당하는 신청 내역이 없습니다.
              </div>
            ) : (
              filteredReservations.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between rounded-xl border border-[#e5dbcd] bg-white p-3.5 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-[#2f2a25]">{r.name}</span>
                      <span className="text-[#6b5e51]">{formatPhoneDisplay(r.phone)}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                          r.status === "confirmed"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-stone-100 text-stone-500"
                        }`}
                      >
                        {r.status === "confirmed" ? "신청완료" : "취소됨"}
                      </span>
                    </div>
                    <p className="mt-1 text-[#5c5146]">
                      {r.locationNameSnapshot} · <strong>{TRIP_BADGE[r.tripType]}</strong> ·{" "}
                      {r.passengerCount}명
                    </p>
                    {r.memo && <p className="mt-0.5 text-[11px] text-[#8a7b6c]">메모: {r.memo}</p>}
                  </div>
                  {r.status === "confirmed" && (
                    <button
                      type="button"
                      onClick={() => handleAdminCancelRes(r.id)}
                      className="shrink-0 rounded-lg border border-red-200 px-2.5 py-1.5 text-[11px] font-medium text-red-600 hover:bg-red-50"
                    >
                      취소
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </section>
      )}

      {/* Tab 3: Photos Management */}
      {tab === "photos" && photoSections && (
        <section className="px-5 pt-5 space-y-4">
          {/* OG Share Thumbnail Card */}
          <div className="space-y-3 rounded-2xl border border-[#e5dbcd] bg-white p-4 text-xs">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-[#2f2a25]">
                  URL 공유 썸네일 (카카오톡·문자 미리보기)
                </p>
                <p className="mt-0.5 text-[11px] text-[#7c6e60]">
                  미지정 시 최상단 히어로 1번 사진이 자동 사용됩니다. (권장 비율 1.91:1)
                </p>
              </div>
              {settings?.ogImageUrl && (
                <button
                  type="button"
                  onClick={handleDeleteOg}
                  className="shrink-0 rounded-lg border border-red-200 px-2.5 py-1 text-[11px] font-medium text-red-600 hover:bg-red-50"
                >
                  삭제
                </button>
              )}
            </div>

            {settings?.ogImageUrl ? (
              <div className="overflow-hidden rounded-xl border border-[#e5dbcd] bg-[#f8f3ec]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={settings.ogImageUrl}
                  alt="공유 썸네일 미리보기"
                  className="aspect-[1.91/1] w-full object-cover"
                />
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-[#dfd5c8] bg-[#faf6f0] py-5 text-center text-[11px] text-[#8a7b6c]">
                등록된 전용 썸네일이 없습니다.
              </div>
            )}

            <label className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#7c634d] py-2.5 text-xs font-medium text-white hover:bg-[#69523f]">
              <Upload className="h-3.5 w-3.5" />
              <span>{uploadingOg ? "업로드 중..." : "공유 썸네일 이미지 업로드"}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                disabled={uploadingOg}
                onChange={handleOgUpload}
                className="hidden"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {PHOTO_SLOTS.map((slot) => {
              const cfg = photoSections[slot.key];
              const active = activePhotoSlot === slot.key;
              return (
                <button
                  key={slot.key}
                  type="button"
                  onClick={() => setActivePhotoSlot(slot.key)}
                  className={`rounded-xl border p-3 text-left transition ${
                    active
                      ? "border-[#7c634d] bg-[#f8f3ec] ring-1 ring-[#7c634d]"
                      : "border-[#e5dbcd] bg-white hover:border-[#c8b9a6]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#2f2a25]">{slot.label}</span>
                    <span className="rounded-full bg-[#efe7dc] px-2 py-0.5 text-[10px] text-[#6b5e51]">
                      {cfg.photos.length}장
                    </span>
                  </div>
                  <p className="mt-1 text-[10px] text-[#7c6e60]">{slot.desc}</p>
                </button>
              );
            })}
          </div>

          {(() => {
            const currentCfg = photoSections[activePhotoSlot];
            const slotMeta = PHOTO_SLOTS.find((s) => s.key === activePhotoSlot)!;
            return (
              <div className="space-y-4 rounded-2xl border border-[#e5dbcd] bg-white p-4 text-xs">
                <div className="flex items-center justify-between border-b border-[#f0e9df] pb-3">
                  <div>
                    <p className="text-sm font-semibold text-[#2f2a25]">{slotMeta.label} 설정</p>
                    <p className="text-[11px] text-[#7c6e60]">
                      모바일 확대·저장 방지 기능이 자동 적용됩니다.
                    </p>
                  </div>
                  <label className="flex cursor-pointer items-center gap-1.5 font-medium text-[#4d4238]">
                    <input
                      type="checkbox"
                      checked={currentCfg.enabled}
                      onChange={(e) =>
                        handleUpdatePhotoConfig(activePhotoSlot, { enabled: e.target.checked })
                      }
                      className="accent-[#7c634d]"
                    />
                    <span>노출 ON</span>
                  </label>
                </div>

                <div>
                  <label className="mb-1.5 block font-semibold text-[#4d4238]">표시 방식</label>
                  <div className="grid grid-cols-3 gap-2">
                    {PHOTO_MODES.map((m) => (
                      <button
                        key={m.key}
                        type="button"
                        onClick={() =>
                          handleUpdatePhotoConfig(activePhotoSlot, { mode: m.key })
                        }
                        className={`rounded-lg border py-2 text-xs font-medium transition ${
                          currentCfg.mode === m.key
                            ? "border-[#7c634d] bg-[#7c634d] text-white"
                            : "border-[#dfd5c8] bg-white text-[#5c5146]"
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                  <p className="mt-1.5 text-[11px] text-[#8a7b6c]">
                    {currentCfg.mode === "single" && "첫 번째 사진 1장만 크게 표시됩니다."}
                    {currentCfg.mode === "slide" && "좌우 스와이프/버튼으로 넘기는 슬라이드로 표시됩니다."}
                    {currentCfg.mode === "grid" && `${currentCfg.gridCols ?? 2}열 격자(그리드) 형태로 나란히 표시됩니다.`}
                  </p>
                  {currentCfg.mode === "grid" && (
                    <div className="mt-3">
                      <label className="mb-1.5 block text-[11px] font-semibold text-[#4d4238]">
                        격자 열 개수 (1~4열)
                      </label>
                      <div className="grid grid-cols-4 gap-2">
                        {([1, 2, 3, 4] as const).map((cols) => (
                          <button
                            key={cols}
                            type="button"
                            onClick={() =>
                              handleUpdatePhotoConfig(activePhotoSlot, { gridCols: cols })
                            }
                            className={`rounded-lg border py-2 text-xs font-medium transition ${
                              (currentCfg.gridCols ?? 2) === cols
                                ? "border-[#7c634d] bg-[#7c634d] text-white"
                                : "border-[#dfd5c8] bg-white text-[#5c5146]"
                            }`}
                          >
                            {cols}열
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-2 rounded-xl bg-[#faf6f0] p-3">
                  <label className="block font-semibold text-[#4d4238]">사진 추가</label>
                  <input
                    type="text"
                    value={photoCaption}
                    onChange={(e) => setPhotoCaption(e.target.value)}
                    placeholder="사진 설명(선택, 예: 제주도 스냅)"
                    className="w-full rounded-lg border border-[#dfd5c8] bg-white px-3 py-2 text-xs"
                  />
                  <label className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#7c634d] py-2.5 text-xs font-medium text-white hover:bg-[#69523f]">
                    <Upload className="h-3.5 w-3.5" />
                    <span>{uploadingPhoto ? "업로드 중..." : "이미지 파일 선택하여 올리기"}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      disabled={uploadingPhoto}
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="space-y-2">
                  <p className="font-semibold text-[#4d4238]">
                    등록된 사진 ({currentCfg.photos.length}장)
                  </p>
                  {currentCfg.photos.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-[#dfd5c8] py-6 text-center text-[#8a7b6c]">
                      등록된 사진이 없습니다.
                    </p>
                  ) : (
                    currentCfg.photos.map((p, idx) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-2.5 rounded-xl border border-[#e5dbcd] p-2"
                      >
                        <div className="flex items-center gap-2.5">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={p.url}
                            alt={p.caption || "사진"}
                            className="h-12 w-12 rounded-lg object-cover"
                          />
                          <div>
                            <p className="font-medium text-[#2f2a25]">
                              {idx + 1}번 {p.caption ? `· ${p.caption}` : ""}
                            </p>
                            {currentCfg.mode === "single" && idx > 0 && (
                              <p className="text-[10px] text-[#8a7b6c]">
                                (한 장만 모드에서는 1번만 노출)
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => handleMovePhoto(activePhotoSlot, idx, -1)}
                            className="rounded p-1 text-[#6b5e51] hover:bg-stone-100 disabled:opacity-30"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === currentCfg.photos.length - 1}
                            onClick={() => handleMovePhoto(activePhotoSlot, idx, 1)}
                            className="rounded p-1 text-[#6b5e51] hover:bg-stone-100 disabled:opacity-30"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeletePhoto(activePhotoSlot, p.id)}
                            className="rounded p-1 text-red-500 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })()}
        </section>
      )}

      {/* Tab 4: Wedding Settings */}
      {tab === "settings" && settings && (
        <section className="px-5 pt-5">
          <form
            onSubmit={handleSaveSettings}
            className="space-y-4 rounded-2xl border border-[#e5dbcd] bg-white p-5 text-xs"
          >
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[#6b5e51]">신랑 성함</label>
                <input
                  type="text"
                  value={settings.groomName}
                  onChange={(e) => setSettings({ ...settings, groomName: e.target.value })}
                  className="w-full rounded-lg border border-[#dfd5c8] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-[#6b5e51]">신부 성함</label>
                <input
                  type="text"
                  value={settings.brideName}
                  onChange={(e) => setSettings({ ...settings, brideName: e.target.value })}
                  className="w-full rounded-lg border border-[#dfd5c8] px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[#6b5e51]">신랑 아버지</label>
                <input
                  type="text"
                  value={settings.groomFather}
                  onChange={(e) => setSettings({ ...settings, groomFather: e.target.value })}
                  className="w-full rounded-lg border border-[#dfd5c8] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-[#6b5e51]">신랑 어머니</label>
                <input
                  type="text"
                  value={settings.groomMother}
                  onChange={(e) => setSettings({ ...settings, groomMother: e.target.value })}
                  className="w-full rounded-lg border border-[#dfd5c8] px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[#6b5e51]">신부 아버지</label>
                <input
                  type="text"
                  value={settings.brideFather}
                  onChange={(e) => setSettings({ ...settings, brideFather: e.target.value })}
                  className="w-full rounded-lg border border-[#dfd5c8] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-[#6b5e51]">신부 어머니</label>
                <input
                  type="text"
                  value={settings.brideMother}
                  onChange={(e) => setSettings({ ...settings, brideMother: e.target.value })}
                  className="w-full rounded-lg border border-[#dfd5c8] px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block font-semibold text-[#6b5e51]">
                  결혼식 날짜 (2일전 취소기준)
                </label>
                <input
                  type="date"
                  value={settings.weddingDate}
                  onChange={(e) => setSettings({ ...settings, weddingDate: e.target.value })}
                  className="w-full rounded-lg border border-[#dfd5c8] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-[#6b5e51]">예식 시간</label>
                <input
                  type="time"
                  value={settings.weddingTime}
                  onChange={(e) => setSettings({ ...settings, weddingTime: e.target.value })}
                  className="w-full rounded-lg border border-[#dfd5c8] px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[#6b5e51]">예식장명 (목적지 B)</label>
                <input
                  type="text"
                  value={settings.venueName}
                  onChange={(e) => setSettings({ ...settings, venueName: e.target.value })}
                  className="w-full rounded-lg border border-[#dfd5c8] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-[#6b5e51]">홀 정보</label>
                <input
                  type="text"
                  value={settings.venueHall}
                  onChange={(e) => setSettings({ ...settings, venueHall: e.target.value })}
                  className="w-full rounded-lg border border-[#dfd5c8] px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[#6b5e51]">예식장 주소</label>
              <input
                type="text"
                value={settings.venueAddress}
                onChange={(e) => setSettings({ ...settings, venueAddress: e.target.value })}
                className="w-full rounded-lg border border-[#dfd5c8] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-[#6b5e51]">초대 문구</label>
              <textarea
                rows={4}
                value={settings.greetingMessage}
                onChange={(e) => setSettings({ ...settings, greetingMessage: e.target.value })}
                className="w-full rounded-lg border border-[#dfd5c8] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-[#6b5e51]">관리자 비밀번호</label>
              {passcodeManagedByEnv ? (
                <div className="rounded-lg border border-[#dfd5c8] bg-[#f8f5f0] px-3 py-2.5 text-xs text-[#6b5e51]">
                  관리자 비밀번호는 서버의 <code>.env</code> (<code>ADMIN_PASSCODE</code>)에서 관리 중입니다.
                </div>
              ) : (
                <input
                  type="password"
                  value={newPasscode}
                  onChange={(e) => setNewPasscode(e.target.value)}
                  placeholder="변경 시에만 입력 (4자 이상)"
                  className="w-full rounded-lg border border-[#dfd5c8] px-3 py-2 text-sm"
                />
              )}
            </div>

            {saveNotice && (
              <div className="flex items-center gap-1.5 text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                <span>{saveNotice}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full rounded-xl bg-[#7c634d] py-3 text-sm font-medium text-white hover:bg-[#69523f]"
            >
              설정 저장하기
            </button>
          </form>
        </section>
      )}

      {/* Location Add/Edit Modal */}
      {showLocModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#ece4d8] pb-3">
              <h2 className="font-serif text-base font-medium text-[#2f2a25]">
                {editingLocId ? "탑승장소 수정" : "새 탑승장소 추가"}
              </h2>
              <button
                type="button"
                onClick={() => setShowLocModal(false)}
                className="rounded-lg p-1 text-[#7c6e60] hover:bg-stone-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveLoc} className="mt-4 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-[#6b5e51]">출발지점명 (A) *</label>
                  <input
                    type="text"
                    required
                    value={locForm.name}
                    onChange={(e) => setLocForm({ ...locForm, name: e.target.value })}
                    placeholder="예: OO역 광장"
                    className="w-full rounded-lg border border-[#dfd5c8] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[#6b5e51]">권역</label>
                  <input
                    type="text"
                    value={locForm.region}
                    onChange={(e) => setLocForm({ ...locForm, region: e.target.value })}
                    placeholder="예: 권역명"
                    className="w-full rounded-lg border border-[#dfd5c8] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[#6b5e51]">상세 탑승 위치 *</label>
                <input
                  type="text"
                  required
                  value={locForm.boardingPoint}
                  onChange={(e) => setLocForm({ ...locForm, boardingPoint: e.target.value })}
                  placeholder="예: OO역 대형버스 승강장"
                  className="w-full rounded-lg border border-[#dfd5c8] px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-[#6b5e51]">가는 편 출발 (A→B) *</label>
                  <input
                    type="time"
                    required
                    value={locForm.departureTimeToVenue}
                    onChange={(e) =>
                      setLocForm({ ...locForm, departureTimeToVenue: e.target.value })
                    }
                    className="w-full rounded-lg border border-[#dfd5c8] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[#6b5e51]">오는 편 출발 (B→A) *</label>
                  <input
                    type="time"
                    required
                    value={locForm.departureTimeFromVenue}
                    onChange={(e) =>
                      setLocForm({ ...locForm, departureTimeFromVenue: e.target.value })
                    }
                    className="w-full rounded-lg border border-[#dfd5c8] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-[#6b5e51]">버스 정원 (명)</label>
                  <input
                    type="number"
                    min={1}
                    max={200}
                    value={locForm.capacity}
                    onChange={(e) => setLocForm({ ...locForm, capacity: Number(e.target.value) })}
                    className="w-full rounded-lg border border-[#dfd5c8] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[#6b5e51]">안내사항 (선택)</label>
                  <input
                    type="text"
                    value={locForm.notes}
                    onChange={(e) => setLocForm({ ...locForm, notes: e.target.value })}
                    placeholder="예: 15분 전 도착"
                    className="w-full rounded-lg border border-[#dfd5c8] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowLocModal(false)}
                  className="flex-1 rounded-xl border border-[#dfd5c8] py-2.5 text-xs font-medium text-[#5c5146]"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="flex-1 rounded-xl bg-[#7c634d] py-2.5 text-xs font-medium text-white hover:bg-[#69523f]"
                >
                  저장하기
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
