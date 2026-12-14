import { useNavigate } from "react-router-dom";
import api from "../utils/api";
import EventForm from "../components/EventForm";
import { t } from "../utils/i18n";

const CreateEvent = () => {
  const navigate = useNavigate();
  const create = async (form) => {
    const { data } = await api.post("/events", form);
    navigate(`/events/${data._id}`);
  };
  return (
    <div className="page form-page">
      <h1>{t("Host an event")}</h1>
      <p className="muted page-sub">
        {t("Fill in the details below. Anything marked optional can be skipped.")}
      </p>
      <EventForm onSubmit={create} submitLabel={t("Publish event")} />
    </div>
  );
};
export default CreateEvent;
