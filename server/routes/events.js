import express from "express";
import crypto from "crypto";
import mongoose from "mongoose";
import rateLimit from "express-rate-limit";
import Event from "../models/Event.js";
import Ticket from "../models/Ticket.js";
import User from "../models/User.js";
import Notification from "../models/Notification.js";
import Message from "../models/Message.js";
import auth, { optionalAuth } from "../middleware/auth.js";
import { notify } from "../utils/notify.js";
import { emailUser } from "../utils/emails.js";
import * as templates from "../utils/emailTemplates.js";
import {
  validateImageDataUrl,
  MAX_QR_CHARS,
  MAX_PROOF_CHARS,
  MAX_BG_CHARS,
} from "../utils/images.js";

const router = express.Router();

// A bad :id in the URL gives a clean 404 instead of a database error
router.param("id", (req, res, next, id) => {
  if (!mongoose.isValidObjectId(id)) {
    return res.status(404).json({ message: "Event not found" });
  }
  next();
});
router.param("ticketId", (req, res, next, id) => {
  if (!mongoose.isValidObjectId(id)) {
    return res.status(404).json({ message: "Request not found" });
  }
  next();
});
// Slows down spam: creating events, claiming tickets and posting comments
const writeLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many requests, please slow down" },
});

// Fields an organizer is allowed to set. Anything else in req.body is ignored
// (ticketsSold, organizer, comments... can never be edited through the API).
// The payment QR image is handled separately because it is validated.
const EDITABLE = [
  "title",
  "description",
  "category",
  "date",
  "endDate",
  "time",
  "endTime",
  "location",
  "locationUrl",
  "image",
  "ticketPrice",
  "capacity",
  "paymentNote",
];
const pickEditable = (body) => {
  const out = {};
  for (const key of EDITABLE) if (body[key] !== undefined) out[key] = body[key];
  return out;
};
const cleanText = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");

// Event dates are stored as UTC midnight, so compare against UTC midnight too.
const startOfTodayUTC = () => {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  return d;
};
// An event is still running until the end of its last day. Old events saved
// before end dates existed have no endDate and end on their start date.
const notEnded = (from) => ({
  $or: [{ endDate: { $gte: from } }, { endDate: null, date: { $gte: from } }],
});
const eventEnded = (event) => (event.endDate || event.date) < startOfTodayUTC();
// "Is there room for one more ticket?" for the atomic database update
const hasRoom = {
  $or: [
    { $eq: ["$capacity", 0] },
    { $lt: [{ $ifNull: ["$ticketsSold", 0] }, "$capacity"] },
  ],
};
// Tickets saved before the status field existed have no status: they are approved
const APPROVED = { $in: ["approved", null] };

const checkDates = (date, endDate, time, endTime) => {
  const start = new Date(date);
  const end = endDate ? new Date(endDate) : start;
  if (isNaN(start) || isNaN(end)) return "Please pick valid dates";
  if (end < start) return "The end date can't be before the start date";
  if (+end === +start && time && endTime && endTime <= time) {
    return "The end time must be after the start time";
  }
  return null;
};

// Log the real error on the server, send the browser a generic message
const serverError = (res, err) => {
  console.error(err);
  res.status(500).json({ message: "Something went wrong" });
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
  serverError(res, err);
};
const makeTicketCode = () =>
  "EH-" + crypto.randomBytes(5).toString("hex").toUpperCase();

// Someone shared a link with ?ref=<their id>. Returns that user, or null.
const resolveReferrer = async (ref, userId) => {
  if (typeof ref !== "string" || !mongoose.isValidObjectId(ref)) return null;
  if (ref === userId) return null; // can't refer yourself
  const user = await User.findById(ref).select("name banned");
  return user && !user.banned ? user : null;
};

