import express from "express";
import crypto from "crypto";
import Event from "../models/Event.js";
import Ticket from "../models/Ticket.js";
import User from "../models/User.js";
import auth, { optionalAuth } from "../middleware/auth.js";

const router = express.Router();

// Fields an organizer is allowed to set. Anything else in req.body is ignored
// (ticketsSold, organizer, comments... can never be edited through the API).
const EDITABLE = [
  "title",
  "description",
  "category",
  "date",
  "time",
  "endTime",
  "location",
  "locationUrl",
  "image",
  "ticketPrice",
  "capacity",
];
const pickEditable = (body) => {
  const out = {};
  for (const key of EDITABLE) if (body[key] !== undefined) out[key] = body[key];
  return out;
};
// Event dates are stored as UTC midnight, so compare against UTC midnight too.
const startOfTodayUTC = () => {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  return d;
};
// Turn Mongoose validation errors into one short, readable message.
const sendError = (res, err) => {
  if (err.name === "ValidationError") {
    const message = Object.values(err.errors)
      .map((e) => e.message)
      .join(". ");
    return res.status(400).json({ message });
  }
  if (err.name === "CastError") {
    return res.status(400).json({ message: "Invalid value: " + err.path });
  }
  res.status(500).json({ message: err.message });
};
const makeTicketCode = () =>
  "EH-" + crypto.randomBytes(5).toString("hex").toUpperCase();

