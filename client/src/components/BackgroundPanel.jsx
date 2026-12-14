import { useState } from "react";
import api from "../utils/api";
import Icon from "./Icon";
import { fileToDataUrl, MAX_BG_CHARS } from "../utils/image";
import { t } from "../utils/i18n";

// Host-only: put your own picture behind the event page.
// `dim` (how dark the picture is, 0-80) updates the page live while sliding.
const BackgroundPanel = ({ event, dim, setDim, onChanged }) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const hasBackground = event.backgroundVersion > 0;

  const run = async (job) => {
    setBusy(true);
    setError("");
    try {
      await job();
      await onChanged();
    } catch (err) {
      setError(err.response?.data?.message || err.message || t("That didn't work"));
    }
    setBusy(false);
  };
  const choose = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    run(async () => {
      const image = await fileToDataUrl(file, { maxDim: 1600, maxChars: MAX_BG_CHARS });
      await api.put(`/events/${event._id}/background`, { image, dim });
    });
  };
  const saveDim = () =>
    hasBackground &&
    run(() => api.put(`/events/${event._id}/background`, { dim }));
  const remove = () =>
    run(async () => {
      await api.delete(`/events/${event._id}/background`);
      setDim(null);
    });

  return (
    <div className="side-card bg-panel">
      <h3 className="side-title">{t("Page background")}</h3>
      <p className="hint">
        {t("Put your own picture behind this page. Everyone who opens the event sees it.")}
      </p>
      <label className="btn-ghost small file-button">
        <Icon name="image" size={16} />
        {busy ? t("Working...") : hasBackground ? t("Change picture") : t("Choose a picture")}
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={choose}
          disabled={busy}
        />
      </label>
      {hasBackground && (
        <>
          <div className="field">
            <label htmlFor="bg-dim">{t("Darkness: {percent}%", { percent: dim })}</label>
            <input
              id="bg-dim"
              type="range"
              min="0"
              max="80"
              step="5"
              value={dim}
              onChange={(e) => setDim(Number(e.target.value))}
              onPointerUp={saveDim}
              onKeyUp={saveDim}
            />
            <span className="hint">{t("Darker makes the picture easier on the eyes.")}</span>
          </div>
          <button className="link-danger" onClick={remove} disabled={busy}>
            {t("Remove picture")}
          </button>
        </>
      )}
      {error && <p className="error-text">{error}</p>}
    </div>
  );
};
export default BackgroundPanel;