/* ---------- list + search ---------- */
router.get("/", async (req, res) => {
  try {
    // query values must be plain strings (never objects)
    const asText = (v) => (typeof v === "string" ? v : "");
    const search = asText(req.query.search).slice(0, 100);
    const category = asText(req.query.category);
    const when = asText(req.query.when);
    const query = {};
    const and = [];

    if (category && category !== "All") query.category = category;
    if (search) {
      // escape regex characters so searching for "c++" or "(" doesn't crash
      const safe = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      and.push({
        $or: [
          { title: { $regex: safe, $options: "i" } },
          { description: { $regex: safe, $options: "i" } },
          { location: { $regex: safe, $options: "i" } },
        ],
      });
    }
    const today = startOfTodayUTC();
    and.push(notEnded(today)); // hide events that already finished
    if (when === "week") {
      const weekLater = new Date(today);
      weekLater.setUTCDate(today.getUTCDate() + 7);
      and.push({ date: { $lte: weekLater } });
    } else if (when === "month") {
      const monthLater = new Date(today);
      monthLater.setUTCMonth(today.getUTCMonth() + 1);
      and.push({ date: { $lte: monthLater } });
    }
    query.$and = and;
    const events = await Event.find(query)
      .populate("organizer", "name")
      .sort({ date: 1 });
    res.json(events);
  } catch (err) {
    serverError(res, err);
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
    serverError(res, err);
  }
});
// Events I hold a ticket (or a pending request) for
router.get("/my/attending", auth, async (req, res) => {
  try {
    const tickets = await Ticket.find({ user: req.userId }).populate({
      path: "event",
      populate: { path: "organizer", select: "name" },
    });
    const events = tickets
      .filter((t) => t.event) // event may have been deleted
      .map((t) => {
        const status = t.status || "approved";
        return {
          ...t.event.toObject(),
          myTicketStatus: status,
          myTicketCode: status === "approved" ? t.code : null,
        };
      })
      .sort((a, b) => new Date(a.date) - new Date(b.date));
    res.json(events);
  } catch (err) {
    serverError(res, err);
  }
});
// Host dashboard: payment requests waiting for me to accept or reject
router.get("/my/requests", auth, async (req, res) => {
  try {
    const events = await Event.find({ organizer: req.userId }).select(
      "title date",
    );
    const titles = new Map(events.map((e) => [e._id.toString(), e]));
    const tickets = await Ticket.find({
      event: { $in: events.map((e) => e._id) },
      status: "pending",
    })
      .populate("user", "name")
      .populate("referredBy", "name")
      .sort({ createdAt: 1 });
    res.json(
      tickets.map((t) => ({
        id: t._id,
        eventId: t.event,
        eventTitle: titles.get(t.event.toString())?.title || "",
        userId: t.user?._id,
        name: t.user?.name || "Unknown",
        referredBy: t.referredBy?.name || "",
        reference: t.reference,
        price: t.price,
        createdAt: t.createdAt,
      })),
    );
  } catch (err) {
    serverError(res, err);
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
    data.endDate = data.endDate || data.date;
    data.hasPaymentQr = event.ticketPrice > 0; // the image itself is fetched separately
    data.myTicket = null;
    if (req.userId) {
      const t = await Ticket.findOne({ event: event._id, user: req.userId });
      if (t) {
        const status = t.status || "approved";
        data.myTicket = {
          status,
          code: status === "approved" ? t.code : null,
          createdAt: t.createdAt,
          rejectReason: status === "rejected" ? t.rejectReason : "",
        };
      }
      data.myReferrals = await Ticket.countDocuments({
        event: event._id,
        referredBy: req.userId,
        status: { $ne: "rejected" },
      });
      if (event.organizer?._id?.toString() === req.userId) {
        data.pendingCount = await Ticket.countDocuments({
          event: event._id,
          status: "pending",
        });
      }
    }
    res.json(data);
  } catch (err) {
    sendError(res, err);
  }
});
// The payment QR is a big image, so it is loaded only when someone needs it
router.get("/:id/payment-qr", auth, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id).select("+paymentQr");
    if (!event || !event.paymentQr) {
      return res.status(404).json({ message: "No payment details yet" });
    }
    res.json({
      paymentQr: event.paymentQr,
      paymentNote: event.paymentNote,
      ticketPrice: event.ticketPrice,
    });
  } catch (err) {
    sendError(res, err);
  }
});

