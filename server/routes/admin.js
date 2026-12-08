import express from "express";
import mongoose from "mongoose";
import Event from "../models/Event.js";
import User from "../models/User.js";
import auth, { requireAdmin } from "../middleware/auth.js";

// Everything here is admin-only. Deleting events and comments uses the normal
// DELETE routes in events.js (they also allow admins).
const router = express.Router();
router.use(auth, requireAdmin);

const fail = (res, err) => {
  console.error(err);
  res.status(500).json({ message: "Something went wrong" });
};
const searchRegex = (text) => {
  const safe = String(text || "").slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(safe, "i");
};

// All events (newest first), including finished ones
router.get("/events", async (req, res) => {
  try {
    const search = typeof req.query.search === "string" ? req.query.search : "";
    const query = search ? { title: searchRegex(search) } : {};
    const events = await Event.find(query)
      .select("title date endDate category ticketPrice ticketsSold organizer createdAt")
      .populate("organizer", "name email")
      .sort({ createdAt: -1 })
      .limit(100);
    res.json(events);
  } catch (err) {
    fail(res, err);
  }
});

// The 100 newest comments across all events
router.get("/comments", async (req, res) => {
  try {
    const rows = await Event.aggregate([
      { $match: { "comments.0": { $exists: true } } },
      { $project: { title: 1, comments: 1 } },
      { $unwind: "$comments" },
      { $sort: { "comments.createdAt": -1 } },
      { $limit: 100 },
      {
        $project: {
          eventId: "$_id",
          eventTitle: "$title",
          commentId: "$comments._id",
          name: "$comments.name",
          text: "$comments.text",
          createdAt: "$comments.createdAt",
        },
      },
    ]);
    res.json(rows);
  } catch (err) {
    fail(res, err);
  }
});

router.get("/users", async (req, res) => {
  try {
    const search = typeof req.query.search === "string" ? req.query.search : "";
    const rx = searchRegex(search);
    const query = search ? { $or: [{ name: rx }, { email: rx }] } : {};
    const users = await User.find(query)
      .select("name email role banned createdAt")
      .sort({ createdAt: -1 })
      .limit(100);
    res.json(users);
  } catch (err) {
    fail(res, err);
  }
});

// Suspend or restore an account (admins can't be suspended)
router.patch("/users/:id/ban", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "User not found" });
    }
    if (req.params.id === req.userId) {
      return res.status(400).json({ message: "You can't suspend yourself" });
    }
    const target = await User.findById(req.params.id).select("role");
    if (!target) return res.status(404).json({ message: "User not found" });
    if (target.role === "admin") {
      return res.status(400).json({ message: "Admins can't be suspended" });
    }
    const banned = req.body?.banned === true;
    await User.updateOne({ _id: target._id }, { banned });
    res.json({ banned });
  } catch (err) {
    fail(res, err);
  }
});
export default router;
