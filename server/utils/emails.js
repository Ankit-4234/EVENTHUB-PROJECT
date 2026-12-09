import User from "../models/User.js";
import { sendMail } from "./mailer.js";

// Emails a user by id without making the request wait for it.
// `build(user)` returns { subject, html, text }.
// Users who turned email off are skipped, except for security emails
// (password reset / password changed) which pass { always: true }.
export const emailUser = (userId, build, { always = false } = {}) => {
  (async () => {
    const user = await User.findById(userId).select("name email emailNotifications banned");
    if (!user || user.banned) return;
    if (!always && user.emailNotifications === false) return;
    await sendMail({ to: user.email, toName: user.name, ...build(user) });
  })().catch((err) => console.error("emailUser failed:", err.message));
};