/* ---------- create / edit / delete ---------- */
router.post("/", auth, writeLimiter, async (req, res) => {
  try {
    const data = pickEditable(req.body);
    if (!data.endDate) data.endDate = data.date; // one-day event by default
    if (data.date) {
      if (new Date(data.date) < startOfTodayUTC()) {
        return res
          .status(400)
          .json({ message: "Event date can't be in the past" });
      }
      const dateError = checkDates(data.date, data.endDate, data.time, data.endTime);
      if (dateError) return res.status(400).json({ message: dateError });
    }
    const price = Number(data.ticketPrice) || 0;
    if (price < 0 || price > 999_999) {
      return res.status(400).json({ message: "Please enter a valid ticket price" });
    }
    const capacity = Number(data.capacity) || 0;
    if (!Number.isInteger(capacity) || capacity < 0 || capacity > 999_999) {
      return res
        .status(400)
        .json({ message: "Tickets available must be a whole number up to 999999" });
    }
    let paymentQr = "";
    if (price > 0) {
      const qrError = validateImageDataUrl(req.body.paymentQr, MAX_QR_CHARS);
      if (qrError) {
        return res
          .status(400)
          .json({ message: "Paid events need a payment QR image. " + qrError });
      }
      paymentQr = req.body.paymentQr;
    }
    const event = await Event.create({
      ...data,
      ticketPrice: price,
      capacity,
      paymentQr,
      organizer: req.userId,
    });
    const out = event.toObject();
    delete out.paymentQr;
    res.status(201).json(out);
  } catch (err) {
    sendError(res, err);
  }
});
router.put("/:id", auth, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id).select("+paymentQr");
    if (!event) return res.status(404).json({ message: "Event not found" });
    if (event.organizer.toString() !== req.userId) {
      return res
        .status(403)
        .json({ message: "Not authorized to edit this event" });
    }
    const data = pickEditable(req.body);
    const finalDate = data.date ?? event.date;
    data.endDate = data.endDate || event.endDate || finalDate;
    const dateError = checkDates(
      finalDate,
      data.endDate,
      data.time ?? event.time,
      data.endTime ?? event.endTime,
    );
    if (dateError) return res.status(400).json({ message: dateError });

    if (data.capacity !== undefined) {
      const wanted = Number(data.capacity);
      if (!Number.isInteger(wanted) || wanted < 0 || wanted > 999_999) {
        return res
          .status(400)
          .json({ message: "Tickets available must be a whole number up to 999999" });
      }
    }
    if (
      data.capacity !== undefined &&
      Number(data.capacity) > 0 &&
      Number(data.capacity) < event.ticketsSold
    ) {
      return res.status(400).json({
        message: `${event.ticketsSold} tickets are already claimed, so tickets available can't be lower than that`,
      });
    }
    const newPrice =
      data.ticketPrice !== undefined
        ? Number(data.ticketPrice) || 0
        : event.ticketPrice;
    if (newPrice < 0 || newPrice > 999_999) {
      return res.status(400).json({ message: "Please enter a valid ticket price" });
    }
    if (data.ticketPrice !== undefined) data.ticketPrice = newPrice;
    if (typeof req.body.paymentQr === "string" && req.body.paymentQr) {
      const qrError = validateImageDataUrl(req.body.paymentQr, MAX_QR_CHARS);
      if (qrError) return res.status(400).json({ message: qrError });
      data.paymentQr = req.body.paymentQr;
    }
    if (newPrice > 0 && !(data.paymentQr || event.paymentQr)) {
      return res
        .status(400)
        .json({ message: "Paid events need a payment QR image" });
    }
    Object.assign(event, data);
    await event.save();
    res.json({ message: "Event updated", _id: event._id });
  } catch (err) {
    sendError(res, err);
  }
});
// The host, or an admin removing inappropriate content, can delete an event
router.delete("/:id", auth, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: "Event not found" });
    const isHost = event.organizer.toString() === req.userId;
    if (!isHost && req.userRole !== "admin") {
      return res
        .status(403)
        .json({ message: "Not authorized to delete this event" });
    }
    await Ticket.deleteMany({ event: event._id });
    await Notification.deleteMany({ event: event._id });
    await Message.deleteMany({ event: event._id });
    await event.deleteOne();
    if (!isHost) {
      await notify(event.organizer, {
        type: "removed",
        text: `An admin removed your event "${event.title}" because it broke the rules.`,
      });
    }
    res.json({ message: "Event deleted" });
  } catch (err) {
    serverError(res, err);
  }
});

