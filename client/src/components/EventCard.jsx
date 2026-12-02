import { Link } from "react-router-dom";
import { getMonthDay, formatTime } from "../utils/format";

const EventCard = ({ event }) => {
  const { month, day } = getMonthDay(event.date);
  const spotsLeft =
    event.capacity > 0 ? event.capacity - event.attendees.length : null;
  const isFull = spotsLeft !== null && spotsLeft <= 0;
  return (
    <Link to={`/events/${event._id}`} className="ticket-card">
      {event.image && (
        <img
          className="ticket-image"
          src={event.image}
          alt={event.title}
          loading="lazy"
          onError={(e) => (e.currentTarget.style.display = "none")}
        />
      )}
      <div className="ticket-main">
        <div className="ticket-date-badge">
          <span className="ticket-month">{month}</span>
          <span className="ticket-day">{day}</span>
        </div>
        <div className="ticket-perforation" />
        <div className="ticket-body">
          <span className="ticket-category">{event.category}</span>
          <h3>{event.title}</h3>
          <p className="ticket-location">📍 {event.location}</p>
          <p className="ticket-time">🕐 {formatTime(event.time)}</p>
          <div className="ticket-footer">
            <span>By {event.organizer?.name}</span>
            <span className={isFull ? "spots-full" : "spots-left"}>
              {spotsLeft === null
                ? "Open entry"
                : isFull
                  ? "Sold out"
                  : `${spotsLeft} spots left`}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
};
export default EventCard;
