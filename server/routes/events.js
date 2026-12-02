import express from "express";
import Event from "../models/Event.js";
import auth from "../middleware/auth.js";

const router = express.Router();

// Fields an organizer is allowed to set. Anything else in req.body is ignored
// (stops people editing organizer / attendees / comments through the API).
const EDITABLE = [
  "title",
  "description",
  "category",
  "date",
  "time",
  "location",
  "image",
  "capacity",
];
const pickEditable = (body) => {
  const out = {};
  for (const key of EDITABLE) if (body[key] !== undefined) out[key] = body[key];
  return out;
};
// Event dates are stored as UTC midnight, so compare against UTC midnight too.
// (Comparing with "right now" hid events that were happening today.)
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
router.get("/my/hosting", auth, async (req, res) => {
  const events = await Event.find({ organizer: req.userId }).sort({ date: 1 });
  res.json(events);
});
router.get("/my/attending", auth, async (req, res) => {
  const events = await Event.find({ attendees: req.userId })
    .populate("organizer", "name")
    .sort({ date: 1 });
  res.json(events);
});
router.get("/:id", async (req, res) => {
  try {
    const event = await Event.findById(req.params.id)
      .populate("organizer", "name")
      .populate("comments.user", "name");
    if (!event) return res.status(404).json({ message: "Event not found" });
    res.json(event);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});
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
    if (!event) return res.status(404).json({ message: "Events not found" });
    if (event.organizer.toString() !== req.userId) {
      return res
        .status(403)
        .json({ message: "Not authorized to edit this event" });
    }
    const data = pickEditable(req.body);
    if (
      data.capacity !== undefined &&
      Number(data.capacity) > 0 &&
      Number(data.capacity) < event.attendees.length
    ) {
      return res.status(400).json({
        message: `${event.attendees.length} people already registered, capacity can't be lower than that`,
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
        .json({ message: "Not authorized to delete this event " });
    }
    await event.deleteOne();
    res.json({ message: "Events deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});
router.post("/:id/rsvp", auth, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: "Event not found" });
    if (event.attendees.includes(req.userId)) {
      return res.status(400).json({ message: "Already registered" });
    }
    if (event.capacity > 0 && event.attendees.length >= event.capacity) {
      return res.status(400).json({ message: "Event is full" });
    }
    event.attendees.push(req.userId);
    await event.save();
    res.json(event);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});
router.delete("/:id/rsvp", auth, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: "Event not found" });

    event.attendees = event.attendees.filter(
      (id) => id.toString() !== req.userId,
    );
    await event.save();
    res.json(event);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});
router.post("/:id/comments", auth, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: "Event not found" });

    const User = (await import("../models/User.js")).default;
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
