import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../utils/api";
import EventCard from "../components/EventCard";
import Icon from "../components/Icon";
import { CardSkeleton } from "../components/Skeletons";
import { useAuth } from "../context/AuthContext";
import {
  getMonthDay,
  formatTimeRange,
  formatPrice,
  categoryStyle,
  DEFAULT_IMAGE,
} from "../utils/format";
import { t } from "../utils/i18n";

const categories = [
  "All",
  "Music",
  "Sports",
  "Tech",
  "Education",
  "Food",
  "Community",
  "Other",
];
// labels are translated where they are drawn (see t(label) below)
const WHEN = [
  ["all", "Any date"],
  ["week", "This week"],
  ["month", "This month"],
];

// The soonest event, shown big at the top as a ticket
const FeaturedTicket = ({ event }) => {
  const { month, day } = getMonthDay(event.date);
  return (
    <Link
      to={`/events/${event._id}`}
      className="featured"
      style={categoryStyle(event.category)}
    >
      <img
        className="featured-img"
        src={event.image || DEFAULT_IMAGE}
        alt=""
        onError={(e) => {
          e.currentTarget.onerror = null;
          e.currentTarget.src = DEFAULT_IMAGE;
        }}
      />
      <div className="featured-stub">
        <div className="featured-date">
          <b>{day}</b>
          <span>{month}</span>
        </div>
        <div className="featured-info">
          <p className="featured-label">{t("Happening next")}</p>
          <h2>{event.title}</h2>
          <p className="flyer-meta">
            <Icon name="clock" size={15} />
            {formatTimeRange(event.time, event.endTime)}
          </p>
          <p className="flyer-meta">
            <Icon name="pin" size={15} />
            {event.location}
          </p>
          <p className="featured-price">{formatPrice(event.ticketPrice)}</p>
        </div>
      </div>
    </Link>
  );
};

const Home = () => {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [featured, setFeatured] = useState(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [when, setWhen] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [slow, setSlow] = useState(false);

  // the soonest upcoming event, whatever the filters say
  useEffect(() => {
    api
      .get("/events")
      .then(({ data }) => setFeatured(data[0] || null))
      .catch(() => {});
  }, []);

  // After 4 seconds of loading, explain why (free servers sleep when nobody visits)
  useEffect(() => {
    if (!loading) return setSlow(false);
    const timer = setTimeout(() => setSlow(true), 4000);
    return () => clearTimeout(timer);
  }, [loading]);

  useEffect(() => {
    const delay = setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        const { data } = await api.get("/events", {
          params: { search, category, when },
        });
        setEvents(data);
      } catch {
        setError(t("Could not load events. The server may be waking up, so try again in a minute."));
      }
      setLoading(false);
    }, 300);
    return () => clearTimeout(delay);
  }, [search, category, when]);

  return (
    <div className="page">
      <section className="hero">
        <div className="hero-copy">
          <h1>{t("Find something to go to.")}</h1>
          <p>
            {t("Gigs, treks, meetups and workshops, posted by the people who are running them.")}
          </p>
          <Link className="btn-accent" to={user ? "/create" : "/register"}>
            {user ? t("Host an event") : t("Create an account")}
          </Link>
        </div>
        {featured && <FeaturedTicket event={featured} />}
      </section>

      <section className="filters" aria-label={t("Find events")}>
        <div className="search-wrap">
          <Icon name="search" size={20} />
          <input
            className="search-input"
            aria-label={t("Search events")}
            placeholder={t("Search by name, place or keyword")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="chip-row" role="group" aria-label={t("Category")}>
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              className={category === c ? "chip on" : "chip"}
              style={c === "All" ? undefined : categoryStyle(c)}
              aria-pressed={category === c}
              onClick={() => setCategory(c)}
            >
              {c !== "All" && <i className="cat-dot" aria-hidden="true" />}
              {t(c === "All" ? "All" : c)}
            </button>
          ))}
        </div>
        <div className="segmented" role="group" aria-label={t("Date")}>
          {WHEN.map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={when === value ? "seg on" : "seg"}
              aria-pressed={when === value}
              onClick={() => setWhen(value)}
            >
              {t(label)}
            </button>
          ))}
        </div>
      </section>

      {error ? (
        <p className="error-text">{error}</p>
      ) : loading ? (
        <>
          {slow && (
            <p className="muted">
              {t("The server was asleep and is waking up. This can take up to a minute.")}
            </p>
          )}
          <div className="event-grid" aria-busy="true" aria-label={t("Loading events...")}>
            {Array.from({ length: 6 }, (_, i) => (
              <CardSkeleton key={i} />
            ))}
          </div>
        </>
      ) : events.length === 0 ? (
        <p className="muted">
          {t("Nothing matches yet. Try another category or date, or host the first one.")}
        </p>
      ) : (
        <div className="event-grid">
          {events.map((ev) => (
            <EventCard key={ev._id} event={ev} />
          ))}
        </div>
      )}
    </div>
  );
};
export default Home;
