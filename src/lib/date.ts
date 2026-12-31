/**
 * KST (Asia/Seoul) date utilities for 2-day-before cancellation rule and D-Day display.
 */

export function getKstTodayDateString(): string {
  const now = new Date();
  const kstFormatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return kstFormatter.format(now); // YYYY-MM-DD
}

export function parseDateOnly(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function formatDateOnly(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Returns the last date (inclusive, YYYY-MM-DD) on which cancellation is allowed:
 * weddingDate - 2 days.
 */
export function getCancelDeadlineDate(weddingDate: string): string {
  const wDate = parseDateOnly(weddingDate);
  wDate.setUTCDate(wDate.getUTCDate() - 2);
  return formatDateOnly(wDate);
}

/**
 * Checks if cancellation is allowed today (KST).
 * Allowed when today <= (weddingDate - 2 days).
 */
export function canCancelReservation(weddingDate: string, todayKst?: string): {
  allowed: boolean;
  deadlineDate: string;
  daysUntilWedding: number;
} {
  const today = todayKst ?? getKstTodayDateString();
  const deadlineDate = getCancelDeadlineDate(weddingDate);
  const diffMs = parseDateOnly(weddingDate).getTime() - parseDateOnly(today).getTime();
  const daysUntilWedding = Math.round(diffMs / (1000 * 60 * 60 * 24));
  return {
    allowed: today <= deadlineDate,
    deadlineDate,
    daysUntilWedding,
  };
}

export function formatKoreanDate(dateStr: string): string {
  if (!dateStr) return "";
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const weekdays = ["일", "월", "화", "수", "목", "금", "토"];
  const wd = weekdays[dt.getUTCDay()];
  return `${y}년 ${m}월 ${d}일 (${wd})`;
}

export function normalizePhone(phone: string): string {
  return phone.replace(/[^0-9]/g, "");
}

export function formatPhoneDisplay(phone: string): string {
  const digits = normalizePhone(phone);
  if (digits.length === 11) {
    return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`;
  }
  if (digits.length === 10) {
    return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  return phone;
}
