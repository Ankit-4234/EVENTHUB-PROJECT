import { useState } from "react";
import { todayISO, isHttpUrl, DEFAULT_IMAGE, CURRENCY } from "../utils/format";
import { fileToDataUrl, MAX_QR_CHARS } from "../utils/image";
import Icon from "./Icon";
import { t } from "../utils/i18n";

export const categories = [
  "Music",
  "Sports",
  "Tech",
  "Education",
  "Community",
  "Food",
  "Other",
];

const emptyForm = {
  title: "",
  description: "",
  category: "Community",
  date: "",
  endDate: "",
  time: "",
  endTime: "",
  location: "",
  locationUrl: "",
  image: "",
  ticketPrice: 0,
  capacity: 0,
  paymentNote: "",
};

// Used by both CreateEvent and EditEvent so the two forms never drift apart.
// `initial.paymentQr` (edit page) is the QR image the event already has.
const EventForm = ({
  initial = emptyForm,
  onSubmit,
  submitLabel,
  allowPastDate = false,
}) => {
  const [form, setForm] = useState({ ...emptyForm, ...initial });
  // The end date follows the start date until the host picks their own.
  const [endTouched, setEndTouched] = useState(
    !!initial.endDate && initial.endDate !== initial.date,
  );
  const [qr, setQr] = useState(initial.paymentQr || "");
  const [qrChanged, setQrChanged] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [imageBroken, setImageBroken] = useState(false);

  const isPaid = Number(form.ticketPrice) > 0;
  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });
  // price and ticket count: digits only, at most 6 (up to 999999)
  const setDigits = (field) => (e) =>
    setForm({ ...form, [field]: e.target.value.replace(/\D/g, "").slice(0, 6) });

  const setStartDate = (e) => {
    const date = e.target.value;
    const keepEnd = endTouched && form.endDate && form.endDate >= date;
    setForm({ ...form, date, endDate: keepEnd ? form.endDate : date });
  };
  const setEndDate = (e) => {
    setEndTouched(true);
    setForm({ ...form, endDate: e.target.value });
  };
  const onQrFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // lets the same file be picked again
    if (!file) return;
    try {
      setError("");
      setQr(await fileToDataUrl(file, { maxDim: 700, maxChars: MAX_QR_CHARS }));
      setQrChanged(true);
    } catch (err) {
      setError(err.message);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.date) return setError(t("Please pick the event date."));
    if (!form.time) return setError(t("Please set the start time."));
    if (!allowPastDate && form.date < todayISO()) {
      return setError(t("The event date can't be in the past."));
    }
    const endDate = form.endDate || form.date;
    if (endDate < form.date) {
      return setError(t("The end date can't be before the start date."));
    }
    if (endDate === form.date && form.endTime && form.endTime <= form.time) {
      return setError(t("The end time must be after the start time."));
    }
    if (form.locationUrl.trim() && !isHttpUrl(form.locationUrl.trim())) {
      return setError(t("The location link must start with http:// or https://"));
    }
    if (form.image.trim() && !isHttpUrl(form.image.trim())) {
      return setError(t("The cover image link must start with http:// or https://"));
    }
    if (isPaid && !qr) {
      return setError(t("Paid events need a payment QR image. Please add yours."));
    }
    if (Number(form.ticketPrice) > 999999 || Number(form.capacity) > 999999) {
      return setError(t("Price and tickets can have at most 6 digits."));
    }
    setSaving(true);
    try {
      await onSubmit({
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category,
        date: form.date,
        endDate,
        time: form.time,
        endTime: form.endTime,
        location: form.location.trim(),
        locationUrl: form.locationUrl.trim(),
        image: form.image.trim(),
        ticketPrice: Number(form.ticketPrice) || 0,
        capacity: Number(form.capacity) || 0,
        paymentNote: isPaid ? form.paymentNote.trim() : "",
        // only send the QR when it is new or was changed
        ...(isPaid && qrChanged ? { paymentQr: qr } : {}),
      });
    } catch (err) {
      setError(err.response?.data?.message || t("Something went wrong. Try again."));
      setSaving(false);
    }
  };

  const previewSrc = form.image && !imageBroken ? form.image : DEFAULT_IMAGE;

  return (
    <form className="event-form" onSubmit={submit}>
      {error && (
        <p className="error-text" role="alert">
          {error}
        </p>
      )}

      <div className="field">
        <label htmlFor="title">{t("Event name")}</label>
        <input
          id="title"
          placeholder={t("e.g. Kathmandu React Meetup")}
          maxLength={100}
          value={form.title}
          onChange={set("title")}
          required
        />
      </div>

      <div className="field">
        <label htmlFor="description">{t("About this event")}</label>
        <textarea
          id="description"
          placeholder={t("What is this event about? Who is it for? What should people bring?")}
          maxLength={2000}
          value={form.description}
          onChange={set("description")}
          required
        />
        <span className="hint">{t("{count}/2000 characters", { count: form.description.length })}</span>
      </div>

      <div className="field">
        <label htmlFor="category">{t("Category")}</label>
        <select id="category" value={form.category} onChange={set("category")}>
          {categories.map((c) => (
            <option key={c} value={c}>
              {t(c)}
            </option>
          ))}
        </select>
      </div>

      <h3 className="form-section">{t("When")}</h3>
      <div className="form-row">
        <div className="field">
          <label htmlFor="date">{t("Start date")}</label>
          <input
            id="date"
            type="date"
            min={allowPastDate ? undefined : todayISO()}
            value={form.date}
            onChange={setStartDate}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="time">{t("Start time")}</label>
          <input
            id="time"
            type="time"
            value={form.time}
            onChange={set("time")}
            required
          />
          <span className="hint">{t("Example: 6:00 PM")}</span>
        </div>
      </div>
      <div className="form-row">
        <div className="field">
          <label htmlFor="endDate">{t("End date")}</label>
          <input
            id="endDate"
            type="date"
            min={form.date || undefined}
            value={form.endDate}
            onChange={setEndDate}
          />
          <span className="hint">{t("Same as the start date for a one-day event.")}</span>
        </div>
        <div className="field">
          <label htmlFor="endTime">
            {t("End time")} <span className="optional">{t("(optional)")}</span>
          </label>
          <input
            id="endTime"
            type="time"
            value={form.endTime}
            onChange={set("endTime")}
          />
          <span className="hint">{t("Optional, for example 9:00 PM")}</span>
        </div>
      </div>

      <h3 className="form-section">{t("Where")}</h3>
      <div className="field">
        <label htmlFor="location">{t("Location")}</label>
        <input
          id="location"
          placeholder={t("e.g. Patan Dhoka, Lalitpur or Online")}
          maxLength={200}
          value={form.location}
          onChange={set("location")}
          required
        />
      </div>
      <div className="field">
        <label htmlFor="locationUrl">
          {t("Location link")} <span className="optional">{t("(optional)")}</span>
        </label>
        <input
          id="locationUrl"
          type="url"
          placeholder={t("https://maps.google.com/... or a Zoom / Meet link")}
          value={form.locationUrl}
          onChange={set("locationUrl")}
        />
        <span className="hint">
          {t("A map pin or a virtual meeting link. Shown as a button on the event page.")}
        </span>
      </div>

      <h3 className="form-section">{t("Tickets")}</h3>
      <div className="form-row">
        <div className="field">
          <label htmlFor="ticketPrice">{t("Ticket price ({currency})", { currency: CURRENCY.trim() })}</label>
          <input
            id="ticketPrice"
            type="number"
            inputMode="numeric"
            min="0"
            max="999999"
            value={form.ticketPrice}
            onChange={setDigits("ticketPrice")}
          />
          <span className="hint">{t("0 = free. Free tickets are given instantly.")}</span>
        </div>
        <div className="field">
          <label htmlFor="capacity">{t("Tickets available")}</label>
          <input
            id="capacity"
            type="number"
            inputMode="numeric"
            min="0"
            max="999999"
            value={form.capacity}
            onChange={setDigits("capacity")}
          />
          <span className="hint">{t("0 = unlimited. One ticket per person.")}</span>
        </div>
      </div>

      {isPaid && (
        <div className="payment-setup">
          <p className="payment-title">
            <Icon name="card" size={18} /> {t("How attendees pay you")}
          </p>
          <p className="hint">
            {t("Attendees scan your QR, pay, then upload a screenshot. You check the payment and accept or reject each request from your dashboard.")}
          </p>
          <div className="field">
            <label htmlFor="paymentQr">{t("Payment QR image (required)")}</label>
            <input
              id="paymentQr"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={onQrFile}
            />
            <span className="hint">
              {t("Your eSewa, Khalti, bank or other payment QR. PNG or JPG.")}
            </span>
            {qr && <img className="qr-preview" src={qr} alt={t("Your payment QR")} />}
          </div>
          <div className="field">
            <label htmlFor="paymentNote">
              {t("Payment instructions")} <span className="optional">{t("(optional)")}</span>
            </label>
            <textarea
              id="paymentNote"
              className="short"
              maxLength={300}
              placeholder={t("e.g. eSewa ID 98XXXXXXXX (Ankit Wosti). Write your name in the remarks.")}
              value={form.paymentNote}
              onChange={set("paymentNote")}
            />
          </div>
        </div>
      )}

      <h3 className="form-section">{t("Cover photo")}</h3>
      <div className="field">
        <label htmlFor="image">
          {t("Image link")} <span className="optional">{t("(optional)")}</span>
        </label>
        <input
          id="image"
          type="url"
          placeholder={t("https://example.com/banner.jpg")}
          value={form.image}
          onChange={(e) => {
            setImageBroken(false);
            set("image")(e);
          }}
        />
        <span className="hint">
          {t("Leave empty to use the default \"You are invited\" cover.")}
        </span>
        <img
          className="image-preview"
          src={previewSrc}
          alt={t("Cover preview")}
          onError={() => setImageBroken(true)}
        />
        {form.image && imageBroken && (
          <span className="hint warn">
            {t("Couldn't load that image. Check the link.")}
          </span>
        )}
      </div>

      <button className="btn-accent" type="submit" disabled={saving}>
        {saving ? t("Saving...") : submitLabel}
      </button>
    </form>
  );
};
export default EventForm;
