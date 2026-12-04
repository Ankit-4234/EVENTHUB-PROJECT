import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../utils/api";
import { useAuth } from "../context/AuthContext";
import CommentSection from "../components/CommentSection";
import {
  formatDate,
  formatTimeRange,
  formatPrice,
  ticketInfo,
  isHttpUrl,
  DEFAULT_IMAGE,
} from "../utils/format";

const EventDetails = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [event, setEvent] = useState(null);
  const [guests, setGuests] = useState([]);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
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
    // Many people use the site at once, so refresh the ticket count
    // every 15 seconds while this tab is open.
    const timer = setInterval(() => {
      if (!document.hidden) load();
    }, 15000);
    return () => clearInterval(timer);
  }, [id]);

  const isOwner = !!(user && event && event.organizer?._id === user.id);

  useEffect(() => {
    if (!isOwner) return;
    api
      .get(`/events/${id}/guests`)
      .then(({ data }) => setGuests(data))
      .catch(() => {});
  }, [isOwner, id, event?.ticketsSold]);

  if (notFound) return <p className="error-text page">Event not found.</p>;
  if (!event) return <p className="muted page">Loading...</p>;

  const { sold, left, unlimited, soldOut } = ticketInfo(event);
  const hasTicket = !!event.myTicket;
  const percent = unlimited ? 0 : Math.min((sold / event.capacity) * 100, 100);
  const host = event.organizer?.name || "Unknown host";

  const claim = async () => {
    setBusy(true);
    setMsg("");
    try {
      await api.post(`/events/${id}/tickets`);
    } catch (err) {
      setMsg(err.response?.data?.message || "Something went wrong");
    }
    await load(); // always refresh so the counts are correct
    setBusy(false);
  };
  const cancel = async () => {
    if (!confirm("Cancel your ticket? Your spot goes back to other people.")) return;
    setBusy(true);
    setMsg("");
    try {
      await api.delete(`/events/${id}/tickets`);
    } catch (err) {
      setMsg(err.response?.data?.message || "Something went wrong");
    }
    await load();
    setBusy(false);
  };
  const handleDelete = async () => {
    if (!confirm("Delete this event permanently?")) return;
    await api.delete(`/events/${id}`);
    navigate("/dashboard");
  };

  return (
    <div className="page details-page">
      <div className="details-layout">
        {/* ---------- left column ---------- */}
        <aside className="details-side">
          <img
            src={event.image || DEFAULT_IMAGE}
            alt={event.title}
            className="event-image"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = DEFAULT_IMAGE;
            }}
          />
          <div className="side-card">
            <h3 className="side-title">Hosted by</h3>
            <div className="host-row">
              <span className="avatar">{host.charAt(0).toUpperCase()}</span>
              <strong>{host}</strong>
            </div>
          </div>
          <div className="side-card">
            <h3 className="side-title">Going</h3>
            <p className="going-count">
              {sold} {sold === 1 ? "person" : "people"}
            </p>
          </div>
        </aside>

        {/* ---------- right column ---------- */}
        <section className="details-main">
          <span className="ticket-category">{event.category}</span>
          <h1>{event.title}</h1>

          <div className="info-block">
            <div className="info-row">
              <span className="info-icon">📅</span>
              <div>
                <strong>{formatDate(event.date)}</strong>
                <span className="muted">
                  {formatTimeRange(event.time, event.endTime)}
                </span>
              </div>
            </div>
            <div className="info-row">
              <span className="info-icon">📍</span>
              <div>
                <strong>{event.location}</strong>
                {isHttpUrl(event.locationUrl) && (
                  <a
                    href={event.locationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Open location link ↗
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* ---------- tickets ---------- */}
          <div className="ticket-box">
            <div className="ticket-box-head">
              <h3>Tickets</h3>
              <span className="price-chip big">{formatPrice(event.ticketPrice)}</span>
            </div>

            <p className="ticket-count">
              {unlimited ? (
                <>
                  <strong>{sold}</strong> tickets claimed · unlimited spots
                </>
              ) : (
                <>
                  <strong>{sold}</strong> of <strong>{event.capacity}</strong>{" "}
                  tickets claimed ·{" "}
                  <span className={soldOut ? "spots-full" : "spots-left"}>
                    {soldOut ? "sold out" : `${left} left`}
                  </span>
                </>
              )}
            </p>
            {!unlimited && (
              <div
                className="meter"
                role="progressbar"
                aria-valuenow={sold}
                aria-valuemin={0}
                aria-valuemax={event.capacity}
              >
                <div className="meter-fill" style={{ width: `${percent}%` }} />
              </div>
            )}

            {msg && <p className="error-text">{msg}</p>}

            {isOwner ? (
              <div className="details-action">
                <button
                  className="btn-accent"
                  onClick={() => navigate(`/edit/${id}`)}
                >
                  Edit event
                </button>
                <button className="btn-ghost" onClick={handleDelete}>
                  Delete
                </button>
              </div>
            ) : hasTicket ? (
              <div className="my-ticket">
                <p className="my-ticket-title">🎟 You're going!</p>
                <p className="my-ticket-code">{event.myTicket.code}</p>
                <p className="muted">Show this code at the entrance.</p>
                <button className="btn-ghost" onClick={cancel} disabled={busy}>
                  Cancel ticket
                </button>
              </div>
            ) : !user ? (
              <button className="btn-accent wide" onClick={() => navigate("/login")}>
                Log in to get a ticket
              </button>
            ) : (
              <button
                className={soldOut ? "btn-disabled wide" : "btn-accent wide"}
                disabled={soldOut || busy}
                onClick={claim}
              >
                {soldOut
                  ? "Sold out"
                  : busy
                    ? "Getting your ticket..."
                    : event.ticketPrice > 0
                      ? "Get ticket (free for now)"
                      : "Get free ticket"}
              </button>
            )}
            {!isOwner && !hasTicket && (
              <p className="hint">One ticket per person.</p>
            )}
          </div>

          <h3 className="section-title">About event</h3>
          <p className="event-description">{event.description}</p>

          {/* ---------- host-only guest list ---------- */}
          {isOwner && (
            <div className="guest-list">
              <h3 className="section-title">Guest list ({guests.length})</h3>
              {guests.length === 0 ? (
                <p className="muted">No tickets claimed yet.</p>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Ticket</th>
                      <th>Claimed</th>
                    </tr>
                  </thead>
                  <tbody>
                    {guests.map((g) => (
                      <tr key={g.code}>
                        <td>{g.name}</td>
                        <td>{g.code}</td>
                        <td>{new Date(g.createdAt).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          <CommentSection eventId={id} comments={event.comments} onUpdate={load} />
        </section>
      </div>
    </div>
  );
};
export default EventDetails;
