import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../utils/api";
import { useAuth } from "../context/AuthContext";
import CommentSection from "../components/CommentSection";
import { formatDate, formatTime } from "../utils/format";

const EventDetails = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [event, setEvent] = useState(null);
  const [msg, setMsg] = useState("");
  const [notFound, setNotFound] = useState(false);

  const load = async () => {
    try {
      const { data } = await api.get(`/events/${id}`);
      setEvent(data);
    } catch {
      setNotFound(true);
    }
  };
  useEffect(() => {
    load();
  }, [id]);

  if (notFound) return <p className="error-text page">Event not found.</p>;
  if (!event) return <p className="muted page">Loading...</p>;

  const isAttending =
    user && event.attendees.some((a) => a._id === user.id || a === user.id);
  const isOwner = user && event.organizer._id === user.id;
  const spotsLeft =
    event.capacity > 0 ? event.capacity - event.attendees.length : null;
  const isFull = spotsLeft !== null && spotsLeft <= 0;

  const handleRSVP = async () => {
    try {
      setMsg("");
      if (isAttending) {
        await api.delete(`/events/${id}/rsvp`);
      } else {
        await api.post(`/events/${id}/rsvp`);
      }
      load();
    } catch (err) {
      setMsg(err.response?.data?.message || "Something went wrong");
    }
  };
  const handleDelete = async () => {
    if (!confirm("Delete this event permanently?")) return;
    await api.delete(`/events/${id}`);
    navigate("/dashboard");
  };
  return (
    <div className="page details-page">
      <span className="ticket-category">{event.category}</span>
      <h1>{event.title}</h1>
      <div className="meta-row">
        <span className="meta-chip">📅 {formatDate(event.date)}</span>
        <span className="meta-chip">🕐 {formatTime(event.time)}</span>
        <span className="meta-chip">📍 {event.location}</span>
      </div>
      <p className="hosted-by">Hosted by {event.organizer.name}</p>
      {event.image && (
        <img src={event.image} alt={event.title} className="event-image" />
      )}
      <p className="event-description">{event.description}</p>
      {msg && <p className="error-text">{msg}</p>}
      <div className="details-action">
        {isOwner ? (
          <>
            <button
              className="btn-accent"
              onClick={() => navigate(`/edit/${id}`)}
            >
              Edit event
            </button>
            <button className="btn-ghost" onClick={handleDelete}>
              Delete
            </button>
          </>
        ) : user ? (
          <button
            className={isFull && !isAttending ? "btn-disabled" : "btn-accent"}
            disabled={isFull && !isAttending}
            onClick={handleRSVP}
          >
            {isAttending
              ? "Cancel RSVP"
              : isFull
                ? "Event full"
                : "RSVP to attend"}
          </button>
        ) : (
          <button className="btn-accent" onClick={() => navigate("/login")}>
            Log in to RSVP
          </button>
        )}
        <span className="muted">
          {spotsLeft === null
            ? "Open entry"
            : `${event.attendees.length}/${event.capacity} registered`}
        </span>
      </div>
      <CommentSection eventId={id} comments={event.comments} onUpdate={load} />
    </div>
  );
};
export default EventDetails;
