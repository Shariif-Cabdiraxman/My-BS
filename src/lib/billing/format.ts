import { format } from "date-fns";

export function formatMoney(cents: number, currency = "USD") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

export function formatCompactMoney(cents: number, currency = "USD") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(cents / 100);
}

export function formatDate(isoOrDate: string) {
  try {
    const d = isoOrDate.length === 10 ? new Date(`${isoOrDate}T00:00:00`) : new Date(isoOrDate);
    if (Number.isNaN(d.getTime())) return isoOrDate;
    return format(d, "MMM d, yyyy");
  } catch {
    return isoOrDate;
  }
}

export function formatDateTime(iso: string) {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return format(d, "MMM d, yyyy · h:mm a");
  } catch {
    return iso;
  }
}

export function getInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export function downloadTextFile(filename: string, content: string, mime = "text/csv;charset=utf-8;") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export const LEGAL_STORAGE_KEY = "greenfield-billing-legal-consent-v1";

export interface LegalConsentState {
  termsAccepted: boolean;
  privacyAccepted: boolean;
  prototypeNoticeAccepted: boolean;
  acceptedAt: string | null;
  highContrast: boolean;
  feedbackLog: Array<{ id: string; message: string; createdAt: string }>;
}

export function readLegalConsent(): LegalConsentState {
  if (typeof window === "undefined") {
    return {
      termsAccepted: false,
      privacyAccepted: false,
      prototypeNoticeAccepted: false,
      acceptedAt: null,
      highContrast: false,
      feedbackLog: [],
    };
  }
  try {
    const raw = window.localStorage.getItem(LEGAL_STORAGE_KEY);
    if (!raw) throw new Error("empty");
    const parsed = JSON.parse(raw) as Partial<LegalConsentState>;
    return {
      termsAccepted: Boolean(parsed.termsAccepted),
      privacyAccepted: Boolean(parsed.privacyAccepted),
      prototypeNoticeAccepted: Boolean(parsed.prototypeNoticeAccepted),
      acceptedAt: typeof parsed.acceptedAt === "string" ? parsed.acceptedAt : null,
      highContrast: Boolean(parsed.highContrast),
      feedbackLog: Array.isArray(parsed.feedbackLog) ? parsed.feedbackLog : [],
    };
  } catch {
    return {
      termsAccepted: false,
      privacyAccepted: false,
      prototypeNoticeAccepted: false,
      acceptedAt: null,
      highContrast: false,
      feedbackLog: [],
    };
  }
}

export function saveLegalConsent(consent: LegalConsentState) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LEGAL_STORAGE_KEY, JSON.stringify(consent));
  } catch {
    // Ignore storage quota errors
  }
}
