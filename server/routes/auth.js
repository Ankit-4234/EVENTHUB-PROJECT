import express from "express";
import crypto from "crypto";
import rateLimit from "express-rate-limit";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import auth from "../middleware/auth.js";
import { emailUser } from "../utils/emails.js";
import { emailEnabled, siteUrl } from "../utils/mailer.js";
import * as templates from "../utils/emailTemplates.js";

const router = express.Router();
const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    algorithm: "HS256",
    expiresIn: "7d",
  });

const isString = (v) => typeof v === "string";
const publicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role || "user",
});
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Compared against when the email doesn't exist, so a wrong email and a wrong
// password take the same time (stops people discovering which emails exist).
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 12);

router.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body || {};
    if (![name, email, password].every(isString)) {
      return res.status(400).json({ message: "All fields are required" });
    }
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanName || !cleanEmail || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }
    if (cleanName.length > 60) {
      return res.status(400).json({ message: "Name is too long (max 60)" });
    }
    if (cleanEmail.length > 254 || !EMAIL_RE.test(cleanEmail)) {
      return res.status(400).json({ message: "Please enter a valid email" });
    }
    if (password.length < 8) {
      return res
        .status(400)
        .json({ message: "Password must be at least 8 characters" });
    }
    if (password.length > 72) {
      return res
        .status(400)
        .json({ message: "Password must be 72 characters or fewer" });
    }
    const existing = await User.findOne({ email: cleanEmail });
    if (existing) {
      return res.status(400).json({ message: "Email already registered" });
    }
    const hashedPassword = await bcrypt.hash(password, 12);
    const user = await User.create({
      name: cleanName,
      email: cleanEmail,
      password: hashedPassword,
    });
    emailUser(user._id, (u) => templates.welcome({ name: u.name }));
    res.status(201).json({
      token: generateToken(user._id),
      user: publicUser(user),
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ message: "Email already registered" });
    }
    console.error(err);
    res.status(500).json({ message: "Something went wrong" });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!isString(email) || !isString(password)) {
      return res
        .status(400)
        .json({ message: "Email and password are required" });
    }
    const user = await User.findOne({ email: email.trim().toLowerCase() });
    const passwordOk = await bcrypt.compare(
      password,
      user ? user.password : DUMMY_HASH,
    );
    if (!user || !passwordOk) {
      return res.status(401).json({ message: "Invalid email or password" });
    }
    if (user.banned) {
      return res
        .status(403)
        .json({ message: "This account has been suspended" });
    }
    res.json({
      token: generateToken(user._id),
      user: publicUser(user),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Something went wrong" });
  }
});

router.get("/me", auth, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select("-password -passwordChangedAt");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Something went wrong" });
  }
});
const sha256 = (text) => crypto.createHash("sha256").update(text).digest("hex");
// Reset requests are limited even when they succeed (5 per hour per IP)
const forgotLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many reset requests. Please try again later." },
});

// Step 1: "I forgot my password". The answer is always the same, so nobody
// can use this form to find out which emails have an account.
router.post("/forgot-password", forgotLimiter, async (req, res) => {
  const generic = {
    message: "If that email has an account, we've sent a link to reset the password.",
  };
  try {
    const { email } = req.body || {};
    if (!isString(email) || !email.trim()) {
      return res.status(400).json({ message: "Please enter your email" });
    }
    const user = await User.findOne({ email: email.trim().toLowerCase() }).select(
      "name banned resetRequestedAt",
    );
    const tooSoon =
      user?.resetRequestedAt && Date.now() - user.resetRequestedAt.getTime() < 60 * 1000;
    if (user && !user.banned && !tooSoon) {
      const token = crypto.randomBytes(32).toString("hex");
      await User.updateOne(
        { _id: user._id },
        {
          resetTokenHash: sha256(token),
          resetTokenExpires: new Date(Date.now() + 60 * 60 * 1000), // 1 hour
          resetRequestedAt: new Date(),
        },
      );
      const url = `${siteUrl()}/reset-password?token=${token}`;
      if (!emailEnabled()) console.log("[email off] password reset link:", url);
      emailUser(user._id, (u) => templates.passwordReset({ name: u.name, url }), {
        always: true,
      });
    }
    res.json(generic);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Something went wrong" });
  }
});

