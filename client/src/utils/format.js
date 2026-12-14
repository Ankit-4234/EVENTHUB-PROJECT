import { t, dateLocale } from "./i18n";

// Event dates are stored as UTC midnight, so always read them back in UTC.
// Otherwise people west of UTC would see the day before.

export const formatDate = (iso) =>
  new Date(iso).toLocaleDateString(dateLocale(), {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });

export const getMonthDay = (iso) => {
  const d = new Date(iso);
  return {
    month: d.toLocaleString(dateLocale(), { month: "short", timeZone: "UTC" }),
    day: d.getUTCDate(),
  };
};

// "17:30" -> "5:30 PM". Old events saved as free text ("5 pm") pass through.
export const formatTime = (t) => {
  const match = /^(\d{1,2}):(\d{2})$/.exec(t || "");
  if (!match) return t || "";
  const h = Number(match[1]);
  const suffix = h >= 12 ? "PM" : "AM";
  return `${h % 12 || 12}:${match[2]} ${suffix}`;
};

// Turn old free-text times ("5:00 pm") into "17:00" for <input type="time">
export const toTimeInput = (t) => {
  if (/^\d{2}:\d{2}$/.test(t || "")) return t;
  const m = /^(\d{1,2})(?::(\d{2}))?\s*(am|pm)$/i.exec((t || "").trim());
  if (!m) return "";
  let h = Number(m[1]) % 12;
  if (m[3].toLowerCase() === "pm") h += 12;
  return `${String(h).padStart(2, "0")}:${m[2] || "00"}`;
};

// Today as YYYY-MM-DD in the user's own timezone (for the date picker's min)
export const todayISO = () => {
  const d = new Date();
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};

// ---------- tickets, links, default photo ----------

// Change this one line to switch currency everywhere (e.g. "$" or "NPR ").
export const CURRENCY = "Rs ";

export const DEFAULT_IMAGE = "/default-event.svg";

export const formatPrice = (price) =>
  Number(price) > 0 ? `${CURRENCY}${Number(price)}` : t("Free");

// "5:00 PM - 7:00 PM" (end time is optional)
export const formatTimeRange = (start, end) =>
  end ? `${formatTime(start)} - ${formatTime(end)}` : formatTime(start);

// Only http(s) links are ever rendered as clickable links
export const isHttpUrl = (value) => {
  try {
    const u = new URL(value);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
};

// capacity 0 = unlimited. Returns everything the UI needs about tickets.
export const ticketInfo = (event) => {
  const sold = event.ticketsSold || 0;
  const unlimited = !(event.capacity > 0);
  const left = unlimited ? null : Math.max(event.capacity - sold, 0);
  return { sold, unlimited, left, soldOut: !unlimited && left === 0 };
};

// ---------- calendar + CSV ----------

// Link that opens Google Calendar with this event pre-filled.
// Times are "floating" (no timezone), so they land at the event's local time.
export const googleCalendarUrl = (event) => {
  const pad = (n) => String(n).padStart(2, "0");
  const compact = (iso) => iso.slice(0, 10).replace(/-/g, "");
  const day = compact(event.date);
  const endDay = compact(event.endDate || event.date);
  const hhmmss = (t) => {
    const m = /^(\d{2}):(\d{2})$/.exec(toTimeInput(t) || "");
    return m ? `${m[1]}${m[2]}00` : "000000";
  };
  const start = hhmmss(event.time);
  let end = event.endTime && toTimeInput(event.endTime) ? hhmmss(event.endTime) : "";
  if (!end) {
    const hour = Number(start.slice(0, 2));
    // one-day event: assume 1 hour. multi-day: until the end of the last day
    end =
      endDay === day && hour < 23 ? `${pad(hour + 1)}${start.slice(2)}` : "235900";
  }
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: event.title,
    dates: `${day}T${start}/${endDay}T${end}`,
    details: (event.description || "").slice(0, 500),
    location: event.location || "",
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
};

// One CSV cell. Cells starting with = + - @ are prefixed with ' so Excel
// can't run them as formulas (CSV injection).
export const csvCell = (value) => {
  let text = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(text)) text = "'" + text;
  return `"${text.replace(/"/g, '""')}"`;
};

// "Sat, Dec 20, 2026" or, for multi-day events, "Sat, Dec 20, 2026 → Mon, Dec 22, 2026"
export const formatDateRange = (date, endDate) => {
  if (!endDate || endDate.slice(0, 10) === date.slice(0, 10)) return formatDate(date);
  return `${formatDate(date)} → ${formatDate(endDate)}`;
};

export const timeAgo = (iso) => {
  const seconds = Math.max(1, Math.floor((Date.now() - new Date(iso)) / 1000));
  if (seconds < 60) return t("just now");
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return t("{n} min ago", { n: minutes });
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return t("{n} h ago", { n: hours });
  const days = Math.floor(hours / 24);
  if (days < 7) return t("{n} d ago", { n: days });
  return new Date(iso).toLocaleDateString(dateLocale());
};

// Each category has its own flag colour. The colour is information: the same
// category looks the same on cards, filters and the event page.
const CATEGORY_COLORS = {
  Music: ["#E4382E", "#FFFFFF"],
  Sports: ["#1FA561", "#FFFFFF"],
  Tech: ["#2349C8", "#FFFFFF"],
  Education: ["#F7C52B", "#0E1B4D"],
  Food: ["#F28C28", "#0E1B4D"],
  Community: ["#0E9AA7", "#FFFFFF"],
  Other: ["#5B6490", "#FFFFFF"],
};
// Use as style={categoryStyle(event.category)}; CSS reads --cat and --cat-ink
export const categoryStyle = (category) => {
  const [bg, ink] = CATEGORY_COLORS[category] || CATEGORY_COLORS.Other;
  return { "--cat": bg, "--cat-ink": ink };
};

// "Today", "Tomorrow", "In 3 days" or "Happening now" for an upcoming event ("" if far away)
export const startsIn = (dateIso, endIso) => {
  const DAY = 86400000;
  const asDay = (iso) => Date.parse(iso.slice(0, 10) + "T00:00:00Z");
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const start = asDay(dateIso);
  const end = asDay(endIso || dateIso);
  if (today > end) return "";
  if (today > start) return t("Happening now"); // a multi-day event already under way
  const diff = Math.round((start - today) / DAY);
  if (diff === 0) return t("Today");
  if (diff === 1) return t("Tomorrow");
  if (diff <= 14) return t("In {n} days", { n: diff });
  return "";
};
