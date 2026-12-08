import Notification from "../models/Notification.js";

// Creates a notification. Never throws: a failed notification must not
// break the action (like claiming a ticket) that triggered it.
export const notify = async (userId, { type, text, event }) => {
  try {
    await Notification.create({
      user: userId,
      type,
      text: String(text).slice(0, 300),
      event: event?._id,
      eventTitle: event?.title || "",
    });
  } catch (err) {
    console.error("notify failed:", err.message);
  }
};
