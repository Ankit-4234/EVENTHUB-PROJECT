import { useState } from "react";
import { todayISO, isHttpUrl, DEFAULT_IMAGE, CURRENCY } from "../utils/format";
import { fileToDataUrl, MAX_QR_CHARS } from "../utils/image";
import Icon from "./Icon";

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
    if (!form.date) return setError("Please pick the event date.");
    if (!form.time) return setError("Please set the start time.");
    if (!allowPastDate && form.date < todayISO()) {
      return setError("The event date can't be in the past.");
    }
    const endDate = form.endDate || form.date;
    if (endDate < form.date) {
      return setError("The end date can't be before the start date.");
    }
    if (endDate === form.date && form.endTime && form.endTime <= form.time) {
      return setError("The end time must be after the start time.");
    }
    if (form.locationUrl.trim() && !isHttpUrl(form.locationUrl.trim())) {
      return setError("The location link must start with http:// or https://");
    }
    if (form.image.trim() && !isHttpUrl(form.image.trim())) {
      return setError("The cover image link must start with http:// or https://");
    }
    if (isPaid && !qr) {
      return setError("Paid events need a payment QR image. Please add yours.");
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
      setError(err.response?.data?.message || "Something went wrong. Try again.");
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
        <label htmlFor="title">Event name</label>
        <input
          id="title"
          placeholder="e.g. Kathmandu React Meetup"
          maxLength={100}
          value={form.title}
          onChange={set("title")}
          required
        />
      </div>

      <div className="field">
        <label htmlFor="description">About this event</label>
        <textarea
          id="description"
          placeholder="What is this event about? Who is it for? What should people bring?"
          maxLength={2000}
          value={form.description}
          onChange={set("description")}
          required
        />
        <span className="hint">{form.description.length}/2000 characters</span>
      </div>

      <div className="field">
        <label htmlFor="category">Category</label>
        <select id="category" value={form.category} onChange={set("category")}>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <h3 className="form-section">When</h3>
      <div className="form-row">
        <div className="field">
          <label htmlFor="date">Start date</label>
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
          <label htmlFor="time">Start time</label>
          <input
            id="time"
            type="time"
            value={form.time}
            onChange={set("time")}
            required
          />
        </div>
      </div>
      <div className="form-row">
        <div className="field">
          <label htmlFor="endDate">End date</label>
          <input
            id="endDate"
            type="date"
            min={form.date || undefined}
            value={form.endDate}
            onChange={setEndDate}
          />
          <span className="hint">Same as the start date for a one-day event.</span>
        </div>
        <div className="field">
          <label htmlFor="endTime">
            End time <span className="optional">(optional)</span>
          </label>
          <input
            id="endTime"
            type="time"
            value={form.endTime}
            onChange={set("endTime")}
          />
        </div>
      </div>

      <h3 className="form-section">Where</h3>
      <div className="field">
        <label htmlFor="location">Location</label>
        <input
          id="location"
          placeholder="e.g. Patan Dhoka, Lalitpur or Online"
          maxLength={200}
          value={form.location}
          onChange={set("location")}
          required
        />
      </div>
      <div className="field">
        <label htmlFor="locationUrl">
          Location link <span className="optional">(optional)</span>
        </label>
        <input
          id="locationUrl"
          type="url"
          placeholder="https://maps.google.com/... or a Zoom / Meet link"
          value={form.locationUrl}
          onChange={set("locationUrl")}
        />
        <span className="hint">
          A map pin or a virtual meeting link. Shown as a button on the event page.
        </span>
      </div>

      <h3 className="form-section">Tickets</h3>
      <div className="form-row">
        <div className="field">
          <label htmlFor="ticketPrice">Ticket price ({CURRENCY.trim()})</label>
          <input
            id="ticketPrice"
            type="number"
            min="0"
            value={form.ticketPrice}
            onChange={set("ticketPrice")}
          />
          <span className="hint">0 = free. Free tickets are given instantly.</span>
        </div>
        <div className="field">
          <label htmlFor="capacity">Tickets available</label>
          <input
            id="capacity"
            type="number"
            min="0"
            value={form.capacity}
            onChange={set("capacity")}
          />
          <span className="hint">0 = unlimited. One ticket per person.</span>
        </div>
      </div>

      {isPaid && (
        <div className="payment-setup">
          <p className="payment-title">
            <Icon name="card" size={18} /> How attendees pay you
          </p>
          <p className="hint">
            Attendees scan your QR, pay, then upload a screenshot. You check
            the payment and accept or reject each request from your dashboard.
          </p>
          <div className="field">
            <label htmlFor="paymentQr">Payment QR image (required)</label>
            <input
              id="paymentQr"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={onQrFile}
            />
            <span className="hint">
              Your eSewa, Khalti, bank or other payment QR. PNG or JPG.
            </span>
            {qr && <img className="qr-preview" src={qr} alt="Your payment QR" />}
          </div>
          <div className="field">
            <label htmlFor="paymentNote">
              Payment instructions <span className="optional">(optional)</span>
            </label>
            <textarea
              id="paymentNote"
              className="short"
              maxLength={300}
              placeholder="e.g. eSewa ID 98XXXXXXXX (Ankit Wosti). Write your name in the remarks."
              value={form.paymentNote}
              onChange={set("paymentNote")}
            />
          </div>
        </div>
      )}

      <h3 className="form-section">Cover photo</h3>
      <div className="field">
        <label htmlFor="image">
          Image link <span className="optional">(optional)</span>
        </label>
        <input
          id="image"
          type="url"
          placeholder="https://example.com/banner.jpg"
          value={form.image}
          onChange={(e) => {
            setImageBroken(false);
            set("image")(e);
          }}
        />
        <span className="hint">
          Leave empty to use the default "You are invited" cover.
        </span>
        <img
          className="image-preview"
          src={previewSrc}
          alt="Cover preview"
          onError={() => setImageBroken(true)}
        />
        {form.image && imageBroken && (
          <span className="hint warn">
            Couldn't load that image. Check the link.
          </span>
        )}
      </div>

      <button className="btn-accent" type="submit" disabled={saving}>
        {saving ? "Saving..." : submitLabel}
      </button>
    </form>
  );
};
export default EventForm;
