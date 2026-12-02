import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../utils/api";
import EventCard from "../components/EventCard";
import { useAuth } from "../context/AuthContext";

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
const Home = () => {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [when, setWhen] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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
        setError("Could not load events. Is the server running?");
      }
      setLoading(false);
    }, 300);
    return () => clearTimeout(delay);
  }, [search, category, when]);

  return (
    <div className="page">
      <section className="hero">
        <h1>
          Find what's <span className="gradient-text">happening</span> near you
        </h1>
        <p>Local events hosted by people around you. Free to join, easy to sign up.</p>
        <Link to={user ? "/create" : "/register"} className="btn-accent hero-cta">
          {user ? "Host an event" : "Get started"}
        </Link>
      </section>
      <section className="filter-bar">
        <input
          className="search-input"
          aria-label="Search events"
          placeholder="Search events, places and keywords"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          aria-label="Category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          {categories.map((c) => (
            <option key={c} value={c}>
              {c === "All" ? "All categories" : c}
            </option>
          ))}
        </select>
        <select
          aria-label="When"
          value={when}
          onChange={(e) => setWhen(e.target.value)}
        >
          <option value="all">Any time</option>
          <option value="week">This week</option>
          <option value="month">This month</option>
        </select>
      </section>
      {error ? (
        <p className="error-text">{error}</p>
      ) : loading ? (
        <p className="muted">Loading events...</p>
      ) : events.length === 0 ? (
        <p className="muted">No events match your search.</p>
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
