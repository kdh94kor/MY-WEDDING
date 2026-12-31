"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  Bus,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Search,
  AlertCircle,
} from "lucide-react";
import { ShuttleLocation, ShuttleReservation, TripType, WeddingSettings } from "@/lib/types";
import { formatKoreanDate, formatPhoneDisplay } from "@/lib/date";
import { MapLinks } from "@/components/MapLinks";

export interface LocationWithCounts extends ShuttleLocation {
  toVenueCount: number;
  fromVenueCount: number;
}

interface ShuttleClientProps {
  settings: Omit<WeddingSettings, "adminPasscode">;
  initialLocations: LocationWithCounts[];
  initialTab: "apply" | "lookup";
  cancelPolicy: {
    allowed: boolean;
    deadlineDate: string;
    daysUntilWedding: number;
  };
}

const TRIP_TYPE_LABELS: Record<TripType, string> = {
  round_trip: "왕복 (가는 편 A→B + 오는 편 B→A)",
  one_way_to_venue: "편도 - 가는 편만 (출발지 A → 예식장 B)",
  one_way_from_venue: "편도 - 오는 편만 (예식장 B → 출발지 A)",
};

const TRIP_TYPE_SHORT: Record<TripType, string> = {
  round_trip: "왕복 (A↔B)",
  one_way_to_venue: "편도 (가는 편 A→B)",
  one_way_from_venue: "편도 (오는 편 B→A)",
};

