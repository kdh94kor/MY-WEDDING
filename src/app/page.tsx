import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { Bus, Calendar, Heart, MapPin, Search, ShieldCheck } from "lucide-react";
import { readDb } from "@/lib/db";
import { canCancelReservation, formatKoreanDate } from "@/lib/date";
import { CopyAddressButton } from "@/components/CopyAddressButton";
import { MapLinks } from "@/components/MapLinks";
import { PhotoViewer } from "@/components/PhotoViewer";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const db = readDb();
  const { settings } = db;
  const title = `${settings.groomName} ♥ ${settings.brideName} 결혼식에 초대합니다`;
  const description = `${formatKoreanDate(settings.weddingDate)} ${settings.weddingTime} · ${settings.venueName} ${settings.venueHall}`;

  const rawImage = settings.ogImageUrl || settings.photoSections?.hero?.photos[0]?.url;
  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host");
  const proto = h.get("x-forwarded-proto") || "https";
  const absoluteOgImage = rawImage
    ? rawImage.startsWith("http")
      ? rawImage
      : host
      ? `${proto}://${host}${rawImage}`
      : rawImage
    : undefined;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      images: absoluteOgImage ? [{ url: absoluteOgImage }] : [],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: absoluteOgImage ? [absoluteOgImage] : [],
    },
  };
}

