import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../utils/api";
import ChatBox from "../components/ChatBox";
import { timeAgo } from "../utils/format";
import { t } from "../utils/i18n";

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
      .catch(() => setError(t("Could not load your messages.")));
  useEffect(() => {
    loadThreads();
    const timer = setInterval(() => {
      if (!document.hidden) loadThreads();
    }, 15000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="page">
      <h1>{t("Messages")}</h1>
      <p className="muted page-sub">
        {t("Chat with hosts and attendees about an event, for example to check a payment.")}
      </p>
      {error && <p className="error-text">{error}</p>}
      <div className="messages-layout">
        <div className="thread-list">
          {threads && threads.length === 0 && !open && (
            <p className="muted">
              {t("No conversations yet. Open an event and press \"Message the host\" to start one.")}
            </p>
          )}
          {threads?.map((thread) => {
            const active =
              open && open.eventId === thread.eventId && open.userId === thread.userId;
            return (
              <button
                key={`${thread.eventId}-${thread.userId}`}
                className={active ? "thread active" : "thread"}
                onClick={() => {
                  setOpen({ eventId: thread.eventId, userId: thread.userId });
                  setTimeout(loadThreads, 600); // refresh the unread counts
                }}
              >
                <div className="thread-top">
                  <strong>{thread.name}</strong>
                  {thread.unread > 0 && <span className="badge inline">{thread.unread}</span>}
                </div>
                <span className="thread-event">{thread.eventTitle}</span>
                <span className="thread-last">
                  {thread.lastFromMe ? t("You: ") : ""}
                  {thread.lastText}
                </span>
                <span className="muted">{timeAgo(thread.lastAt)}</span>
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
            <p className="muted">{t("Choose a conversation.")}</p>
          )}
        </div>
      </div>
    </div>
  );
};
export default Messages;
