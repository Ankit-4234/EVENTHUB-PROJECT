import { t } from "../utils/i18n";

// Grey placeholder shapes (with a soft shimmer) shown while data loads.
const Bar = ({ w = "100%", h = "0.9rem", className = "" }) => (
  <div className={`sk ${className}`.trim()} style={{ width: w, height: h }} />
);

// A flyer-shaped placeholder for the home page grid
export const CardSkeleton = () => (
  <div className="flyer skeleton-card" aria-hidden="true">
    <div className="flyer-img sk" />
    <div className="flyer-body">
      <Bar w="35%" />
      <Bar w="80%" h="1.6rem" />
      <Bar w="55%" />
      <Bar w="65%" />
      <div className="flyer-foot">
        <Bar w="25%" />
        <Bar w="25%" />
      </div>
    </div>
  </div>
);

// The event page layout, drawn in grey
export const EventPageSkeleton = () => (
  <div className="page details-page" role="status" aria-busy="true" aria-label={t("Loading...")}>
    <div className="details-layout">
      <aside className="details-side" aria-hidden="true">
        <div className="sk sk-photo" />
        <div className="side-card">
          <Bar w="45%" />
          <Bar w="70%" h="1.4rem" />
        </div>
        <div className="side-card">
          <Bar w="35%" />
          <Bar w="50%" h="1.4rem" />
        </div>
      </aside>
      <section className="sheet" aria-hidden="true">
        <Bar w="18%" />
        <Bar w="70%" h="3.2rem" className="sk-gap" />
        <Bar w="50%" h="1.2rem" />
        <Bar w="40%" h="1.2rem" className="sk-gap" />
        <div className="sk sk-box" />
        <Bar w="30%" h="1.6rem" className="sk-gap" />
        <Bar />
        <Bar w="90%" />
        <Bar w="75%" />
      </section>
    </div>
  </div>
);
