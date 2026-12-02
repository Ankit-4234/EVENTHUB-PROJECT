import { useState } from "react";
import api from "../utils/api";
import { useAuth } from "../context/AuthContext";

const CommentSection = ({ eventId, comments, onUpdate }) => {
  const { user } = useAuth();
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    try {
      setError("");
      const { data } = await api.post(`/events/${eventId}/comments`, { text });
      onUpdate(data);
      setText("");
    } catch (err) {
      setError(err.response?.data?.message || "Could not post your comment");
    }
  };
  return (
    <div className="comment-section">
      <h3>Discussion ({comments.length})</h3>
      {user ? (
        <form onSubmit={submit} className="comment-form">
          <input
            aria-label="Write a comment"
            value={text}
            maxLength={500}
            onChange={(e) => setText(e.target.value)}
            placeholder="Ask a question or leave a note"
          />
          <button type="submit" className="btn-accent">
            Post
          </button>
        </form>
      ) : (
        <p className="muted">Log in to join the discussion.</p>
      )}
      {error && <p className="error-text">{error}</p>}
      <div className="comments-list">
        {comments.length === 0 && (
          <p className="muted">No comments yet. Be the first one.</p>
        )}
        {comments.map((c, i) => (
          <div key={c._id || i} className="comment-item">
            <strong>{c.name}</strong>
            <p>{c.text}</p>
          </div>
        ))}
      </div>
    </div>
  );
};
export default CommentSection;