/* ---------- list + search ---------- */
router.get("/", async (req, res) => {
  try {
    const { search, category, when } = req.query;
    const query = {};

    if (category && category !== "All") query.category = category;
    if (search) {
      // escape regex characters so searching for "c++" or "(" doesn't crash
      const safe = String(search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      query.$or = [
        { title: { $regex: safe, $options: "i" } },
        { description: { $regex: safe, $options: "i" } },
        { location: { $regex: safe, $options: "i" } },
      ];
    }
    const today = startOfTodayUTC();
    if (when === "week") {
      const weekLater = new Date(today);
      weekLater.setUTCDate(today.getUTCDate() + 7);
      query.date = { $gte: today, $lte: weekLater };
    } else if (when === "month") {
      const monthLater = new Date(today);
      monthLater.setUTCMonth(today.getUTCMonth() + 1);
      query.date = { $gte: today, $lte: monthLater };
    } else {
      query.date = { $gte: today };
    }
    const events = await Event.find(query)
      .populate("organizer", "name")
      .sort({ date: 1 });
    res.json(events);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/* ---------- my events ---------- */
router.get("/my/hosting", auth, async (req, res) => {
  try {
    const events = await Event.find({ organizer: req.userId })
      .populate("organizer", "name")
      .sort({ date: 1 });
    res.json(events);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});
router.get("/my/attending", auth, async (req, res) => {
  try {
    const tickets = await Ticket.find({ user: req.userId }).populate({
      path: "event",
      populate: { path: "organizer", select: "name" },
    });
    const events = tickets
      .filter((t) => t.event) // event may have been deleted
      .map((t) => ({ ...t.event.toObject(), myTicketCode: t.code }))
      .sort((a, b) => new Date(a.date) - new Date(b.date));
    res.json(events);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/* ---------- single event ---------- */
router.get("/:id", optionalAuth, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id)
      .populate("organizer", "name")
      .populate("comments.user", "name");
    if (!event) return res.status(404).json({ message: "Event not found" });
    const data = event.toObject();
    data.myTicket = null;
    if (req.userId) {
      const t = await Ticket.findOne({ event: event._id, user: req.userId });
      if (t) data.myTicket = { code: t.code, createdAt: t.createdAt };
    }
    res.json(data);
  } catch (err) {
    sendError(res, err);
  }
});

/* ---------- create / edit / delete ---------- */
router.post("/", auth, async (req, res) => {
  try {
    const data = pickEditable(req.body);
    if (data.date && new Date(data.date) < startOfTodayUTC()) {
      return res
        .status(400)
        .json({ message: "Event date can't be in the past" });
    }
    const event = await Event.create({
      ...data,
      capacity: Number(data.capacity) || 0,
      ticketPrice: Number(data.ticketPrice) || 0,
      organizer: req.userId,
    });
    res.status(201).json(event);
  } catch (err) {
    sendError(res, err);
  }
});
router.put("/:id", auth, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: "Event not found" });
    if (event.organizer.toString() !== req.userId) {
      return res
        .status(403)
        .json({ message: "Not authorized to edit this event" });
    }
    const data = pickEditable(req.body);
    if (
      data.capacity !== undefined &&
      Number(data.capacity) > 0 &&
      Number(data.capacity) < event.ticketsSold
    ) {
      return res.status(400).json({
        message: `${event.ticketsSold} tickets are already claimed, so tickets available can't be lower than that`,
      });
    }
    Object.assign(event, data);
    await event.save();
    res.json(event);
  } catch (err) {
    sendError(res, err);
  }
});
router.delete("/:id", auth, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: "Event not found" });
    if (event.organizer.toString() !== req.userId) {
      return res
        .status(403)
        .json({ message: "Not authorized to delete this event" });
    }
    await Ticket.deleteMany({ event: event._id });
    await event.deleteOne();
    res.json({ message: "Event deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/* ---------- tickets ---------- */
// Claim a ticket. Safe when thousands of people click at once:
//  1. ONE atomic database update both checks "is there room?" and adds 1 to
//     ticketsSold, so two people can never take the last seat.
//  2. The unique index on (event, user) rejects a second ticket for the same
//     person. If that happens we give the reserved seat back.
router.post("/:id/tickets", auth, async (req, res) => {
  try {
    const { id } = req.params;
    const reserved = await Event.findOneAndUpdate(
      {
        _id: id,
        date: { $gte: startOfTodayUTC() },
        $expr: {
          $or: [
            { $eq: ["$capacity", 0] },
            { $lt: [{ $ifNull: ["$ticketsSold", 0] }, "$capacity"] },
          ],
        },
      },
      { $inc: { ticketsSold: 1 } },
      { returnDocument: "after" },
    );
    if (!reserved) {
      const event = await Event.findById(id);
      if (!event) return res.status(404).json({ message: "Event not found" });
      if (event.date < startOfTodayUTC()) {
        return res.status(400).json({ message: "This event has already ended" });
      }
      return res.status(400).json({ message: "Sorry, this event is sold out" });
    }
    try {
      const ticket = await Ticket.create({
        event: id,
        user: req.userId,
        code: makeTicketCode(),
        price: reserved.ticketPrice,
      });
      return res.status(201).json({
        code: ticket.code,
        createdAt: ticket.createdAt,
        ticketsSold: reserved.ticketsSold,
      });
    } catch (err) {
      // give the reserved seat back
      await Event.updateOne({ _id: id }, { $inc: { ticketsSold: -1 } });
      if (err.code === 11000) {
        return res
          .status(409)
          .json({ message: "You already have a ticket for this event" });
      }
      throw err;
    }
  } catch (err) {
    sendError(res, err);
  }
});
// Cancel my ticket (gives the seat back to the pool)
router.delete("/:id/tickets", auth, async (req, res) => {
  try {
    const ticket = await Ticket.findOneAndDelete({
      event: req.params.id,
      user: req.userId,
    });
    if (!ticket) {
      return res.status(404).json({ message: "You don't have a ticket" });
    }
    await Event.updateOne(
      { _id: req.params.id, ticketsSold: { $gt: 0 } },
      { $inc: { ticketsSold: -1 } },
    );
    res.json({ message: "Ticket cancelled" });
  } catch (err) {
    sendError(res, err);
  }
});
// Guest list: only the organizer can see who has tickets
router.get("/:id/guests", auth, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: "Event not found" });
    if (event.organizer.toString() !== req.userId) {
      return res.status(403).json({ message: "Only the host can see guests" });
    }
    const tickets = await Ticket.find({ event: event._id })
      .populate("user", "name")
      .sort({ createdAt: 1 });
    res.json(
      tickets.map((t) => ({
        name: t.user?.name || "Unknown",
        code: t.code,
        createdAt: t.createdAt,
      })),
    );
  } catch (err) {
    sendError(res, err);
  }
});

/* ---------- comments ---------- */
router.post("/:id/comments", auth, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: "Event not found" });
    const user = await User.findById(req.userId);
    event.comments.push({
      user: req.userId,
      name: user.name,
      text: req.body.text,
    });
    await event.save();
    res.status(201).json(event.comments);
  } catch (err) {
    sendError(res, err);
  }
});
export default router;
