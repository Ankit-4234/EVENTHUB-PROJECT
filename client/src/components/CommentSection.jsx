import { useState } from "react";
import api from "../utils/api";
import { useAuth } from "../context/AuthContext";
import { t } from "../utils/i18n";

const CommentSection = ({ eventId, comments, onUpdate, hostId }) => {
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
      setError(err.response?.data?.message || t("Could not post your comment"));
    }
  };
  const remove = async (commentId) => {
    if (!confirm(t("Delete this comment?"))) return;
    try {
      setError("");
      await api.delete(`/events/${eventId}/comments/${commentId}`);
      onUpdate();
    } catch (err) {
      setError(err.response?.data?.message || t("Could not delete the comment"));
    }
  };
  return (
    <div className="comment-section">
      <h3>{t("Discussion ({count})", { count: comments.length })}</h3>
      {user ? (
        <form onSubmit={submit} className="comment-form">
          <input
            aria-label={t("Write a comment")}
            value={text}
            maxLength={500}
            onChange={(e) => setText(e.target.value)}
            placeholder={t("Ask a question or leave a note")}
          />
          <button type="submit" className="btn-accent">
            {t("Post")}
          </button>
        </form>
      ) : (
        <p className="muted">{t("Log in to join the discussion.")}</p>
      )}
      {error && <p className="error-text">{error}</p>}
      <div className="comments-list">
        {comments.length === 0 && (
          <p className="muted">{t("No comments yet. Be the first one.")}</p>
        )}
        {comments.map((c, i) => (
          <div key={c._id || i} className="comment-item">
            <div className="comment-head">
              <strong>{c.name}</strong>
              {user && (user.id === c.user?._id || user.id === hostId || user.role === "admin") && (
                <button
                  type="button"
                  className="link-danger"
                  onClick={() => remove(c._id)}
                >
                  {t("Delete")}
                </button>
              )}
            </div>
            <p>{c.text}</p>
          </div>
        ))}
      </div>
    </div>
  );
};
export default CommentSection;
