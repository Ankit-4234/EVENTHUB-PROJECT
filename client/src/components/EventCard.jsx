import { Link } from "react-router-dom";
import {
  getMonthDay,
  formatTimeRange,
  formatDate,
  formatPrice,
  ticketInfo,
  categoryStyle,
  startsIn,
  DEFAULT_IMAGE,
} from "../utils/format";
import Icon from "./Icon";
import { t } from "../utils/i18n";

// A small, steady tilt per event (from its id), like flyers pinned by hand.
const tiltFor = (id = "") => ((parseInt(id.slice(-2), 16) % 5) - 2) * 0.5;

const EventCard = ({ event }) => {
  const { month, day } = getMonthDay(event.date);
  const { left, soldOut } = ticketInfo(event);
  const multiDay =
    event.endDate && event.endDate.slice(0, 10) !== event.date.slice(0, 10);
  return (
    <Link
      to={`/events/${event._id}`}
      className="flyer"
      style={{ ...categoryStyle(event.category), "--tilt": `${tiltFor(event._id)}deg` }}
    >
      <span className="pin" aria-hidden="true" />
      <div className="flyer-img">
        <img
          src={event.image || DEFAULT_IMAGE}
          alt=""
          loading="lazy"
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = DEFAULT_IMAGE;
          }}
        />
        <div className="date-stamp">
          <b>{day}</b>
          <span>{month}</span>
        </div>
      </div>
      <div className="flyer-body">
        <p className="flyer-cat">
          <i className="cat-dot" aria-hidden="true" />
          {t(event.category)}
          {startsIn(event.date, event.endDate) && (
            <span className="soon">{startsIn(event.date, event.endDate)}</span>
          )}
        </p>
        <h3>{event.title}</h3>
        <p className="flyer-meta">
          <Icon name="clock" size={15} />
          {formatTimeRange(event.time, event.endTime)}
          {multiDay && ` ${t("until {date}", { date: formatDate(event.endDate) })}`}
        </p>
        <p className="flyer-meta">
          <Icon name="pin" size={15} />
          {event.location}
        </p>
        {event.myTicketCode && (
          <p className="ticket-code">
            <Icon name="ticket" size={15} />
            {event.myTicketCode}
          </p>
        )}
        {event.myTicketStatus === "pending" && (
          <p className="ticket-status pending">{t("Waiting for host approval")}</p>
        )}
        {event.myTicketStatus === "rejected" && (
          <p className="ticket-status rejected">{t("Payment rejected")}</p>
        )}
        <div className="flyer-foot">
          <span className="price">{formatPrice(event.ticketPrice)}</span>
          <span className={soldOut ? "spots-full" : "spots-left"}>
            {left === null ? t("Open entry") : soldOut ? t("Sold out") : t("{left} left", { left })}
          </span>
        </div>
      </div>
    </Link>
  );
};
export default EventCard;