export default function HomePage() {
  const db = readDb();
  const { settings, locations } = db;
  const activeLocations = locations.filter((l) => l.isActive);
  const { daysUntilWedding } = canCancelReservation(settings.weddingDate);

  const dDayLabel =
    daysUntilWedding > 0
      ? `D-${daysUntilWedding}`
      : daysUntilWedding === 0
      ? "D-DAY"
      : `D+${Math.abs(daysUntilWedding)}`;

  return (
    <main className="mx-auto min-h-screen max-w-md bg-[#fcfaf7] shadow-[0_0_40px_rgba(47,42,37,0.06)]">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-[#ece4d8] px-6 pb-12 pt-14 text-center">
        <p className="text-[11px] font-medium tracking-[0.28em] text-[#9b8976] uppercase">
          Wedding Invitation
        </p>

        <div className="mt-8 flex items-center justify-center gap-4 font-serif text-2xl font-medium tracking-wide text-[#2f2a25]">
          <span>{settings.groomName}</span>
          <Heart className="h-4 w-4 fill-[#c89d8c] text-[#c89d8c]" />
          <span>{settings.brideName}</span>
        </div>

        {settings.photoSections?.hero?.enabled &&
          settings.photoSections.hero.photos.length > 0 && (
            <div className="mx-auto mt-7 max-w-[320px]">
              <PhotoViewer
                config={settings.photoSections.hero}
                roundedClass="rounded-t-full rounded-b-2xl"
              />
            </div>
          )}

        <div className="mx-auto my-8 flex h-56 w-full max-w-[280px] flex-col items-center justify-center rounded-t-full border border-[#e3d9cc] bg-gradient-to-b from-[#f3ece2] to-[#faf6f0] p-6">
          <span className="rounded-full bg-white/80 px-3 py-1 text-xs font-medium tracking-wider text-[#8c7864]">
            {dDayLabel}
          </span>
          <p className="mt-4 font-serif text-lg font-medium text-[#3b332b]">
            {formatKoreanDate(settings.weddingDate)}
          </p>
          <p className="mt-1 text-sm text-[#706356]">{settings.weddingTime}</p>
          <div className="my-4 h-px w-10 bg-[#d5c8b8]" />
          <p className="text-sm font-medium text-[#3b332b]">{settings.venueName}</p>
          <p className="mt-0.5 text-xs text-[#706356]">{settings.venueHall}</p>
        </div>
      </section>

      {/* Greeting Section */}
      <section className="border-b border-[#ece4d8] px-7 py-12 text-center">
        <p className="text-[11px] tracking-[0.2em] text-[#9b8976] uppercase">Invitation</p>
        <h2 className="mt-2 font-serif text-lg font-medium text-[#2f2a25]">
          {settings.greetingTitle}
        </h2>
        <p className="mt-6 whitespace-pre-line text-sm leading-7 text-[#574d43]">
          {settings.greetingMessage}
        </p>

        <div className="mt-8 space-y-2 rounded-2xl bg-[#f5efe6]/70 px-5 py-4 text-sm text-[#473e35]">
          <p>
            <span className="font-medium">{settings.groomFather}</span> ·{" "}
            <span className="font-medium">{settings.groomMother}</span>
            <span className="mx-1.5 text-xs text-[#8a7b6c]">의 아들</span>
            <span className="font-semibold">{settings.groomName}</span>
          </p>
          <p>
            <span className="font-medium">{settings.brideFather}</span> ·{" "}
            <span className="font-medium">{settings.brideMother}</span>
            <span className="mx-1.5 text-xs text-[#8a7b6c]">의 딸</span>
            <span className="font-semibold">{settings.brideName}</span>
          </p>
        </div>

        {settings.photoSections?.greeting?.enabled &&
          settings.photoSections.greeting.photos.length > 0 && (
            <div className="mt-7">
              <PhotoViewer config={settings.photoSections.greeting} />
            </div>
          )}
      </section>

      {/* Gallery Section (rendered when photos exist & enabled) */}
      {settings.photoSections?.gallery?.enabled &&
        settings.photoSections.gallery.photos.length > 0 && (
          <section className="border-b border-[#ece4d8] px-6 py-11 text-center">
            <p className="text-[11px] tracking-[0.2em] text-[#9b8976] uppercase">Gallery</p>
            <h2 className="mt-1 font-serif text-lg font-medium text-[#2f2a25]">우리의 순간</h2>
            <div className="mt-5">
              <PhotoViewer config={settings.photoSections.gallery} />
            </div>
          </section>
        )}

      {/* Shuttle Bus CTA Section */}
      <section className="border-b border-[#ece4d8] bg-[#f7f2ea] px-6 py-11">
        <div className="text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#8c735b] text-white">
            <Bus className="h-5 w-5" />
          </div>
          <p className="mt-3 text-[11px] tracking-[0.2em] text-[#9b8976] uppercase">
            Shuttle Bus
          </p>
          <h2 className="mt-1 font-serif text-lg font-medium text-[#2f2a25]">
            지방 하객 셔틀버스 안내
          </h2>
          <p className="mt-2 text-xs leading-5 text-[#6b5e51]">
            지방에서 오시는 하객분들을 위해 왕복 전세버스를 운행합니다.
            <br />
            왕복 또는 편도(가는 편 / 오는 편) 선택 신청이 가능합니다.
          </p>
        </div>

        {activeLocations.length > 0 && (
          <div className="mt-5 space-y-2">
            {activeLocations.map((loc) => (
              <div
                key={loc.id}
                className="flex items-center justify-between rounded-xl border border-[#e5dbcd] bg-white px-4 py-3 text-left"
              >
                <div>
                  <p className="text-sm font-medium text-[#2f2a25]">{loc.name}</p>
                  <p className="text-[11px] text-[#7c6e60]">{loc.boardingPoint}</p>
                </div>
                <div className="text-right text-[11px] text-[#6b5e51]">
                  <p>
                    가는편 <span className="font-semibold text-[#2f2a25]">{loc.departureTimeToVenue}</span>
                  </p>
                  <p>
                    오는편 <span className="font-semibold text-[#2f2a25]">{loc.departureTimeFromVenue}</span>
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-6 flex flex-col gap-2.5">
          <Link
            href="/shuttle"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#7c634d] px-5 py-3.5 text-sm font-medium text-white shadow-sm transition hover:bg-[#69523f]"
          >
            <Bus className="h-4 w-4" />
            <span>셔틀버스 신청하기</span>
          </Link>
          <Link
            href="/shuttle?tab=lookup"
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#d6c9b8] bg-white px-5 py-3 text-sm font-medium text-[#4d4238] transition hover:bg-[#faf6f0]"
          >
            <Search className="h-4 w-4" />
            <span>신청 내역 조회 / 취소</span>
          </Link>
        </div>
      </section>

      {/* Location & Map Info */}
      <section className="border-b border-[#ece4d8] px-6 py-11 text-center">
        <p className="text-[11px] tracking-[0.2em] text-[#9b8976] uppercase">Location</p>
        <h2 className="mt-1 font-serif text-lg font-medium text-[#2f2a25]">오시는 길</h2>

        <div className="mt-5 rounded-2xl border border-[#e7ddd0] bg-white p-5">
          <div className="flex items-center justify-center gap-1.5 text-sm font-semibold text-[#2f2a25]">
            <MapPin className="h-4 w-4 text-[#8c735b]" />
            <span>
              {settings.venueName} {settings.venueHall}
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[#6b5e51]">{settings.venueAddress}</p>
          <div className="mt-3 flex items-center justify-center gap-2 text-xs text-[#8a7b6c]">
            <Calendar className="h-3.5 w-3.5" />
            <span>
              {formatKoreanDate(settings.weddingDate)} {settings.weddingTime}
            </span>
          </div>
          <div className="mt-4 flex flex-col items-center gap-2.5">
            <CopyAddressButton address={settings.venueAddress} />
            <MapLinks query={settings.venueAddress || settings.venueName} />
          </div>
        </div>

        {settings.photoSections?.venue?.enabled &&
          settings.photoSections.venue.photos.length > 0 && (
            <div className="mt-5">
              <PhotoViewer config={settings.photoSections.venue} />
            </div>
          )}
      </section>

      {/* Footer */}
      <footer className="px-6 py-8 text-center text-xs text-[#9b8976]">
        <p>
          {settings.groomName} ♥ {settings.brideName}
        </p>
        <div className="mt-4">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1 text-[11px] text-[#a79888] underline-offset-4 hover:text-[#6b5e51] hover:underline"
          >
            <ShieldCheck className="h-3 w-3" />
            <span>관리자 페이지</span>
          </Link>
        </div>
      </footer>
    </main>
  );
}
