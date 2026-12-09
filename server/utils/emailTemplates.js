import { siteUrl } from "./mailer.js";

// Every piece of user-written text (names, event titles, reasons) goes through
// esc() so nobody can inject HTML or links into an email.
const esc = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[c]);

const fmtDate = (d) =>
  new Date(d).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
const fmtTime = (t) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(t || "");
  if (!m) return t || "";
  const h = Number(m[1]);
  return `${h % 12 || 12}:${m[2]} ${h >= 12 ? "PM" : "AM"}`;
};
const when = (e) => {
  const day = (d) => new Date(d).toISOString().slice(0, 10);
  const oneDay = !e.endDate || day(e.endDate) === day(e.date);
  const time = e.endTime ? `${fmtTime(e.time)} - ${fmtTime(e.endTime)}` : fmtTime(e.time);
  return oneDay
    ? `${fmtDate(e.date)} · ${time}`
    : `${fmtDate(e.date)} → ${fmtDate(e.endDate)} · ${time}`;
};

const p = (html) =>
  `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#2b2350">${html}</p>`;

const eventBlock = (e) => `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:18px 0;background:#f8f7fd;border:1px solid #e4e0f5;border-radius:10px">
  <tr><td style="padding:14px 16px">
    <div style="font-size:16px;font-weight:700;color:#1f1530;margin-bottom:8px">${esc(e.title)}</div>
    <div style="font-size:14px;color:#2b2350;margin-bottom:4px">📅 ${esc(when(e))}</div>
    <div style="font-size:14px;color:#2b2350">📍 ${esc(e.location)}</div>
  </td></tr>
</table>`;

const layout = ({ preheader, heading, body, button, security = false }) => `<!doctype html>
<html><body style="margin:0;background:#f3f1fb;font-family:Arial,Helvetica,sans-serif;color:#1f1530">
<span style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(preheader || "")}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f1fb;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#ffffff;border-radius:14px;overflow:hidden">
  <tr><td style="background:#0b0720;padding:22px 28px;font-size:22px;font-weight:800;letter-spacing:1px;color:#ffffff">EVENT<span style="color:#22d3ee">HUB</span></td></tr>
  <tr><td style="padding:28px">
    <h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;color:#1f1530">${esc(heading)}</h1>
    ${body}
    ${
      button
        ? `<p style="margin:24px 0 6px"><a href="${esc(button.url)}" style="display:inline-block;background-color:#22d3ee;background-image:linear-gradient(135deg,#22d3ee,#818cf8);color:#0b0720;text-decoration:none;font-weight:700;font-size:15px;padding:13px 26px;border-radius:8px">${esc(button.label)}</a></p>
    <p style="margin:0;font-size:12px;color:#7a70ad;word-break:break-all">Button not working? Copy this link:<br>${esc(button.url)}</p>`
        : ""
    }
  </td></tr>
  <tr><td style="padding:16px 28px;background:#f8f7fd;color:#7a70ad;font-size:12px;line-height:1.5">
    ${
      security
        ? "You are receiving this security email because of activity on your EventHub account."
        : `You are receiving this because you have an EventHub account. You can turn these emails off on the <a href="${esc(siteUrl())}/notifications" style="color:#7a70ad">Notifications page</a>.`
    }
  </td></tr>
</table></td></tr></table></body></html>`;

const eventUrl = (e) => `${siteUrl()}/events/${e._id}`;

/* ---------- templates: each returns { subject, html, text } ---------- */

export const welcome = ({ name }) => ({
  subject: "Welcome to EventHub 🎉",
  html: layout({
    preheader: "Discover events, get tickets and host your own.",
    heading: `Welcome, ${name}!`,
    body:
      p("Your EventHub account is ready. You can now discover events, get tickets, invite friends with your personal referral link and host your own events.") +
      p("Tip: open any event and press <strong>Message the host</strong> if you have a question."),
    button: { label: "Explore events", url: siteUrl() },
  }),
  text: `Welcome to EventHub, ${name}! Explore events: ${siteUrl()}`,
});

export const ticketConfirmed = ({ name, event, code, paid }) => ({
  subject: `You're going to ${event.title} 🎟`,
  html: layout({
    preheader: `Your ticket code is ${code}`,
    heading: `You're going to ${event.title}!`,
    body:
      p(`Hi ${esc(name)}, ${paid ? "the host accepted your payment and your ticket is ready." : "your ticket is ready."}`) +
      `<div style="margin:18px 0;padding:16px;text-align:center;border:2px dashed #22d3ee;border-radius:12px;background:#f2fcfe">
         <div style="font-size:12px;color:#7a70ad;letter-spacing:1px;text-transform:uppercase">Your ticket code</div>
         <div style="font-size:28px;font-weight:800;letter-spacing:3px;color:#1f1530;font-family:'Courier New',monospace;margin-top:4px">${esc(code)}</div>
       </div>` +
      eventBlock(event) +
      p("Show this code at the entrance."),
    button: { label: "View event", url: eventUrl(event) },
  }),
  text: `You're going to ${event.title}! Ticket code: ${code}. ${eventUrl(event)}`,
});

