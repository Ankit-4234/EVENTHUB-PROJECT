import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../utils/api";
import ChatBox from "../components/ChatBox";
import { timeAgo } from "../utils/format";

const Messages = () => {
  const [params] = useSearchParams();
  const [threads, setThreads] = useState(null);
  const [error, setError] = useState("");
  // the open conversation: { eventId, userId }
  const [open, setOpen] = useState(() =>
    params.get("event")
      ? { eventId: params.get("event"), userId: params.get("with") || "" }
      : null,
  );

  const loadThreads = () =>
    api
      .get("/messages/threads")
      .then(({ data }) => setThreads(data))
      .catch(() => setError("Could not load your messages."));
  useEffect(() => {
    loadThreads();
    const timer = setInterval(() => {
      if (!document.hidden) loadThreads();
    }, 15000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="page">
      <h1>Messages</h1>
      <p className="muted page-sub">
        Chat with hosts and attendees about an event, for example to check a
        payment.
      </p>
      {error && <p className="error-text">{error}</p>}
      <div className="messages-layout">
        <div className="thread-list">
          {threads && threads.length === 0 && !open && (
            <p className="muted">
              No conversations yet. Open an event and press "Message the host" to
              start one.
            </p>
          )}
          {threads?.map((t) => {
            const active =
              open && open.eventId === t.eventId && open.userId === t.userId;
            return (
              <button
                key={`${t.eventId}-${t.userId}`}
                className={active ? "thread active" : "thread"}
                onClick={() => {
                  setOpen({ eventId: t.eventId, userId: t.userId });
                  setTimeout(loadThreads, 600); // refresh the unread counts
                }}
              >
                <div className="thread-top">
                  <strong>{t.name}</strong>
                  {t.unread > 0 && <span className="badge inline">{t.unread}</span>}
                </div>
                <span className="thread-event">{t.eventTitle}</span>
                <span className="thread-last">
                  {t.lastFromMe ? "You: " : ""}
                  {t.lastText}
                </span>
                <span className="muted">{timeAgo(t.lastAt)}</span>
              </button>
            );
          })}
        </div>
        <div className="thread-view">
          {open ? (
            <ChatBox
              key={`${open.eventId}-${open.userId}`}
              eventId={open.eventId}
              withUserId={open.userId}
            />
          ) : (
            <p className="muted">Choose a conversation.</p>
          )}
        </div>
      </div>
    </div>
  );
};
export default Messages;