/* ---------- page background (host's own picture) ---------- */
// Public: the browser loads this like any image and caches it for a year
// (the ?v= number in the address changes whenever the picture changes).
router.get("/:id/background", async (req, res) => {
  try {
    const event = await Event.findById(req.params.id).select("+backgroundImage");
    const match = /^data:(image\/(?:png|jpeg|webp));base64,(.+)$/.exec(
      event?.backgroundImage || "",
    );
    if (!match) return res.status(404).json({ message: "No background" });
    res.set({
      "Content-Type": match[1],
      "Cache-Control": "public, max-age=31536000, immutable",
      // helmet blocks cross-site image loads by default; the website lives on
      // another address, so this one route must allow it
      "Cross-Origin-Resource-Policy": "cross-origin",
      "X-Content-Type-Options": "nosniff",
    });
    res.send(Buffer.from(match[2], "base64"));
  } catch (err) {
    serverError(res, err);
  }
});
// Host sets the picture and/or how dark it is (0-80 percent)
router.put("/:id/background", auth, writeLimiter, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id).select(
      "organizer backgroundVersion backgroundDim",
    );
    if (!event) return res.status(404).json({ message: "Event not found" });
    if (event.organizer.toString() !== req.userId) {
      return res.status(403).json({ message: "Only the host can change the background" });
    }
    const update = {};
    if (req.body?.image !== undefined) {
      const imageError = validateImageDataUrl(req.body.image, MAX_BG_CHARS);
      if (imageError) return res.status(400).json({ message: imageError });
      update.backgroundImage = req.body.image;
      update.backgroundVersion = Date.now();
    }
    if (req.body?.dim !== undefined) {
      const dim = Number(req.body.dim);
      if (!Number.isFinite(dim) || dim < 0 || dim > 80) {
        return res.status(400).json({ message: "Darkness must be between 0 and 80" });
      }
      update.backgroundDim = Math.round(dim);
    }
    if (!Object.keys(update).length) {
      return res.status(400).json({ message: "Nothing to change" });
    }
    await Event.updateOne({ _id: event._id }, update);
    res.json({
      backgroundVersion: update.backgroundVersion ?? event.backgroundVersion,
      backgroundDim: update.backgroundDim ?? event.backgroundDim,
    });
  } catch (err) {
    sendError(res, err);
  }
});
// The host, or an admin removing an inappropriate picture, can take it off
router.delete("/:id/background", auth, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id).select("organizer");
    if (!event) return res.status(404).json({ message: "Event not found" });
    if (event.organizer.toString() !== req.userId && req.userRole !== "admin") {
      return res.status(403).json({ message: "Not allowed" });
    }
    await Event.updateOne(
      { _id: event._id },
      { backgroundImage: "", backgroundVersion: 0 },
    );
    res.json({ message: "Background removed" });
  } catch (err) {
    serverError(res, err);
  }
});

