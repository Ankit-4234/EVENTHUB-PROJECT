import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api from "../utils/api";
import EventCard from "../components/EventCard";
import { formatPrice, timeAgo } from "../utils/format";
import Icon from "../components/Icon";
import { t } from "../utils/i18n";

const Dashboard = () => {
  const [params] = useSearchParams();
  const [tab, setTab] = useState(
    params.get("tab") === "requests" ? "requests" : "hosting",
  );
  const [hosting, setHosting] = useState([]);
  const [attending, setAttending] = useState([]);
  const [requests, setRequests] = useState([]);
  const [proofs, setProofs] = useState({}); // request id -> screenshot (loaded on demand)
  const [zoom, setZoom] = useState("");
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");

  const loadAll = () =>
    Promise.all([
      api.get("/events/my/hosting"),
      api.get("/events/my/attending"),
      api.get("/events/my/requests"),
    ])
      .then(([h, a, r]) => {
        setHosting(h.data);
        setAttending(a.data);
        setRequests(r.data);
      })
      .catch(() => setError(t("Could not load your dashboard.")));
  useEffect(() => {
    loadAll();
  }, []);

  const viewProof = async (r) => {
    try {
      setError("");
      const { data } = await api.get(`/events/${r.eventId}/requests/${r.id}/proof`);
      setProofs((p) => ({ ...p, [r.id]: data.paymentProof }));
    } catch (err) {
      setError(err.response?.data?.message || t("Could not load the screenshot"));
    }
  };
  const decide = async (r, action) => {
    let reason = "";
    if (action === "approve") {
      if (!confirm(t("Accept {name}'s payment and give them a ticket?", { name: r.name }))) return;
    } else {
      const answer = prompt(
        t("Reject {name}'s request? You can add a short reason (optional):", { name: r.name }),
      );
      if (answer === null) return; // cancelled
      reason = answer;
    }
    setBusyId(r.id);
    setError("");
    try {
      await api.patch(`/events/${r.eventId}/requests/${r.id}`, { action, reason });
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.message || t("Something went wrong"));
      await loadAll();
    }
    setBusyId("");
  };

  const list = tab === "hosting" ? hosting : attending;
  return (
    <div className="page">
      <h1>{t("Your dashboard")}</h1>
      <div className="tab-bar">
        <button
          className={tab === "hosting" ? "tab active" : "tab"}
          onClick={() => setTab("hosting")}
        >
          {t("Hosting ({count})", { count: hosting.length })}
        </button>
        <button
          className={tab === "attending" ? "tab active" : "tab"}
          onClick={() => setTab("attending")}
        >
          {t("My tickets ({count})", { count: attending.length })}
        </button>
        <button
          className={tab === "requests" ? "tab active" : "tab"}
          onClick={() => setTab("requests")}
        >
          {t("Pending payments")}
          {requests.length > 0 && <span className="badge inline">{requests.length}</span>}
        </button>
      </div>
      {error && <p className="error-text">{error}</p>}

      {tab === "requests" ? (
        requests.length === 0 ? (
          <p className="muted">
            {t("No payments waiting. When someone pays for a ticket to your event, it shows up here for you to check.")}
          </p>
        ) : (
          <div className="request-list">
            {requests.map((r) => (
              <div key={r.id} className="request-card">
                <div className="request-top">
                  <div>
                    <strong>{r.name}</strong>
                    <span className="muted"> · {timeAgo(r.createdAt)}</span>
                    <p className="request-event">
                      <Link to={`/events/${r.eventId}`}>{r.eventTitle}</Link>
                    </p>
                  </div>
                  <span className="price-chip big">{formatPrice(r.price)}</span>
                </div>
                {r.reference && <p className="muted">{t("Reference:")} {r.reference}</p>}
                {r.referredBy && <p className="muted">{t("Referred by {name}", { name: r.referredBy })}</p>}

                {proofs[r.id] ? (
                  <img
                    className="proof-thumb"
                    src={proofs[r.id]}
                    alt={t("Payment screenshot from {name}", { name: r.name })}
                    onClick={() => setZoom(proofs[r.id])}
                  />
                ) : (
                  <button className="btn-ghost small" onClick={() => viewProof(r)}>
                    {t("View payment screenshot")}
                  </button>
                )}

                <div className="request-actions">
                  <button
                    className="btn-accent small"
                    disabled={busyId === r.id}
                    onClick={() => decide(r, "approve")}
                  >
                    {t("Accept & give ticket")}
                  </button>
                  <button
                    className="btn-danger small"
                    disabled={busyId === r.id}
                    onClick={() => decide(r, "reject")}
                  >
                    {t("Reject")}
                  </button>
                  <Link
                    className="btn-ghost small"
                    to={`/messages?event=${r.eventId}&with=${r.userId}`}
                  >
                    <Icon name="chat" size={15} /> {t("Message")}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )
      ) : list.length === 0 ? (
        <p className="muted">
          {tab === "hosting"
            ? t("You haven't hosted any events yet.")
            : t("You don't have any tickets yet.")}
        </p>
      ) : (
        <div className="event-grid">
          {list.map((ev) => (
            <EventCard
              key={ev._id}
              event={{ ...ev, organizer: ev.organizer || { name: "You" } }}
            />
          ))}
        </div>
      )}

      {zoom && (
        <div className="lightbox" onClick={() => setZoom("")}>
          <img src={zoom} alt={t("Payment screenshot")} />
          <p>{t("Click anywhere to close")}</p>
        </div>
      )}
    </div>
  );
};
export default Dashboard;