export const requestSent = ({ name, event }) => ({
  subject: `We got your payment request for ${event.title}`,
  html: layout({
    preheader: "The host will check your payment soon.",
    heading: "Payment request received ⏳",
    body:
      p(`Hi ${esc(name)}, we sent your payment screenshot to the host of <strong>${esc(event.title)}</strong>.`) +
      p("They will check the payment and approve your ticket. You will get another email as soon as they do.") +
      eventBlock(event),
    button: { label: "View your request", url: eventUrl(event) },
  }),
  text: `Your payment request for ${event.title} was sent to the host. ${eventUrl(event)}`,
});

export const paymentRequestReceived = ({ hostName, attendeeName, event }) => ({
  subject: `New payment request for ${event.title} 💳`,
  html: layout({
    preheader: `${attendeeName} is waiting for your approval.`,
    heading: "A payment is waiting for you",
    body:
      p(`Hi ${esc(hostName)}, <strong>${esc(attendeeName)}</strong> paid for a ticket to <strong>${esc(event.title)}</strong> and uploaded a screenshot.`) +
      p("Check that the payment arrived, then accept or reject the request from your dashboard.") +
      eventBlock(event),
    button: { label: "Review payment", url: `${siteUrl()}/dashboard?tab=requests` },
  }),
  text: `${attendeeName} sent a payment request for ${event.title}. Review it: ${siteUrl()}/dashboard?tab=requests`,
});

export const paymentRejected = ({ name, event, reason }) => ({
  subject: `Your payment for ${event.title} was not accepted`,
  html: layout({
    preheader: "You can send a new screenshot or message the host.",
    heading: "Payment not accepted",
    body:
      p(`Hi ${esc(name)}, the host could not confirm your payment for <strong>${esc(event.title)}</strong>.`) +
      (reason ? p(`Reason: <em>${esc(reason)}</em>`) : "") +
      p("You can send a new screenshot, or message the host to sort it out.") +
      eventBlock(event),
    button: { label: "Open event", url: eventUrl(event) },
  }),
  text: `Your payment for ${event.title} was not accepted${reason ? ": " + reason : ""}. ${eventUrl(event)}`,
});

export const messageReceived = ({ name, fromName, event }) => ({
  subject: `${fromName} sent you a message about ${event.title} 💬`,
  html: layout({
    preheader: "Open EventHub to read and reply.",
    heading: "You have a new message",
    body:
      p(`Hi ${esc(name)}, <strong>${esc(fromName)}</strong> sent you a message about <strong>${esc(event.title)}</strong>.`) +
      p("We only send one email until you read it, so you won't be flooded."),
    button: { label: "Read message", url: `${siteUrl()}/messages` },
  }),
  text: `${fromName} sent you a message about ${event.title}. Read it: ${siteUrl()}/messages`,
});

export const passwordReset = ({ name, url }) => ({
  subject: "Reset your EventHub password",
  html: layout({
    security: true,
    preheader: "This link works for 1 hour.",
    heading: "Reset your password",
    body:
      p(`Hi ${esc(name)}, we got a request to reset the password for your account.`) +
      p("Press the button to choose a new password. The link works for <strong>1 hour</strong> and only once.") +
      p("If you didn't ask for this, you can ignore this email. Your password stays the same."),
    button: { label: "Choose a new password", url },
  }),
  text: `Reset your EventHub password (valid for 1 hour): ${url}\nIf you didn't ask for this, ignore this email.`,
});

export const passwordChanged = ({ name }) => ({
  subject: "Your EventHub password was changed",
  html: layout({
    security: true,
    preheader: "If this wasn't you, reset it again right away.",
    heading: "Password changed",
    body:
      p(`Hi ${esc(name)}, the password for your EventHub account was just changed, and you were logged out on other devices.`) +
      p("If this wasn't you, reset your password again right away."),
    button: { label: "Reset password", url: `${siteUrl()}/forgot-password` },
  }),
  text: `Your EventHub password was changed. If this wasn't you, reset it: ${siteUrl()}/forgot-password`,
});
