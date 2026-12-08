import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../utils/api";
import { formatDate, timeAgo } from "../utils/format";

// Admin panel: remove inappropriate events and comments, suspend accounts.
const Admin = () => {
  const [tab, setTab] = useState("events");
  const [search, setSearch] = useState("");
  const [events, setEvents] = useState([]);
  const [comments, setComments] = useState([]);
  const [users, setUsers] = useState([]);
  const [error, setError] = useState("");

  const load = async (which = tab, q = search) => {
    setError("");
    try {
      if (which === "events") {
        setEvents((await api.get("/admin/events", { params: { search: q } })).data);
      } else if (which === "comments") {
        setComments((await api.get("/admin/comments")).data);
      } else {
        setUsers((await api.get("/admin/users", { params: { search: q } })).data);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Could not load this list");
    }
  };
  useEffect(() => {
    load(tab, "");
    setSearch("");
  }, [tab]);

  const act = async (request) => {
    try {
      setError("");
      await request();
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "That didn't work");
    }
  };
  const deleteEvent = (e) => {
    if (!confirm(`Delete "${e.title}"? The host will be notified.`)) return;
    act(() => api.delete(`/events/${e._id}`));
  };
  const deleteComment = (c) => {
    if (!confirm("Delete this comment?")) return;
    act(() => api.delete(`/events/${c.eventId}/comments/${c.commentId}`));
  };
  const toggleBan = (u) => {
    const ban = !u.banned;
    if (ban && !confirm(`Suspend ${u.name}? They won't be able to log in or post.`)) return;
    act(() => api.patch(`/admin/users/${u._id}/ban`, { banned: ban }));
  };

  const searchBar = (tab === "events" || tab === "users") && (
    <form
      className="admin-search"
      onSubmit={(e) => {
        e.preventDefault();
        load();
      }}
    >
      <input
        aria-label="Search"
        placeholder={tab === "events" ? "Search event titles" : "Search name or email"}
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <button className="btn-ghost" type="submit">
        Search
      </button>
    </form>
  );

  return (
    <div className="page">
      <h1>🛡 Admin panel</h1>
      <p className="muted page-sub">
        Remove events and comments that break the rules, and suspend repeat
        offenders.
      </p>
      <div className="tab-bar">
        {["events", "comments", "users"].map((t) => (
          <button
            key={t}
            className={tab === t ? "tab active" : "tab"}
            onClick={() => setTab(t)}
          >
            {t[0].toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>
      {searchBar}
      {error && <p className="error-text">{error}</p>}

      {tab === "events" && (
        <div className="admin-list">
          {events.length === 0 && <p className="muted">No events found.</p>}
          {events.map((e) => (
            <div key={e._id} className="admin-row">
              <div>
                <Link to={`/events/${e._id}`}>
                  <strong>{e.title}</strong>
                </Link>
                <p className="muted">
                  {e.organizer?.name || "Unknown"} ({e.organizer?.email}) ·{" "}
                  {formatDate(e.date)} · {e.ticketsSold || 0} tickets
                </p>
              </div>
              <button className="btn-danger small" onClick={() => deleteEvent(e)}>
                Delete
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === "comments" && (
        <div className="admin-list">
          {comments.length === 0 && <p className="muted">No comments yet.</p>}
          {comments.map((c) => (
            <div key={c.commentId} className="admin-row">
              <div>
                <p>
                  <strong>{c.name}</strong>{" "}
                  <span className="muted">
                    on <Link to={`/events/${c.eventId}`}>{c.eventTitle}</Link> ·{" "}
                    {timeAgo(c.createdAt)}
                  </span>
                </p>
                <p>{c.text}</p>
              </div>
              <button className="btn-danger small" onClick={() => deleteComment(c)}>
                Delete
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === "users" && (
        <div className="admin-list">
          {users.length === 0 && <p className="muted">No users found.</p>}
          {users.map((u) => (
            <div key={u._id} className="admin-row">
              <div>
                <strong>{u.name}</strong>{" "}
                {u.role === "admin" && <span className="price-chip">admin</span>}{" "}
                {u.banned && <span className="status-chip">suspended</span>}
                <p className="muted">{u.email}</p>
              </div>
              {u.role !== "admin" && (
                <button
                  className={u.banned ? "btn-ghost small" : "btn-danger small"}
                  onClick={() => toggleBan(u)}
                >
                  {u.banned ? "Restore" : "Suspend"}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
export default Admin;
