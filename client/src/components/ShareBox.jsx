import { useState } from "react";

// Referral links: when someone joins through YOUR link, you and the host both
// get a notification and the host sees who referred whom.
const ShareBox = ({ event, user, myReferrals }) => {
  const [copied, setCopied] = useState(false);
  const link = `${window.location.origin}/events/${event._id}${user ? `?ref=${user.id}` : ""}`;
  const text = `Join me at ${event.title}!`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link:", link);
    }
  };
  const share = () => navigator.share({ title: event.title, text, url: link }).catch(() => {});

  return (
    <div className="side-card">
      <h3 className="side-title">Invite friends</h3>
      {user ? (
        <p className="hint">
          Share your personal link. When someone joins with it, you and the host
          are notified.
        </p>
      ) : (
        <p className="hint">Log in to get your own referral link.</p>
      )}
      <div className="share-buttons">
        <button className="btn-ghost small" onClick={copy}>
          {copied ? "Copied ✓" : "Copy link"}
        </button>
        <a
          className="btn-ghost small"
          href={`https://wa.me/?text=${encodeURIComponent(text + " " + link)}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          WhatsApp
        </a>
        <a
          className="btn-ghost small"
          href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link)}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          Facebook
        </a>
        {typeof navigator.share === "function" && (
          <button className="btn-ghost small" onClick={share}>
            Share…
          </button>
        )}
      </div>
      {user && myReferrals > 0 && (
        <p className="referral-count">
          🎉 {myReferrals} {myReferrals === 1 ? "person" : "people"} joined through you
        </p>
      )}
    </div>
  );
};
export default ShareBox;