/* ---------- tickets ---------- */
// FREE events: the ticket is given straight away. Safe when thousands of
// people click at once:
//  1. ONE atomic database update both checks "is there room?" and adds 1 to
//     ticketsSold, so two people can never take the last seat.
//  2. The unique index on (event, user) rejects a second ticket for the same
//     person. If that happens we give the reserved seat back.
const claimFreeTicket = async (req, res, event) => {
  const referrer = await resolveReferrer(req.body?.ref, req.userId);
  const reserved = await Event.findOneAndUpdate(
    { _id: event._id, ...notEnded(startOfTodayUTC()), $expr: hasRoom },
    { $inc: { ticketsSold: 1 } },
    { returnDocument: "after" },
  );
  if (!reserved) {
    return res.status(400).json({ message: "Sorry, this event is sold out" });
  }
  try {
    const ticket = await Ticket.create({
      event: event._id,
      user: req.userId,
      code: makeTicketCode(),
      price: 0,
      status: "approved",
      referredBy: referrer?._id || null,
    });
    const me = await User.findById(req.userId).select("name");
    const via = referrer ? ` (referred by ${referrer.name})` : "";
    await notify(event.organizer, {
      type: "joined",
      text: `${me?.name || "Someone"} joined "${event.title}"${via}`,
      event,
    });
    if (referrer) {
      await notify(referrer._id, {
        type: "referral",
        text: `${me?.name || "Someone"} joined "${event.title}" using your referral link`,
        event,
      });
    }
    emailUser(req.userId, (u) =>
      templates.ticketConfirmed({ name: u.name, event, code: ticket.code }),
    );
    return res.status(201).json({
      status: "approved",
      code: ticket.code,
      createdAt: ticket.createdAt,
      ticketsSold: reserved.ticketsSold,
    });
  } catch (err) {
    // give the reserved seat back
    await Event.updateOne({ _id: event._id }, { $inc: { ticketsSold: -1 } });
    if (err.code === 11000) {
      return res
        .status(409)
        .json({ message: "You already have a ticket for this event" });
    }
    throw err;
  }
};

// PAID events: the attendee pays with the host's QR and uploads a screenshot.
// The request is "pending" until the host checks the payment and accepts it.
// No seat is held while pending; the seat is taken (atomically) on accept.
const requestPaidTicket = async (req, res, event) => {
  const proofError = validateImageDataUrl(req.body?.paymentProof, MAX_PROOF_CHARS);
  if (proofError) {
    return res.status(400).json({
      message: "Please attach a screenshot of your payment. " + proofError,
    });
  }
  const hasQr = await Event.exists({
    _id: event._id,
    paymentQr: { $nin: [null, ""] },
  });
  if (!hasQr) {
    return res
      .status(400)
      .json({ message: "The host hasn't set up payment for this event yet" });
  }
  if (event.capacity > 0 && event.ticketsSold >= event.capacity) {
    return res.status(400).json({ message: "Sorry, this event is sold out" });
  }
  const paymentProof = req.body.paymentProof;
  const reference = cleanText(req.body.reference, 60);
  const referrer = await resolveReferrer(req.body?.ref, req.userId);
  let resubmitted = false;
  try {
    await Ticket.create({
      event: event._id,
      user: req.userId,
      code: makeTicketCode(),
      price: event.ticketPrice,
      status: "pending",
      paymentProof,
      reference,
      referredBy: referrer?._id || null,
    });
  } catch (err) {
    if (err.code !== 11000) throw err;
    // A rejected request can be sent again with a new screenshot
    const retry = await Ticket.findOneAndUpdate(
      { event: event._id, user: req.userId, status: "rejected" },
      {
        status: "pending",
        paymentProof,
        reference,
        rejectReason: "",
        decidedAt: null,
      },
      { returnDocument: "after" },
    );
    if (!retry) {
      return res.status(409).json({
        message: "You already have a ticket or a pending request for this event",
      });
    }
    resubmitted = true;
  }
  const me = await User.findById(req.userId).select("name");
  const name = me?.name || "Someone";
  const via = referrer ? ` (referred by ${referrer.name})` : "";
  await notify(event.organizer, {
    type: "request",
    text: `${name} ${resubmitted ? "sent a new" : "sent a"} payment request for "${event.title}"${via}. Check the payment and accept or reject it.`,
    event,
  });
  if (referrer && !resubmitted) {
    await notify(referrer._id, {
      type: "referral",
      text: `${name} used your referral link for "${event.title}" (waiting for the host to approve)`,
      event,
    });
  }
  emailUser(event.organizer, (host) =>
    templates.paymentRequestReceived({
      hostName: host.name,
      attendeeName: name,
      event,
    }),
  );
  if (!resubmitted) {
    emailUser(req.userId, (u) => templates.requestSent({ name: u.name, event }));
  }
  res.status(201).json({ status: "pending" });
};

