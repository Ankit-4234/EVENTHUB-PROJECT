import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../utils/api";
import { timeAgo } from "../utils/format";
import Icon from "../components/Icon";

const ICONS = {
  joined: "users",
  request: "card",
  approved: "ticket",
  rejected: "x",
  referral: "send",
  message: "chat",
  removed: "shield",
};

// where clicking a notification goes
const linkFor = (n) => {
  if (n.type === "request") return "/dashboard?tab=requests";
  if (n.type === "message") return "/messages";
  if (n.eventId) return `/events/${n.eventId}`;
  return null;
};

const Notifications = () => {
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");
  const [emailOn, setEmailOn] = useState(null); // null while loading

  useEffect(() => {
    api
      .get("/auth/me")
      .then(({ data }) => setEmailOn(data.emailNotifications !== false))
      .catch(() => {});
  }, []);
  const toggleEmail = async (e) => {
    const value = e.target.checked;
    setEmailOn(value); // update right away, undo if the server says no
    try {
      await api.patch("/auth/preferences", { emailNotifications: value });
    } catch {
      setEmailOn(!value);
      setError("Could not save your email setting.");
    }
  };

  useEffect(() => {
    api
      .get("/notifications")
      .then(async ({ data }) => {
        setItems(data); // keep the "unread" look while the page is open
        if (data.some((n) => !n.read)) {
          await api.post("/notifications/read").catch(() => {});
          window.dispatchEvent(new Event("eventhub-counts"));
        }
      })
      .catch(() => setError("Could not load notifications."));
  }, []);

  return (
    <div className="page form-page">
      <h1>Notifications</h1>
      <p className="muted page-sub">
        New joins, payment requests, referrals and messages show up here.
      </p>
      {emailOn !== null && (
        <label className="email-toggle">
          <input type="checkbox" checked={emailOn} onChange={toggleEmail} />
          <span>
            <strong>Email me about these</strong>
            <small>
              Tickets, payment requests and new messages. Password emails are
              always sent.
            </small>
          </span>
        </label>
      )}
      {error && <p className="error-text">{error}</p>}
      {items && items.length === 0 && <p className="muted">Nothing yet.</p>}
      <div className="notif-list">
        {items?.map((n) => {
          const to = linkFor(n);
          const body = (
            <>
              <span className="notif-icon">
                <Icon name={ICONS[n.type] || "bell"} size={18} />
              </span>
              <div>
                <p>{n.text}</p>
                <span className="muted">{timeAgo(n.createdAt)}</span>
              </div>
            </>
          );
          return to ? (
            <Link key={n.id} to={to} className={n.read ? "notif" : "notif unread"}>
              {body}
            </Link>
          ) : (
            <div key={n.id} className={n.read ? "notif" : "notif unread"}>
              {body}
            </div>
          );
        })}
      </div>
    </div>
  );
};
export default Notifications;
