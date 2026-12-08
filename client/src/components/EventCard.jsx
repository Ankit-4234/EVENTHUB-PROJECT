import { Link } from "react-router-dom";
import {
  getMonthDay,
  formatTimeRange,
  formatDate,
  formatPrice,
  ticketInfo,
  DEFAULT_IMAGE,
} from "../utils/format";

const EventCard = ({ event }) => {
  const { month, day } = getMonthDay(event.date);
  const { left, soldOut } = ticketInfo(event);
  return (
    <Link to={`/events/${event._id}`} className="ticket-card">
      <img
        className="ticket-image"
        src={event.image || DEFAULT_IMAGE}
        alt={event.title}
        loading="lazy"
        onError={(e) => {
          e.currentTarget.onerror = null;
          e.currentTarget.src = DEFAULT_IMAGE;
        }}
      />
      <div className="ticket-main">
        <div className="ticket-date-badge">
          <span className="ticket-month">{month}</span>
          <span className="ticket-day">{day}</span>
        </div>
        <div className="ticket-perforation" />
        <div className="ticket-body">
          <div className="ticket-top">
            <span className="ticket-category">{event.category}</span>
            <span className="price-chip">{formatPrice(event.ticketPrice)}</span>
          </div>
          <h3>{event.title}</h3>
          <p className="ticket-location">📍 {event.location}</p>
          <p className="ticket-time">
            🕐 {formatTimeRange(event.time, event.endTime)}
          </p>
          {event.endDate && event.endDate.slice(0, 10) !== event.date.slice(0, 10) && (
            <p className="ticket-time">📅 until {formatDate(event.endDate)}</p>
          )}
          {event.myTicketStatus === "pending" && (
            <p className="ticket-status pending">⏳ Waiting for host approval</p>
          )}
          {event.myTicketStatus === "rejected" && (
            <p className="ticket-status rejected">✗ Payment rejected</p>
          )}
          {event.myTicketCode && (
            <p className="ticket-code">🎟 {event.myTicketCode}</p>
          )}
          <div className="ticket-footer">
            <span>By {event.organizer?.name}</span>
            <span className={soldOut ? "spots-full" : "spots-left"}>
              {left === null
                ? "Open entry"
                : soldOut
                  ? "Sold out"
                  : `${left} tickets left`}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
};
export default EventCard;
