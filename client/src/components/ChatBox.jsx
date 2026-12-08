import { useCallback, useEffect, useRef, useState } from "react";
import api from "../utils/api";
import { timeAgo } from "../utils/format";

// A direct conversation about one event.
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
      setError(err.response?.data?.message || "Could not load messages");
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
      setError(err.response?.data?.message || "Could not send your message");
    }
    setSending(false);
  };

  if (!chat) {
    return error ? <p className="error-text">{error}</p> : <p className="muted">Loading chat...</p>;
  }
  return (
    <div className="chat">
      <div className="chat-head">
        <strong>{chat.with.name}</strong>
        <span className="muted"> · {chat.eventTitle}</span>
      </div>
      <div className="chat-list" ref={listRef}>
        {chat.messages.length === 0 && (
          <p className="muted">No messages yet. Say hello!</p>
        )}
        {chat.messages.map((m) => (
          <div key={m.id} className={m.mine ? "bubble mine" : "bubble"}>
            <p>{m.text}</p>
            <span>{timeAgo(m.createdAt)}</span>
          </div>
        ))}
      </div>
      {error && <p className="error-text">{error}</p>}
      <form className="chat-form" onSubmit={send}>
        <input
          aria-label="Write a message"
          maxLength={500}
          placeholder="Write a message"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <button className="btn-accent" type="submit" disabled={sending}>
          Send
        </button>
      </form>
    </div>
  );
};
export default ChatBox;
