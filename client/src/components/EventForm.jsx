import { useState } from "react";
import { todayISO } from "../utils/format";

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
  location: "",
  image: "",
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
    setSaving(true);
    try {
      await onSubmit({
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category,
        date: form.date,
        time: form.time,
        location: form.location.trim(),
        image: form.image.trim(),
        capacity: Number(form.capacity) || 0,
      });
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong. Try again.");
      setSaving(false);
    }
  };

  return (
    <form className="event-form" onSubmit={submit}>
      {error && (
        <p className="error-text" role="alert">
          {error}
        </p>
      )}

      <div className="field">
        <label htmlFor="title">Event title</label>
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
        <label htmlFor="description">Description</label>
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

      <div className="form-row">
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
        <div className="field">
          <label htmlFor="capacity">Capacity</label>
          <input
            id="capacity"
            type="number"
            min="0"
            value={form.capacity}
            onChange={set("capacity")}
          />
          <span className="hint">Max attendees. Use 0 for unlimited.</span>
        </div>
      </div>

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
      </div>

      <div className="field">
        <label htmlFor="location">Location</label>
        <input
          id="location"
          placeholder="e.g. Patan Dhoka, Lalitpur or Online (Zoom)"
          value={form.location}
          onChange={set("location")}
          required
        />
      </div>

      <div className="field">
        <label htmlFor="image">
          Cover image URL <span className="optional">(optional)</span>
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
        <span className="hint">Paste a direct link to an image.</span>
        {form.image && !imageBroken && (
          <img
            className="image-preview"
            src={form.image}
            alt="Cover preview"
            onError={() => setImageBroken(true)}
          />
        )}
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