router.post("/:id/tickets", auth, writeLimiter, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: "Event not found" });
    if (eventEnded(event)) {
      return res.status(400).json({ message: "This event has already ended" });
    }
    if (event.organizer.toString() === req.userId) {
      return res.status(400).json({ message: "You are the host of this event" });
    }
    if (event.ticketPrice > 0) return await requestPaidTicket(req, res, event);
    return await claimFreeTicket(req, res, event);
  } catch (err) {
    sendError(res, err);
  }
});
// Cancel my ticket or my pending request. An approved ticket gives its seat back.
router.delete("/:id/tickets", auth, async (req, res) => {
  try {
    const ticket = await Ticket.findOneAndDelete({
      event: req.params.id,
      user: req.userId,
    });
    if (!ticket) {
      return res.status(404).json({ message: "You don't have a ticket" });
    }
    if (!ticket.status || ticket.status === "approved") {
      await Event.updateOne(
        { _id: req.params.id, ticketsSold: { $gt: 0 } },
        { $inc: { ticketsSold: -1 } },
      );
    }
    res.json({ message: "Ticket cancelled" });
  } catch (err) {
    sendError(res, err);
  }
});

// The host looks at the payment screenshot, then accepts or rejects.
router.get("/:id/requests/:ticketId/proof", auth, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: "Event not found" });
    if (event.organizer.toString() !== req.userId) {
      return res.status(403).json({ message: "Only the host can see payments" });
    }
    const ticket = await Ticket.findOne({
      _id: req.params.ticketId,
      event: event._id,
    }).select("+paymentProof");
    if (!ticket || !ticket.paymentProof) {
      return res.status(404).json({ message: "No screenshot found" });
    }
    res.json({ paymentProof: ticket.paymentProof });
  } catch (err) {
    sendError(res, err);
  }
});
router.patch("/:id/requests/:ticketId", auth, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: "Event not found" });
    if (event.organizer.toString() !== req.userId) {
      return res.status(403).json({ message: "Only the host can do this" });
    }
    const action = req.body?.action;
    if (action !== "approve" && action !== "reject") {
      return res.status(400).json({ message: "Invalid action" });
    }
    const handled = { message: "This request was already handled" };

    if (action === "reject") {
      const ticket = await Ticket.findOneAndUpdate(
        { _id: req.params.ticketId, event: event._id, status: "pending" },
        {
          status: "rejected",
          rejectReason: cleanText(req.body.reason, 200),
          decidedAt: new Date(),
        },
        { returnDocument: "after" },
      );
      if (!ticket) return res.status(409).json(handled);
      await notify(ticket.user, {
        type: "rejected",
        text: `Your payment request for "${event.title}" was rejected${ticket.rejectReason ? ": " + ticket.rejectReason : ""}. You can send a new screenshot or message the host.`,
        event,
      });
      emailUser(ticket.user, (u) =>
        templates.paymentRejected({
          name: u.name,
          event,
          reason: ticket.rejectReason,
        }),
      );
      return res.json({ status: "rejected" });
    }

    // approve: take a seat atomically (fails if the event sold out meanwhile)
    const reserved = await Event.findOneAndUpdate(
      { _id: event._id, $expr: hasRoom },
      { $inc: { ticketsSold: 1 } },
      { returnDocument: "after" },
    );
    if (!reserved) {
      return res.status(409).json({
        message:
          "The event is sold out. Raise 'tickets available' or reject this request.",
      });
    }
    const ticket = await Ticket.findOneAndUpdate(
      { _id: req.params.ticketId, event: event._id, status: "pending" },
      { status: "approved", rejectReason: "", decidedAt: new Date() },
      { returnDocument: "after" },
    );
    if (!ticket) {
      // someone else handled it first (or the attendee cancelled): give the seat back
      await Event.updateOne({ _id: event._id }, { $inc: { ticketsSold: -1 } });
      return res.status(409).json(handled);
    }
    await notify(ticket.user, {
      type: "approved",
      text: `Your payment for "${event.title}" was accepted. Your ticket code is ${ticket.code}.`,
      event,
    });
    emailUser(ticket.user, (u) =>
      templates.ticketConfirmed({
        name: u.name,
        event,
        code: ticket.code,
        paid: true,
      }),
    );
    res.json({ status: "approved", ticketsSold: reserved.ticketsSold });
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
    const tickets = await Ticket.find({ event: event._id, status: APPROVED })
      .populate("user", "name")
      .populate("referredBy", "name")
      .sort({ createdAt: 1 });
    res.json(
      tickets.map((t) => ({
        name: t.user?.name || "Unknown",
        code: t.code,
        createdAt: t.createdAt,
        checkedIn: !!t.checkedIn,
        referredBy: t.referredBy?.name || "",
      })),
    );
  } catch (err) {
    sendError(res, err);
  }
});
// Host checks a guest in (or un-checks them) at the door
router.patch("/:id/tickets/:code/checkin", auth, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: "Event not found" });
    if (event.organizer.toString() !== req.userId) {
      return res.status(403).json({ message: "Only the host can check in guests" });
    }
    const checkedIn = req.body?.checkedIn !== false;
    const ticket = await Ticket.findOneAndUpdate(
      { event: event._id, code: String(req.params.code), status: APPROVED },
      { checkedIn, checkedInAt: checkedIn ? new Date() : null },
      { returnDocument: "after" },
    );
    if (!ticket) return res.status(404).json({ message: "Ticket not found" });
    res.json({ code: ticket.code, checkedIn: ticket.checkedIn });
  } catch (err) {
    sendError(res, err);
  }
});

/* ---------- comments ---------- */
router.post("/:id/comments", auth, writeLimiter, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: "Event not found" });
    if (typeof req.body?.text !== "string" || !req.body.text.trim()) {
      return res.status(400).json({ message: "Comment can't be empty" });
    }
    const user = await User.findById(req.userId);
    if (!user) return res.status(401).json({ message: "Please log in again" });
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
// The comment's author, the event host, or an admin can delete a comment
router.delete("/:id/comments/:commentId", auth, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: "Event not found" });
    const comment = event.comments.id(req.params.commentId);
    if (!comment) return res.status(404).json({ message: "Comment not found" });
    const isHost = event.organizer.toString() === req.userId;
    const isAuthor = comment.user.toString() === req.userId;
    if (!isHost && !isAuthor && req.userRole !== "admin") {
      return res
        .status(403)
        .json({ message: "Not allowed to delete this comment" });
    }
    event.comments.pull(comment._id);
    await event.save();
    res.json({ message: "Comment deleted" });
  } catch (err) {
    sendError(res, err);
  }
});
export default router;
