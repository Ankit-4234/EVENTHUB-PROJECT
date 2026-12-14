import { useCallback, useEffect, useRef, useState } from "react";
import api from "../utils/api";
import { timeAgo } from "../utils/format";
import { t } from "../utils/i18n";

// Messages from the same person within 5 minutes are grouped together
const sameGroup = (a, b) =>
  !!a && !!b && a.mine === b.mine && new Date(b.createdAt) - new Date(a.createdAt) < 5 * 60 * 1000;

// A direct conversation about one event, styled like Instagram DMs:
// the other person on the left (with their avatar), you on the right.
// Attendees always talk to the host. The host passes withUserId to pick who.
const ChatBox = ({ eventId, withUserId }) => {
  const [chat, setChat] = useState(null);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const listRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get(`/messages/event/${eventId}`, {
        params: withUserId ? { with: withUserId } : {},
      });
      setChat(data);
      window.dispatchEvent(new Event("eventhub-counts")); // refresh navbar badge
    } catch (err) {
      setError(err.response?.data?.message || t("Could not load messages"));
    }
  }, [eventId, withUserId]);

  useEffect(() => {
    setChat(null);
    setError("");
    load();
    const timer = setInterval(() => {
      if (!document.hidden) load(); // new messages show up within 10 seconds
    }, 10000);
    return () => clearInterval(timer);
  }, [load]);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [chat?.messages?.length]);

  const send = async (e) => {
    e.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    setError("");
    try {
      await api.post(`/messages/event/${eventId}`, {
        text,
        with: withUserId || undefined,
      });
      setText("");
      await load();
    } catch (err) {
      setError(err.response?.data?.message || t("Could not send your message"));
    }
    setSending(false);
  };

  if (!chat) {
    return error ? <p className="error-text">{error}</p> : <p className="muted">{t("Loading chat...")}</p>;
  }
  const initial = chat.with.name.charAt(0).toUpperCase();
  return (
    <div className="chat">
      <div className="chat-head">
        <span className="chat-avatar">{initial}</span>
        <div>
          <strong>{chat.with.name}</strong>
          <span className="chat-event">{chat.eventTitle}</span>
        </div>
      </div>
      <div className="chat-list" ref={listRef}>
        {chat.messages.length === 0 && (
          <p className="chat-empty">{t("No messages yet. Say hello.")}</p>
        )}
        {chat.messages.map((m, i) => {
          const prev = chat.messages[i - 1];
          const next = chat.messages[i + 1];
          const first = !sameGroup(prev, m);
          const last = !sameGroup(m, next);
          const cls = ["msg", m.mine ? "mine" : "theirs", first ? "first" : "", last ? "last" : ""]
            .join(" ")
            .trim();
          return (
            <div key={m.id} className={cls}>
              {!m.mine && <span className="msg-avatar">{last ? initial : ""}</span>}
              <div className="msg-col">
                <div className="bubble">
                  <p>{m.text}</p>
                </div>
                {last && <span className="msg-time">{timeAgo(m.createdAt)}</span>}
              </div>
            </div>
          );
        })}
      </div>
      {error && <p className="error-text">{error}</p>}
      <form className="chat-form" onSubmit={send}>
        <input
          aria-label={t("Write a message")}
          maxLength={500}
          placeholder={t("Message...")}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <button className="chat-send" type="submit" disabled={sending || !text.trim()}>
          {t("Send")}
        </button>
      </form>
    </div>
  );
};
export default ChatBox;