// Step 2: the emailed link brings the token back with a new password.
router.post("/reset-password", async (req, res) => {
  try {
    const { token, password } = req.body || {};
    const invalid = { message: "This reset link is invalid or has expired" };
    if (!isString(token) || !/^[0-9a-f]{64}$/.test(token) || !isString(password)) {
      return res.status(400).json(invalid);
    }
    if (password.length < 8) {
      return res
        .status(400)
        .json({ message: "Password must be at least 8 characters" });
    }
    if (password.length > 72) {
      return res
        .status(400)
        .json({ message: "Password must be 72 characters or fewer" });
    }
    const user = await User.findOne({
      resetTokenHash: sha256(token),
      resetTokenExpires: { $gt: new Date() },
    }).select("_id");
    if (!user) return res.status(400).json(invalid);

    await User.updateOne(
      { _id: user._id },
      {
        $set: {
          password: await bcrypt.hash(password, 12),
          passwordChangedAt: new Date(), // logs out older sessions
        },
        $unset: { resetTokenHash: "", resetTokenExpires: "" }, // the link works once
      },
    );
    emailUser(user._id, (u) => templates.passwordChanged({ name: u.name }), {
      always: true,
    });
    res.json({ message: "Password changed. You can log in now." });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Something went wrong" });
  }
});

// Turn notification emails on or off
router.patch("/preferences", auth, async (req, res) => {
  try {
    if (typeof req.body?.emailNotifications !== "boolean") {
      return res.status(400).json({ message: "Invalid setting" });
    }
    await User.updateOne(
      { _id: req.userId },
      { emailNotifications: req.body.emailNotifications },
    );
    res.json({ emailNotifications: req.body.emailNotifications });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Something went wrong" });
  }
});
// Change my name
router.patch("/profile", auth, async (req, res) => {
  try {
    const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    if (!name) return res.status(400).json({ message: "Please enter your name" });
    if (name.length > 60) {
      return res.status(400).json({ message: "Name is too long (max 60)" });
    }
    await User.updateOne({ _id: req.userId }, { name });
    res.json({ name });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Something went wrong" });
  }
});

// Change my password (needs the current one). Every other login stops working,
// and this device gets a fresh token so it stays logged in.
router.post("/change-password", auth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (!isString(currentPassword) || !isString(newPassword)) {
      return res.status(400).json({ message: "All fields are required" });
    }
    if (newPassword.length < 8) {
      return res
        .status(400)
        .json({ message: "Password must be at least 8 characters" });
    }
    if (newPassword.length > 72) {
      return res
        .status(400)
        .json({ message: "Password must be 72 characters or fewer" });
    }
    const user = await User.findById(req.userId);
    if (!user || !(await bcrypt.compare(currentPassword, user.password))) {
      return res.status(400).json({ message: "Your current password is wrong" });
    }
    if (currentPassword === newPassword) {
      return res
        .status(400)
        .json({ message: "Choose a password that is different from the current one" });
    }
    await User.updateOne(
      { _id: user._id },
      {
        password: await bcrypt.hash(newPassword, 12),
        passwordChangedAt: new Date(),
      },
    );
    emailUser(user._id, (u) => templates.passwordChanged({ name: u.name }), {
      always: true,
    });
    res.json({ token: generateToken(user._id), message: "Password changed" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Something went wrong" });
  }
});

// Log out every other device (this one gets a new token and stays logged in)
router.post("/logout-all", auth, async (req, res) => {
  try {
    await User.updateOne({ _id: req.userId }, { passwordChangedAt: new Date() });
    res.json({ token: generateToken(req.userId), message: "Other devices logged out" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Something went wrong" });
  }
});
export default router;
