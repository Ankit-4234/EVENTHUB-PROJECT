import { useEffect, useState } from "react";
import api from "../utils/api";
import { formatPrice } from "../utils/format";
import { fileToDataUrl, MAX_PROOF_CHARS } from "../utils/image";
import { t } from "../utils/i18n";

// Paid events: show the host's QR, take a screenshot of the payment and send
// a request. The host accepts or rejects it after checking the payment.
const PaymentRequest = ({ event, rejected, rejectReason, referral, onSubmitted }) => {
  const [qr, setQr] = useState(null);
  const [qrError, setQrError] = useState("");
  const [proof, setProof] = useState("");
  const [reference, setReference] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api
      .get(`/events/${event._id}/payment-qr`)
      .then(({ data }) => setQr(data))
      .catch(() => setQrError(t("The host hasn't added payment details yet.")));
  }, [event._id]);

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      setError("");
      setProof(await fileToDataUrl(file, { maxDim: 1000, maxChars: MAX_PROOF_CHARS }));
    } catch (err) {
      setError(err.message);
    }
  };
  const submit = async () => {
    if (!proof) return setError(t("Please attach a screenshot of your payment."));
    setBusy(true);
    setError("");
    try {
      await api.post(`/events/${event._id}/tickets`, {
        paymentProof: proof,
        reference: reference.trim(),
        ref: referral || undefined,
      });
      setProof("");
      setReference("");
      onSubmitted();
    } catch (err) {
      setError(err.response?.data?.message || t("Something went wrong"));
    }
    setBusy(false);
  };

  return (
    <div className="payment-box">
      {rejected && (
        <p className="error-text">
          {rejectReason
            ? t("Your last payment was rejected: {reason}", { reason: rejectReason })
            : t("Your last payment was rejected.")}{" "}
          {t("You can send a new screenshot below, or message the host.")}
        </p>
      )}
      <p className="payment-title">
        {t("Pay {price} to get your ticket", { price: formatPrice(event.ticketPrice) })}
      </p>
      {qrError && <p className="muted">{qrError}</p>}
      {qr && (
        <>
          <ol className="payment-steps">
            <li>{t("Scan this QR with your payment app and pay {price}.", { price: formatPrice(event.ticketPrice) })}</li>
            <li>{t("Take a screenshot of the successful payment.")}</li>
            <li>{t("Upload it below and send your request.")}</li>
          </ol>
          <img className="qr-image" src={qr.paymentQr} alt={t("Payment QR code")} />
          {qr.paymentNote && <p className="payment-note">{qr.paymentNote}</p>}

          <div className="field">
            <label htmlFor="proof">{t("Payment screenshot (required)")}</label>
            <input
              id="proof"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={onFile}
            />
            {proof && <img className="proof-preview" src={proof} alt={t("Your payment screenshot")} />}
          </div>
          <div className="field">
            <label htmlFor="reference">
              {t("Transaction ID or remarks")} <span className="optional">{t("(optional)")}</span>
            </label>
            <input
              id="reference"
              maxLength={60}
              placeholder={t("Helps the host find your payment")}
              value={reference}
              onChange={(e) => setReference(e.target.value)}
            />
          </div>
          {error && <p className="error-text">{error}</p>}
          <button className="btn-accent wide" onClick={submit} disabled={busy}>
            {busy ? t("Sending...") : rejected ? t("Send again") : t("Send request")}
          </button>
          <p className="hint">
            {t("The host will check your payment and approve your ticket. You'll get a notification.")}
          </p>
        </>
      )}
    </div>
  );
};
export default PaymentRequest;
