import { useState } from "react";
import { todayISO, isHttpUrl, DEFAULT_IMAGE, CURRENCY } from "../utils/format";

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
  time: "",
  endTime: "",
  location: "",
  locationUrl: "",
  image: "",
  ticketPrice: 0,
  capacity: 0,
};

// Used by both CreateEvent and EditEvent so the two forms never drift apart.
const EventForm = ({
  initial = emptyForm,
  onSubmit,
  submitLabel,
  allowPastDate = false,
}) => {
  const [form, setForm] = useState({ ...emptyForm, ...initial });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [imageBroken, setImageBroken] = useState(false);

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.date) return setError("Please pick the event date.");
    if (!form.time) return setError("Please set the start time.");
    if (!allowPastDate && form.date < todayISO()) {
      return setError("The event date can't be in the past.");
    }
    if (form.endTime && form.endTime <= form.time) {
      return setError("The end time must be after the start time.");
    }
    if (form.locationUrl.trim() && !isHttpUrl(form.locationUrl.trim())) {
      return setError("The location link must start with http:// or https://");
    }
    if (form.image.trim() && !isHttpUrl(form.image.trim())) {
      return setError("The cover image link must start with http:// or https://");
    }
    setSaving(true);
    try {
      await onSubmit({
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category,
        date: form.date,
        time: form.time,
        endTime: form.endTime,
        location: form.location.trim(),
        locationUrl: form.locationUrl.trim(),
        image: form.image.trim(),
        ticketPrice: Number(form.ticketPrice) || 0,
        capacity: Number(form.capacity) || 0,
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
          <label htmlFor="date">Date</label>
          <input
            id="date"
            type="date"
            min={allowPastDate ? undefined : todayISO()}
            value={form.date}
            onChange={set("date")}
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
          <span className="hint">
            0 = Free. Online payment isn't connected yet, so tickets are
            claimed free for now.
          </span>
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
          <span className="hint">0 = unlimited. Each person can hold one ticket.</span>
        </div>
      </div>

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
