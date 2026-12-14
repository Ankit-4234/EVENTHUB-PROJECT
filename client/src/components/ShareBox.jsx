import { useState } from "react";
import { t } from "../utils/i18n";

// Referral links: when someone joins through YOUR link, you and the host both
// get a notification and the host sees who referred whom.
const ShareBox = ({ event, user, myReferrals }) => {
  const [copied, setCopied] = useState(false);
  const link = `${window.location.origin}/events/${event._id}${user ? `?ref=${user.id}` : ""}`;
  const text = t("Join me at {title}!", { title: event.title });

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt(t("Copy this link:"), link);
    }
  };
  const share = () => navigator.share({ title: event.title, text, url: link }).catch(() => {});

  return (
    <div className="side-card">
      <h3 className="side-title">{t("Invite friends")}</h3>
      {user ? (
        <p className="hint">
          {t("Share your personal link. When someone joins with it, you and the host are notified.")}
        </p>
      ) : (
        <p className="hint">{t("Log in to get your own referral link.")}</p>
      )}
      <div className="share-buttons">
        <button className="btn-ghost small" onClick={copy}>
          {copied ? "Copied" : t("Copy link")}
        </button>
        <a
          className="btn-ghost small"
          href={`https://wa.me/?text=${encodeURIComponent(text + " " + link)}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          {t("WhatsApp")}
        </a>
        <a
          className="btn-ghost small"
          href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link)}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          {t("Facebook")}
        </a>
        {typeof navigator.share === "function" && (
          <button className="btn-ghost small" onClick={share}>
            {t("Share")}
          </button>
        )}
      </div>
      {user && myReferrals > 0 && (
        <p className="referral-count">
          {myReferrals === 1
            ? t("1 person joined through you")
            : t("{count} people joined through you", { count: myReferrals })}
        </p>
      )}
    </div>
  );
};
export default ShareBox;
