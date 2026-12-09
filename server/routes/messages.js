import express from "express";
import mongoose from "mongoose";
import rateLimit from "express-rate-limit";
import Message from "../models/Message.js";
import Event from "../models/Event.js";
import Ticket from "../models/Ticket.js";
import User from "../models/User.js";
import Notification from "../models/Notification.js";
import auth from "../middleware/auth.js";
import { notify } from "../utils/notify.js";
import { emailUser } from "../utils/emails.js";
import * as templates from "../utils/emailTemplates.js";

const router = express.Router();
const limiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "You're sending messages too fast" },
});
const fail = (res, err) => {
  if (err.name === "ValidationError") {
    return res
      .status(400)
      .json({ message: Object.values(err.errors).map((e) => e.message).join(". ") });
  }
  console.error(err);
  res.status(500).json({ message: "Something went wrong" });
};
router.param("eventId", (req, res, next, id) => {
  if (!mongoose.isValidObjectId(id)) {
    return res.status(404).json({ message: "Event not found" });
  }
  next();
});

// Attendees always talk to the host. The host picks who with ?with=<userId>.
const otherPerson = (event, me, withId) => {
  const host = event.organizer.toString();
  if (me !== host) return host;
  if (typeof withId !== "string" || !mongoose.isValidObjectId(withId)) return null;
  return withId === me ? null : withId;
};

// My conversations (one per event + person), newest first
router.get("/threads", auth, async (req, res) => {
  try {
    const me = new mongoose.Types.ObjectId(req.userId);
    const threads = await Message.aggregate([
      { $match: { $or: [{ from: me }, { to: me }] } },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: {
            event: "$event",
            other: { $cond: [{ $eq: ["$from", me] }, "$to", "$from"] },
          },
          lastText: { $first: "$text" },
          lastAt: { $first: "$createdAt" },
          lastFromMe: { $first: { $eq: ["$from", me] } },
          unread: {
            $sum: {
              $cond: [
                { $and: [{ $eq: ["$to", me] }, { $eq: ["$read", false] }] },
                1,
                0,
              ],
            },
          },
        },
      },
      { $sort: { lastAt: -1 } },
      { $limit: 50 },
    ]);
    const events = await Event.find({
      _id: { $in: threads.map((t) => t._id.event) },
    }).select("title");
    const users = await User.find({
      _id: { $in: threads.map((t) => t._id.other) },
    }).select("name");
    const titleOf = new Map(events.map((e) => [e._id.toString(), e.title]));
    const nameOf = new Map(users.map((u) => [u._id.toString(), u.name]));
    res.json(
      threads.map((t) => ({
        eventId: t._id.event,
        eventTitle: titleOf.get(t._id.event.toString()) || "Deleted event",
        userId: t._id.other,
        name: nameOf.get(t._id.other.toString()) || "Unknown",
        lastText: t.lastText,
        lastAt: t.lastAt,
        lastFromMe: t.lastFromMe,
        unread: t.unread,
      })),
    );
  } catch (err) {
    fail(res, err);
  }
});

// Read one conversation (marks their messages to me as read)
router.get("/event/:eventId", auth, async (req, res) => {
  try {
    const event = await Event.findById(req.params.eventId).select("organizer title");
    if (!event) return res.status(404).json({ message: "Event not found" });
    const otherId = otherPerson(event, req.userId, req.query.with);
    if (!otherId) return res.status(400).json({ message: "Choose who to message" });
    const other = await User.findById(otherId).select("name");
    if (!other) return res.status(404).json({ message: "User not found" });
    const messages = await Message.find({
      event: event._id,
      $or: [
        { from: req.userId, to: otherId },
        { from: otherId, to: req.userId },
      ],
    })
      .sort({ createdAt: 1 })
      .limit(200);
    await Message.updateMany(
      { event: event._id, from: otherId, to: req.userId, read: false },
      { read: true },
    );
    res.json({
      with: { id: other._id, name: other.name },
      eventTitle: event.title,
      messages: messages.map((m) => ({
        id: m._id,
        mine: m.from.toString() === req.userId,
        text: m.text,
        createdAt: m.createdAt,
      })),
    });
  } catch (err) {
    fail(res, err);
  }
});

router.post("/event/:eventId", auth, limiter, async (req, res) => {
  try {
    const event = await Event.findById(req.params.eventId).select("organizer title");
    if (!event) return res.status(404).json({ message: "Event not found" });
    const otherId = otherPerson(event, req.userId, req.body?.with);
    if (!otherId) return res.status(400).json({ message: "Choose who to message" });
    if (typeof req.body?.text !== "string" || !req.body.text.trim()) {
      return res.status(400).json({ message: "Message can't be empty" });
    }
    const other = await User.findById(otherId).select("name banned");
    if (!other || other.banned) {
      return res.status(404).json({ message: "User not found" });
    }
    const isHost = event.organizer.toString() === req.userId;
    if (isHost) {
      // the host can only reply to people who have a ticket/request or wrote first
      const allowed =
        (await Ticket.exists({ event: event._id, user: otherId })) ||
        (await Message.exists({ event: event._id, from: otherId, to: req.userId }));
      if (!allowed) {
        return res
          .status(403)
          .json({ message: "You can only message people who contacted you or joined" });
      }
    }
    const message = await Message.create({
      event: event._id,
      from: req.userId,
      to: otherId,
      text: req.body.text,
    });
    // one unread "new message" notification per event is enough
    const already = await Notification.exists({
      user: otherId,
      type: "message",
      event: event._id,
      read: false,
    });
    if (!already) {
      const me = await User.findById(req.userId).select("name");
      await notify(otherId, {
        type: "message",
        text: `${me?.name || "Someone"} sent you a message about "${event.title}"`,
        event,
      });
      emailUser(otherId, (u) =>
        templates.messageReceived({
          name: u.name,
          fromName: me?.name || "Someone",
          event,
        }),
      );
    }
    res.status(201).json({
      id: message._id,
      mine: true,
      text: message.text,
      createdAt: message.createdAt,
    });
  } catch (err) {
    fail(res, err);
  }
});
export default router;
