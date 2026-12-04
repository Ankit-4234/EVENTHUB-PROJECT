// Event dates are stored as UTC midnight, so always read them back in UTC.
// Otherwise people west of UTC would see the day before.

export const formatDate = (iso) =>
  new Date(iso).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });

export const getMonthDay = (iso) => {
  const d = new Date(iso);
  return {
    month: d
      .toLocaleString("en-US", { month: "short", timeZone: "UTC" })
      .toUpperCase(),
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
  Number(price) > 0 ? `${CURRENCY}${Number(price)}` : "Free";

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
