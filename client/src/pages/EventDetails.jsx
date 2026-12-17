import { useEffect, useState } from "react";
import { useParams, useNavigate, useSearchParams, Link } from "react-router-dom";
import api, { API_BASE } from "../utils/api";
import { useAuth } from "../context/AuthContext";
import CommentSection from "../components/CommentSection";
import PaymentRequest from "../components/PaymentRequest";
import ShareBox from "../components/ShareBox";
import ChatBox from "../components/ChatBox";
import BackgroundPanel from "../components/BackgroundPanel";
import Icon from "../components/Icon";
import { EventPageSkeleton } from "../components/Skeletons";
import {
  formatDateRange,
  formatTimeRange,
  formatPrice,
  ticketInfo,
  isHttpUrl,
  categoryStyle,
  DEFAULT_IMAGE,
  googleCalendarUrl,
  csvCell,
  startsIn,
} from "../utils/format";
import { t } from "../utils/i18n";

const EventDetails = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [event, setEvent] = useState(null);
  const [guests, setGuests] = useState([]);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [dim, setDim] = useState(null); // live darkness while the host slides
  const [notFound, setNotFound] = useState(false);

  // Remember who sent us here (?ref=<their id>) until we claim a ticket
  useEffect(() => {
    const ref = params.get("ref");
    if (ref && /^[0-9a-f]{24}$/i.test(ref)) localStorage.setItem(`ref:${id}`, ref);
  }, [params, id]);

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
  const isAdmin = user?.role === "admin";

  useEffect(() => {
    if (!isOwner) return;
    api
      .get(`/events/${id}/guests`)
      .then(({ data }) => setGuests(data))
      .catch(() => {});
  }, [isOwner, id, event?.ticketsSold]);

  useEffect(() => {
    if (event?.title) document.title = `${event.title} | EventHub`;
  }, [event?.title]);

  if (notFound) return <p className="error-text page">{t("Event not found.")}</p>;
  if (!event) return <EventPageSkeleton />;

  const { sold, left, unlimited, soldOut } = ticketInfo(event);
  const myStatus = event.myTicket?.status; // approved | pending | rejected
  const isPaid = event.ticketPrice > 0;
  const percent = unlimited ? 0 : Math.min((sold / event.capacity) * 100, 100);
  const host = event.organizer?.name || t("Unknown host");
  const referral = localStorage.getItem(`ref:${id}`) || "";
  const hasBackground = event.backgroundVersion > 0;
  const shownDim = dim ?? event.backgroundDim ?? 35;

  const claimFree = async () => {
    setBusy(true);
    setMsg("");
    try {
      await api.post(`/events/${id}/tickets`, { ref: referral || undefined });
    } catch (err) {
      setMsg(err.response?.data?.message || t("Something went wrong"));
    }
    await load(); // always refresh so the counts are correct
    setBusy(false);
  };
  const cancel = async () => {
    const question =
      myStatus === "pending"
        ? t("Cancel your request?")
        : isPaid
          ? t("Cancel your ticket? If you already paid, ask the host for a refund.")
          : t("Cancel your ticket? Your spot goes back to other people.");
    if (!confirm(question)) return;
    setBusy(true);
    setMsg("");
    try {
      await api.delete(`/events/${id}/tickets`);
    } catch (err) {
      setMsg(err.response?.data?.message || t("Something went wrong"));
    }
    await load();
    setBusy(false);
  };
  const toggleCheckIn = async (guest) => {
    try {
      const { data } = await api.patch(
        `/events/${id}/tickets/${guest.code}/checkin`,
        { checkedIn: !guest.checkedIn },
      );
      setGuests((list) =>
        list.map((g) =>
          g.code === data.code ? { ...g, checkedIn: data.checkedIn } : g,
        ),
      );
    } catch (err) {
      setMsg(err.response?.data?.message || t("Could not update check-in"));
    }
  };
  const exportCsv = () => {
    const rows = [
      ["Name", "Ticket", "Claimed", t("Referred by"), t("Checked in")],
      ...guests.map((g) => [
        g.name,
        g.code,
        new Date(g.createdAt).toISOString().slice(0, 10),
        g.referredBy,
        g.checkedIn ? "yes" : "no",
      ]),
    ];
    const csv = rows.map((r) => r.map(csvCell).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "guest-list.csv";
    a.click();
    URL.revokeObjectURL(url);
  };
  const handleDelete = async () => {
    const question = isOwner
      ? t("Delete this event permanently?")
      : t("Delete this event as an admin? The host will be notified.");
    if (!confirm(question)) return;
    try {
      await api.delete(`/events/${id}`);
      navigate(isOwner ? "/dashboard" : "/admin");
    } catch (err) {
      setMsg(err.response?.data?.message || t("Could not delete the event"));
    }
  };
  const removeBackgroundAsAdmin = async () => {
    if (!confirm(t("Remove this event's background picture?"))) return;
    try {
      await api.delete(`/events/${id}/background`);
      await load();
    } catch (err) {
      setMsg(err.response?.data?.message || t("Could not remove the picture"));
    }
  };

  // who brought the most guests (shown to the host)
  const referrerCounts = guests.reduce((acc, g) => {
    if (g.referredBy) acc[g.referredBy] = (acc[g.referredBy] || 0) + 1;
    return acc;
  }, {});
  const topReferrers = Object.entries(referrerCounts).sort((a, b) => b[1] - a[1]);

  const pageStyle = hasBackground
    ? {
        "--bg-image": `url("${API_BASE}/events/${id}/background?v=${event.backgroundVersion}")`,
        "--bg-dim": shownDim / 100,
      }
    : undefined;

  return (
    <div className={hasBackground ? "event-page has-bg" : "event-page"} style={pageStyle}>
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
              <h3 className="side-title">{t("Hosted by")}</h3>
              <div className="host-row">
                <span className="avatar">{host.charAt(0).toUpperCase()}</span>
                <strong>{host}</strong>
              </div>
            </div>
            <div className="side-card">
              <h3 className="side-title">{t("Going")}</h3>
              <p className="going-count">
                {sold === 1 ? t("1 person") : t("{count} people", { count: sold })}
              </p>
            </div>
            <ShareBox event={event} user={user} myReferrals={event.myReferrals || 0} />
            {isOwner && (
              <BackgroundPanel
                event={event}
                dim={shownDim}
                setDim={setDim}
                onChanged={async () => {
                  await load();
                  setDim(null);
                }}
              />
            )}
          </aside>

          {/* ---------- right column: the flyer ---------- */}
          <section className="details-main sheet" style={categoryStyle(event.category)}>
            <p className="flyer-cat">
              <i className="cat-dot" aria-hidden="true" />
              {t(event.category)}
              {startsIn(event.date, event.endDate) && (
                <span className="soon">{startsIn(event.date, event.endDate)}</span>
              )}
            </p>
            <h1>{event.title}</h1>

            <div className="info-block">
              <div className="info-row">
                <span className="info-icon">
                  <Icon name="calendar" size={20} />
                </span>
                <div>
                  <strong>{formatDateRange(event.date, event.endDate)}</strong>
                  <span className="muted">
                    {formatTimeRange(event.time, event.endTime)}
                  </span>
                  <a
                    href={googleCalendarUrl(event)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {t("Add to Google Calendar")}
                  </a>
                </div>
              </div>
              <div className="info-row">
                <span className="info-icon">
                  <Icon name="pin" size={20} />
                </span>
                <div>
                  <strong>{event.location}</strong>
                  {isHttpUrl(event.locationUrl) && (
                    <a
                      href={event.locationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {t("Open map or meeting link")}
                    </a>
                  )}
                </div>
              </div>
            </div>

            {/* ---------- tickets ---------- */}
            <div className="ticket-box">
              <div className="ticket-box-head">
                <h3>{t("Tickets")}</h3>
                <span className="price-chip big">{formatPrice(event.ticketPrice)}</span>
              </div>

              <p className="ticket-count">
                {unlimited ? (
                  <>
                    {t("{sold} claimed, no limit", { sold })}
                  </>
                ) : (
                  <>
                    {t("{sold} of {capacity} claimed", { sold, capacity: event.capacity })},{" "}
                    <span className={soldOut ? "spots-full" : "spots-left"}>
                      {soldOut ? t("sold out") : t("{left} left", { left })}
                    </span>
                  </>
                )}
              </p>
              {!unlimited && (
                <div
                  className="meter"
                  role="progressbar"
                  aria-label={t("Tickets claimed")}
                  aria-valuenow={sold}
                  aria-valuemin={0}
                  aria-valuemax={event.capacity}
                >
                  <div className="meter-fill" style={{ width: `${percent}%` }} />
                </div>
              )}

              {msg && <p className="error-text">{msg}</p>}

              {isOwner ? (
                <>
                  <div className="details-action">
                    <button
                      className="btn-accent"
                      onClick={() => navigate(`/edit/${id}`)}
                    >
                      {t("Edit event")}
                    </button>
                    <button className="btn-ghost" onClick={handleDelete}>
                      {t("Delete")}
                    </button>
                  </div>
                  {event.pendingCount > 0 && (
                    <Link className="pending-link" to="/dashboard?tab=requests">
                      {event.pendingCount === 1
                        ? t("1 payment request is waiting for you")
                        : t("{count} payment requests are waiting for you", {
                            count: event.pendingCount,
                          })}
                    </Link>
                  )}
                </>
              ) : myStatus === "approved" ? (
                <div className="my-ticket">
                  <p className="my-ticket-title">{t("You're going")}</p>
                  <p className="my-ticket-code">{event.myTicket.code}</p>
                  <p className="muted">{t("Show this code at the entrance.")}</p>
                  <button className="btn-ghost" onClick={cancel} disabled={busy}>
                    {t("Cancel ticket")}
                  </button>
                </div>
              ) : myStatus === "pending" ? (
                <div className="my-ticket pending">
                  <p className="my-ticket-title">{t("Request sent")}</p>
                  <p className="muted">
                    {t("The host will check your payment and approve your ticket. You'll get a notification. You can message the host below.")}
                  </p>
                  <button className="btn-ghost" onClick={cancel} disabled={busy}>
                    {t("Cancel request")}
                  </button>
                </div>
              ) : !user ? (
                <button className="btn-accent wide" onClick={() => navigate("/login")}>
                  {t("Log in to get a ticket")}
                </button>
              ) : soldOut ? (
                <button className="btn-disabled wide" disabled>
                  {t("Sold out")}
                </button>
              ) : isPaid ? (
                <PaymentRequest
                  event={event}
                  rejected={myStatus === "rejected"}
                  rejectReason={event.myTicket?.rejectReason}
                  referral={referral}
                  onSubmitted={load}
                />
              ) : (
                <button
                  className="btn-accent wide"
                  disabled={busy}
                  onClick={claimFree}
                >
                  {busy ? t("Getting your ticket...") : t("Get free ticket")}
                </button>
              )}
              {!isOwner && !myStatus && (
                <p className="hint">{t("One ticket per person.")}</p>
              )}
            </div>

            {/* ---------- message the host ---------- */}
            {user && !isOwner && (
              <div className="chat-wrap">
                <button
                  className="btn-ghost"
                  onClick={() => setChatOpen((open) => !open)}
                >
                  <Icon name="chat" size={17} />
                  {chatOpen ? t("Hide chat") : t("Message the host")}
                </button>
                {chatOpen && <ChatBox eventId={id} />}
              </div>
            )}

            {/* ---------- admin ---------- */}
            {isAdmin && !isOwner && (
              <div className="admin-bar">
                <span>
                  <Icon name="shield" size={16} /> {t("Admin tools")}
                </span>
                <div className="admin-bar-actions">
                  {hasBackground && (
                    <button className="btn-ghost small" onClick={removeBackgroundAsAdmin}>
                      {t("Remove background")}
                    </button>
                  )}
                  <button className="btn-danger small" onClick={handleDelete}>
                    {t("Delete event")}
                  </button>
                </div>
              </div>
            )}

            <h2 className="section-title">{t("About this event")}</h2>
            <p className="event-description">{event.description}</p>

            {/* ---------- host-only guest list ---------- */}
            {isOwner && (
              <div className="guest-list">
                <h2 className="section-title">
                  {t("Guest list: {done} of {total} checked in", {
                    done: guests.filter((g) => g.checkedIn).length,
                    total: guests.length,
                  })}
                </h2>
                {topReferrers.length > 0 && (
                  <p className="top-referrers">
                    {t("Top referrers:")}{" "}
                    {topReferrers
                      .slice(0, 5)
                      .map(([name, n]) => `${name} (${n})`)
                      .join(", ")}
                  </p>
                )}
                {guests.length > 0 && (
                  <button className="btn-ghost small" onClick={exportCsv}>
                    {t("Export CSV")}
                  </button>
                )}
                {guests.length === 0 ? (
                  <p className="muted">{t("No tickets claimed yet.")}</p>
                ) : (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>{t("Name")}</th>
                          <th>{t("Ticket")}</th>
                          <th>{t("Referred by")}</th>
                          <th>{t("Claimed")}</th>
                          <th>{t("Check-in")}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {guests.map((g) => (
                          <tr key={g.code}>
                            <td>{g.name}</td>
                            <td className="code-cell">{g.code}</td>
                            <td>{g.referredBy || "-"}</td>
                            <td>{new Date(g.createdAt).toLocaleDateString()}</td>
                            <td>
                              <button
                                className={
                                  g.checkedIn ? "btn-ghost small on" : "btn-ghost small"
                                }
                                onClick={() => toggleCheckIn(g)}
                              >
                                {g.checkedIn ? t("Checked in") : t("Check in")}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            <CommentSection
              eventId={id}
              comments={event.comments}
              onUpdate={load}
              hostId={event.organizer?._id}
            />
          </section>
        </div>
      </div>
    </div>
  );
};
export default EventDetails;
