// Sends a test email so you can check your Brevo setup:
//   npm run test-email -- you@gmail.com
import dotenv from "dotenv";
dotenv.config();
const { sendMail, emailEnabled } = await import("../utils/mailer.js");
const { welcome } = await import("../utils/emailTemplates.js");

const to = (process.argv[2] || "").trim();
if (!to) {
  console.error("Usage: npm run test-email -- you@example.com");
  process.exit(1);
}
if (!emailEnabled()) {
  console.error("Email is off. Put BREVO_API_KEY and MAIL_FROM in server/.env first.");
  process.exit(1);
}
const result = await sendMail({ to, toName: "Test", ...welcome({ name: "there" }) });
console.log(
  result.ok
    ? `Sent! Check the inbox of ${to} (and the spam folder).`
    : `Failed: ${result.error}`,
);
process.exit(result.ok ? 0 : 1);
