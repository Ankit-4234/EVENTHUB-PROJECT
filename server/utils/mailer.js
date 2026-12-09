// Sends email through Brevo's HTTP API (works on Render's free plan, which
// blocks normal SMTP). Needs two settings in the environment:
//   BREVO_API_KEY  - your Brevo API key
//   MAIL_FROM      - a sender address you verified in Brevo
// Optional: MAIL_FROM_NAME (default "EventHub").
// Without them, email is simply switched off and the site keeps working.
const API_URL = process.env.BREVO_API_URL || "https://api.brevo.com/v3/smtp/email";

export const emailEnabled = () =>
  Boolean(process.env.BREVO_API_KEY && process.env.MAIL_FROM);

// The public address of the website, used for links inside emails
export const siteUrl = () => {
  const fromEnv =
    process.env.SITE_URL || (process.env.CLIENT_URL || "").split(",")[0].trim();
  return (fromEnv || "http://localhost:5173").replace(/\/+$/, "");
};

// Never throws. Returns { ok: true } or { ok: false, error }.
export const sendMail = async ({ to, toName, subject, html, text }) => {
  if (!emailEnabled()) {
    console.log(`[email off] "${subject}" for ${to} was not sent (no BREVO_API_KEY / MAIL_FROM)`);
    return { ok: false, error: "Email is not configured" };
  }
  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: {
        "api-key": process.env.BREVO_API_KEY,
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({
        sender: {
          name: process.env.MAIL_FROM_NAME || "EventHub",
          email: process.env.MAIL_FROM,
        },
        to: [{ email: to, name: toName || undefined }],
        subject,
        htmlContent: html,
        textContent: text,
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) {
      const detail = (await res.text()).slice(0, 300);
      console.error(`Brevo rejected the email (${res.status}): ${detail}`);
      return { ok: false, error: `Brevo said ${res.status}: ${detail}` };
    }
    return { ok: true };
  } catch (err) {
    console.error("Sending email failed:", err.message);
    return { ok: false, error: err.message };
  }
};
