import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../utils/api";
import EventForm from "../components/EventForm";
import { toTimeInput } from "../utils/format";
import { t } from "../utils/i18n";

const EditEvent = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [initial, setInitial] = useState(null);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get(`/events/${id}`);
        let payment = {};
        if (data.ticketPrice > 0) {
          try {
            const res = await api.get(`/events/${id}/payment-qr`);
            payment = {
              paymentQr: res.data.paymentQr,
              paymentNote: res.data.paymentNote || "",
            };
          } catch {
            // no QR saved yet (older event): the host adds one below
          }
        }
        setInitial({
          title: data.title,
          description: data.description,
          category: data.category,
          date: data.date.slice(0, 10),
          endDate: (data.endDate || data.date).slice(0, 10),
          time: toTimeInput(data.time),
          endTime: toTimeInput(data.endTime),
          location: data.location,
          locationUrl: data.locationUrl || "",
          image: data.image || "",
          ticketPrice: data.ticketPrice || 0,
          capacity: data.capacity,
          ...payment,
        });
      } catch {
        setLoadError(t("Could not load this event."));
      }
    };
    load();
  }, [id]);

  const save = async (form) => {
    await api.put(`/events/${id}`, form);
    navigate(`/events/${id}`);
  };

  if (loadError) return <p className="error-text page">{loadError}</p>;
  if (!initial) return <p className="muted page">{t("Loading...")}</p>;
  return (
    <div className="page form-page">
      <h1>{t("Edit event")}</h1>
      <p className="muted page-sub">{t("Update the details and save your changes.")}</p>
      <EventForm
        initial={initial}
        onSubmit={save}
        submitLabel={t("Save changes")}
        allowPastDate
      />
    </div>
  );
};
export default EditEvent;
