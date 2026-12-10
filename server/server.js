import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import connectDB from "./config/db.js";
import authRoutes from "./routes/auth.js";
import eventRoutes from "./routes/events.js";
import notificationRoutes from "./routes/notifications.js";
import messageRoutes from "./routes/messages.js";
import adminRoutes from "./routes/admin.js";
import noMongoOperators from "./middleware/sanitize.js";

dotenv.config();

// Refuse to start with a missing or weak secret
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) {
  console.error("JWT_SECRET is missing or too short (use 16+ random characters)");
  process.exit(1);
}
connectDB();

const app = express();
app.set("trust proxy", 1); // Render sits behind a proxy; needed for real client IPs
app.use(helmet()); // secure headers (no x-powered-by, nosniff, etc.)

// CORS fails closed: if CLIENT_URL is not set, only local dev origins are allowed.
const origins = (
  process.env.CLIENT_URL || "http://localhost:5173,http://localhost:5180"
)
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);
app.use(cors({ origin: origins }));

const limitMessage = { message: "Too many requests, please try again later" };
// general limit for the whole API
app.use(
  "/api",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 600,
    standardHeaders: true,
    legacyHeaders: false,
    message: limitMessage,
  }),
);
// strict limit for login and register (only failed attempts count)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: limitMessage,
});

// Request bodies are limited to 10 KB, except the three routes that carry a
// (compressed) image: creating an event, editing an event, requesting a ticket, setting a background.
const smallBody = express.json({ limit: "10kb" });
const imageBody = express.json({ limit: "700kb" });
const IMAGE_ROUTE = /^(\/([0-9a-f]{24}(\/(tickets|background))?)?)?\/?$/;
app.use((req, res, next) => {
  const isImageRoute =
    (req.method === "POST" || req.method === "PUT") &&
    req.path.startsWith("/api/events") &&
    IMAGE_ROUTE.test(req.path.slice("/api/events".length));
  return (isImageRoute ? imageBody : smallBody)(req, res, next);
});
app.use(noMongoOperators);
app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/admin", adminRoutes);
app.get("/", (req, res) => res.send("EventHub API running"));

// last-resort error handler: never leak internals to the browser
app.use((err, req, res, next) => {
  if (err.type === "entity.too.large") {
    return res.status(413).json({ message: "Request is too large" });
  }
  if (err instanceof SyntaxError) {
    return res.status(400).json({ message: "Invalid JSON" });
  }
  console.error(err);
  res.status(500).json({ message: "Something went wrong" });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
