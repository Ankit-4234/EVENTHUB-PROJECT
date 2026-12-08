import express from "express";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import auth from "../middleware/auth.js";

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
    const user = await User.findById(req.userId).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Something went wrong" });
  }
});
export default router;
