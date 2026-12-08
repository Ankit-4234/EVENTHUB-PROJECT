import express from "express";
import Notification from "../models/Notification.js";
import Message from "../models/Message.js";
import auth from "../middleware/auth.js";

const router = express.Router();

// Latest notifications for me (newest first)
router.get("/", auth, async (req, res) => {
  try {
    const items = await Notification.find({ user: req.userId })
      .sort({ createdAt: -1 })
      .limit(50);
    res.json(
      items.map((n) => ({
        id: n._id,
        type: n.type,
        text: n.text,
        eventId: n.event || null,
        read: n.read,
        createdAt: n.createdAt,
      })),
    );
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Something went wrong" });
  }
});
// Small counts for the badges in the navbar
router.get("/summary", auth, async (req, res) => {
  try {
    const [notifications, messages] = await Promise.all([
      Notification.countDocuments({ user: req.userId, read: false }),
      Message.countDocuments({ to: req.userId, read: false }),
    ]);
    res.json({ notifications, messages });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Something went wrong" });
  }
});
router.post("/read", auth, async (req, res) => {
  try {
    await Notification.updateMany(
      { user: req.userId, read: false },
      { read: true },
    );
    res.json({ message: "ok" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Something went wrong" });
  }
});
export default router;