export function ShuttleClient({
  settings,
  initialLocations,
  initialTab,
  cancelPolicy,
}: ShuttleClientProps) {
  const [tab, setTab] = useState<"apply" | "lookup">(initialTab);
  const [locations, setLocations] = useState<LocationWithCounts[]>(initialLocations);

  // Apply form state
  const [selectedLocationId, setSelectedLocationId] = useState<string>(
    initialLocations[0]?.id ?? ""
  );
  const [tripType, setTripType] = useState<TripType>("round_trip");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [passengerCount, setPassengerCount] = useState(1);
  const [memo, setMemo] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [applyError, setApplyError] = useState("");
  const [createdReservation, setCreatedReservation] = useState<ShuttleReservation | null>(null);

  // Lookup state
  const [lookupName, setLookupName] = useState("");
  const [lookupPhone, setLookupPhone] = useState("");
  const [searching, setSearching] = useState(false);
  const [lookupError, setLookupError] = useState("");
  const [results, setResults] = useState<ShuttleReservation[] | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const selectedLocation = locations.find((l) => l.id === selectedLocationId);

  const refreshLocations = async () => {
    const res = await fetch("/api/locations");
    if (res.ok) {
      const data = await res.json();
      setLocations(data.locations);
    }
  };

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    setApplyError("");
    setCreatedReservation(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          locationId: selectedLocationId,
          tripType,
          passengerCount,
          memo,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setApplyError(data.error || "신청 처리 중 오류가 발생했습니다.");
      } else {
        setCreatedReservation(data.reservation);
        setLookupName(name);
        setLookupPhone(phone);
        setMemo("");
        await refreshLocations();
      }
    } catch {
      setApplyError("네트워크 오류가 발생했습니다. 다시 시도해주세요.");
    } finally {
      setSubmitting(false);
    }
  };

  const performLookup = async (searchName: string, searchPhone: string) => {
    setLookupError("");
    setSearching(true);
    try {
      const params = new URLSearchParams({ name: searchName, phone: searchPhone });
      const res = await fetch(`/api/reservations?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        setLookupError(data.error || "조회에 실패했습니다.");
        setResults(null);
      } else {
        setResults(data.reservations);
      }
    } catch {
      setLookupError("네트워크 오류가 발생했습니다.");
    } finally {
      setSearching(false);
    }
  };

  const handleLookupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await performLookup(lookupName, lookupPhone);
  };

  const handleCancel = async (reservationId: string) => {
    if (!cancelPolicy.allowed) return;
    if (!confirm("셔틀버스 신청을 취소하시겠습니까?")) return;

    setCancellingId(reservationId);
    setLookupError("");
    try {
      const res = await fetch(`/api/reservations/${reservationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: lookupName, phone: lookupPhone }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLookupError(data.error || "취소 처리 중 오류가 발생했습니다.");
      } else {
        await performLookup(lookupName, lookupPhone);
        await refreshLocations();
      }
    } catch {
      setLookupError("네트워크 오류가 발생했습니다.");
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <main className="mx-auto min-h-screen max-w-md bg-[#fcfaf7] pb-16 shadow-[0_0_40px_rgba(47,42,37,0.06)]">
      {/* Header */}
      <header className="sticky top-0 z-10 border-b border-[#ece4d8] bg-[#fcfaf7]/95 px-5 py-4 backdrop-blur">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6b5e51] hover:text-[#2f2a25]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>청첩장으로</span>
          </Link>
          <span className="font-serif text-sm font-medium text-[#2f2a25]">셔틀버스 안내</span>
          <div className="w-16" />
        </div>
      </header>

      {/* Venue & Cancellation Policy Banner */}
      <section className="border-b border-[#ece4d8] bg-[#f5efe6]/70 px-5 py-4">
        <div className="flex items-start gap-2.5 text-xs text-[#4d4238]">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#8c735b]" />
          <div>
            <p className="font-semibold text-[#2f2a25]">
              목적지(B): {settings.venueName} {settings.venueHall}
            </p>
            <p className="mt-0.5 text-[#6b5e51]">
              {formatKoreanDate(settings.weddingDate)} {settings.weddingTime}
            </p>
            <div className="mt-2">
              <MapLinks query={settings.venueAddress || settings.venueName} compact />
            </div>
          </div>
        </div>
        <div className="mt-3 flex items-start gap-2 rounded-lg bg-white/80 px-3 py-2 text-[11px] text-[#6b5e51]">
          <Calendar className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8c735b]" />
          <span>
            신청 취소는 예식일 2일 전(<strong>{formatKoreanDate(cancelPolicy.deadlineDate)}</strong>)까지
            가능합니다.
          </span>
        </div>
      </section>

      {/* Tabs */}
      <div className="grid grid-cols-2 border-b border-[#ece4d8] bg-white">
        <button
          type="button"
          onClick={() => setTab("apply")}
          className={`flex items-center justify-center gap-1.5 py-3.5 text-sm font-medium transition ${
            tab === "apply"
              ? "border-b-2 border-[#7c634d] text-[#2f2a25]"
              : "text-[#9b8976] hover:text-[#5c5146]"
          }`}
        >
          <Bus className="h-4 w-4" />
          <span>셔틀버스 신청</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("lookup")}
          className={`flex items-center justify-center gap-1.5 py-3.5 text-sm font-medium transition ${
            tab === "lookup"
              ? "border-b-2 border-[#7c634d] text-[#2f2a25]"
              : "text-[#9b8976] hover:text-[#5c5146]"
          }`}
        >
          <Search className="h-4 w-4" />
          <span>신청 조회 / 취소</span>
        </button>
      </div>

      {tab === "apply" ? (
        <section className="px-5 pt-6">
          {createdReservation ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
              <h2 className="mt-3 font-serif text-lg font-medium text-[#2f2a25]">
                셔틀버스 신청이 완료되었습니다
              </h2>
              <div className="mt-4 space-y-1.5 rounded-xl bg-white p-4 text-left text-xs text-[#4d4238]">
                <p>
                  <span className="text-[#8a7b6c]">신청자:</span>{" "}
                  <strong>{createdReservation.name}</strong> ({formatPhoneDisplay(createdReservation.phone)})
                </p>
                <p>
                  <span className="text-[#8a7b6c]">탑승장소:</span>{" "}
                  <strong>{createdReservation.locationNameSnapshot}</strong>
                </p>
                <p>
                  <span className="text-[#8a7b6c]">이용구분:</span>{" "}
                  <strong>{TRIP_TYPE_SHORT[createdReservation.tripType]}</strong> ·{" "}
                  {createdReservation.passengerCount}명
                </p>
              </div>
              <div className="mt-5 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setTab("lookup");
                    performLookup(createdReservation.name, createdReservation.phone);
                  }}
                  className="w-full rounded-xl bg-[#7c634d] py-3 text-sm font-medium text-white hover:bg-[#69523f]"
                >
                  내 신청 내역 확인하기
                </button>
                <button
                  type="button"
                  onClick={() => setCreatedReservation(null)}
                  className="w-full rounded-xl border border-[#d6c9b8] bg-white py-2.5 text-xs font-medium text-[#5c5146]"
                >
                  추가 신청하기
                </button>
              </div>
            </div>
          ) : locations.length === 0 ? (
            <div className="rounded-2xl border border-[#e5dbcd] bg-white p-8 text-center text-sm text-[#7c6e60]">
              현재 운영 중인 셔틀버스 노선이 없습니다.
            </div>
          ) : (
            <form onSubmit={handleApply} className="space-y-6">
              {/* Step 1: Select Location */}
              <div>
                <label className="block text-xs font-semibold text-[#4d4238]">
                  1. 탑승장소 (출발지점 A) 선택
                </label>
                <div className="mt-2.5 space-y-2.5">
                  {locations.map((loc) => {
                    const isSelected = loc.id === selectedLocationId;
                    const remTo = Math.max(0, loc.capacity - loc.toVenueCount);
                    const remFrom = Math.max(0, loc.capacity - loc.fromVenueCount);
                    return (
                      <div
                        key={loc.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => setSelectedLocationId(loc.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setSelectedLocationId(loc.id);
                          }
                        }}
                        className={`w-full cursor-pointer rounded-xl border p-4 text-left transition ${
                          isSelected
                            ? "border-[#7c634d] bg-[#f8f3ec] ring-1 ring-[#7c634d]"
                            : "border-[#e5dbcd] bg-white hover:border-[#c8b9a6]"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold text-[#2f2a25]">{loc.name}</span>
                          <span className="rounded-full bg-[#efe7dc] px-2 py-0.5 text-[10px] font-medium text-[#6b5e51]">
                            {loc.region}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#6b5e51]">{loc.boardingPoint}</p>
                        <div className="mt-2">
                          <MapLinks query={`${loc.name} ${loc.boardingPoint}`} compact />
                        </div>
                        <div className="mt-3 grid grid-cols-2 gap-2 rounded-lg bg-white/80 p-2.5 text-[11px]">
                          <div>
                            <span className="text-[#8a7b6c]">가는 편 (A→B)</span>
                            <p className="font-semibold text-[#2f2a25]">
                              {loc.departureTimeToVenue} 출발
                            </p>
                            <p className="text-[10px] text-[#7c6e60]">잔여 {remTo}석</p>
                          </div>
                          <div>
                            <span className="text-[#8a7b6c]">오는 편 (B→A)</span>
                            <p className="font-semibold text-[#2f2a25]">
                              {loc.departureTimeFromVenue} 출발
                            </p>
                            <p className="text-[10px] text-[#7c6e60]">잔여 {remFrom}석</p>
                          </div>
                        </div>
                        {loc.notes && (
                          <p className="mt-2 text-[11px] text-[#8c735b]">※ {loc.notes}</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: Trip Type (왕복 / 편도) */}
              <div>
                <label className="block text-xs font-semibold text-[#4d4238]">
                  2. 탑승 구분 (왕복 / 편도)
                </label>
                <div className="mt-2.5 space-y-2">
                  {(["round_trip", "one_way_to_venue", "one_way_from_venue"] as TripType[]).map(
                    (type) => (
                      <label
                        key={type}
                        className={`flex cursor-pointer items-center justify-between rounded-xl border px-4 py-3 text-xs transition ${
                          tripType === type
                            ? "border-[#7c634d] bg-[#f8f3ec] font-medium text-[#2f2a25]"
                            : "border-[#e5dbcd] bg-white text-[#5c5146]"
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <input
                            type="radio"
                            name="tripType"
                            value={type}
                            checked={tripType === type}
                            onChange={() => setTripType(type)}
                            className="accent-[#7c634d]"
                          />
                          <span>{TRIP_TYPE_LABELS[type]}</span>
                        </div>
                        {type === "round_trip" ? (
                          <ArrowLeftRight className="h-3.5 w-3.5 text-[#8c735b]" />
                        ) : (
                          <ArrowRight className="h-3.5 w-3.5 text-[#8c735b]" />
                        )}
                      </label>
                    )
                  )}
                </div>
                {selectedLocation && (
                  <p className="mt-2 text-[11px] text-[#7c6e60]">
                    {tripType === "round_trip" &&
                      `선택 스케줄: ${selectedLocation.departureTimeToVenue} 출발 → ${selectedLocation.departureTimeFromVenue} 귀가`}
                    {tripType === "one_way_to_venue" &&
                      `선택 스케줄: ${selectedLocation.departureTimeToVenue} ${selectedLocation.name} 출발 → 예식장 도착`}
                    {tripType === "one_way_from_venue" &&
                      `선택 스케줄: ${selectedLocation.departureTimeFromVenue} 예식장 출발 → ${selectedLocation.name} 도착`}
                  </p>
                )}
              </div>

              {/* Step 3: Guest Info */}
              <div className="space-y-3.5 rounded-2xl border border-[#e5dbcd] bg-white p-4">
                <p className="text-xs font-semibold text-[#4d4238]">3. 신청자 정보</p>
                <div>
                  <label className="mb-1 block text-xs text-[#6b5e51]">성함 *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="홍길동"
                    className="w-full rounded-lg border border-[#dfd5c8] px-3.5 py-2.5 text-sm outline-none focus:border-[#7c634d]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#6b5e51]">연락처 *</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="010-1234-5678"
                    className="w-full rounded-lg border border-[#dfd5c8] px-3.5 py-2.5 text-sm outline-none focus:border-[#7c634d]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs text-[#6b5e51]">탑승 인원</label>
                    <select
                      value={passengerCount}
                      onChange={(e) => setPassengerCount(Number(e.target.value))}
                      className="w-full rounded-lg border border-[#dfd5c8] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#7c634d]"
                    >
                      {[1, 2, 3, 4, 5].map((n) => (
                        <option key={n} value={n}>
                          {n}명
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-[#6b5e51]">메모 (선택)</label>
                    <input
                      type="text"
                      value={memo}
                      onChange={(e) => setMemo(e.target.value)}
                      placeholder="신랑/신부 측 등"
                      className="w-full rounded-lg border border-[#dfd5c8] px-3 py-2.5 text-sm outline-none focus:border-[#7c634d]"
                    />
                  </div>
                </div>
              </div>

              {applyError && (
                <div className="flex items-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-xs text-red-700">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{applyError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-[#7c634d] py-3.5 text-sm font-medium text-white shadow-sm transition hover:bg-[#69523f] disabled:opacity-50"
              >
                {submitting ? "신청 중..." : "셔틀버스 신청하기"}
              </button>
            </form>
          )}
        </section>
      ) : (
        <section className="px-5 pt-6">
          <form
            onSubmit={handleLookupSubmit}
            className="space-y-3 rounded-2xl border border-[#e5dbcd] bg-white p-4"
          >
            <p className="text-xs font-semibold text-[#4d4238]">신청 시 입력한 정보로 조회</p>
            <div>
              <label className="mb-1 block text-xs text-[#6b5e51]">성함</label>
              <input
                type="text"
                required
                value={lookupName}
                onChange={(e) => setLookupName(e.target.value)}
                placeholder="홍길동"
                className="w-full rounded-lg border border-[#dfd5c8] px-3.5 py-2.5 text-sm outline-none focus:border-[#7c634d]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#6b5e51]">연락처</label>
              <input
                type="tel"
                required
                value={lookupPhone}
                onChange={(e) => setLookupPhone(e.target.value)}
                placeholder="010-1234-5678"
                className="w-full rounded-lg border border-[#dfd5c8] px-3.5 py-2.5 text-sm outline-none focus:border-[#7c634d]"
              />
            </div>
            <button
              type="submit"
              disabled={searching}
              className="w-full rounded-xl bg-[#7c634d] py-3 text-sm font-medium text-white transition hover:bg-[#69523f] disabled:opacity-50"
            >
              {searching ? "조회 중..." : "신청 내역 조회"}
            </button>
          </form>

          {lookupError && (
            <div className="mt-4 flex items-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-xs text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{lookupError}</span>
            </div>
          )}

          {results !== null && (
            <div className="mt-6 space-y-3">
              {results.length === 0 ? (
                <div className="rounded-2xl border border-[#e5dbcd] bg-white p-6 text-center text-xs text-[#7c6e60]">
                  입력하신 정보와 일치하는 신청 내역이 없습니다.
                </div>
              ) : (
                results.map((res) => {
                  const loc = locations.find((l) => l.id === res.locationId);
                  const isConfirmed = res.status === "confirmed";
                  return (
                    <div
                      key={res.id}
                      className="rounded-2xl border border-[#e5dbcd] bg-white p-4 shadow-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-[#2f2a25]">
                          {res.locationNameSnapshot}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                            isConfirmed
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-stone-100 text-stone-500"
                          }`}
                        >
                          {isConfirmed ? "신청완료" : "취소됨"}
                        </span>
                      </div>

                      <div className="mt-2.5 space-y-1 text-xs text-[#5c5146]">
                        <p>
                          구분: <strong>{TRIP_TYPE_SHORT[res.tripType]}</strong> · {res.passengerCount}명
                        </p>
                        {loc && (
                          <div className="flex items-center gap-1.5 text-[11px] text-[#7c6e60]">
                            <Clock className="h-3.5 w-3.5" />
                            <span>
                              {(res.tripType === "round_trip" || res.tripType === "one_way_to_venue") &&
                                `가는편 ${loc.departureTimeToVenue}`}
                              {res.tripType === "round_trip" && " / "}
                              {(res.tripType === "round_trip" ||
                                res.tripType === "one_way_from_venue") &&
                                `오는편 ${loc.departureTimeFromVenue}`}
                            </span>
                          </div>
                        )}
                        {res.memo && <p className="text-[11px] text-[#8a7b6c]">메모: {res.memo}</p>}
                      </div>

                      {isConfirmed && (
                        <div className="mt-4 border-t border-[#f0e9df] pt-3">
                          {cancelPolicy.allowed ? (
                            <button
                              type="button"
                              disabled={cancellingId === res.id}
                              onClick={() => handleCancel(res.id)}
                              className="w-full rounded-lg border border-red-200 bg-red-50/60 py-2 text-xs font-medium text-red-700 transition hover:bg-red-100 disabled:opacity-50"
                            >
                              {cancellingId === res.id ? "취소 처리 중..." : "신청 취소하기"}
                            </button>
                          ) : (
                            <p className="rounded-lg bg-stone-100 px-3 py-2 text-center text-[11px] text-stone-600">
                              취소 기한(예식일 2일 전: {cancelPolicy.deadlineDate})이 지나 취소가
                              불가합니다.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
