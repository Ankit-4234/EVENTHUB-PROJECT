import { useNavigate } from "react-router-dom";
import api from "../utils/api";
import EventForm from "../components/EventForm";

const CreateEvent = () => {
  const navigate = useNavigate();
  const create = async (form) => {
    const { data } = await api.post("/events", form);
    navigate(`/events/${data._id}`);
  };
  return (
    <div className="page form-page">
      <h1>Host an event</h1>
      <p className="muted page-sub">
        Fill in the details below. Everything except the cover image is
        required.
      </p>
      <EventForm onSubmit={create} submitLabel="Publish event" />
    </div>
  );
};
export default CreateEvent;
