import jwt from "jsonwebtoken";
import User from "../models/User.js";

// Checks the token AND that the account still exists and isn't suspended.
// Sets req.userId and req.userRole ("user" or "admin").
const auth = async (req, res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ message: "No token provided" });
  }
  let decoded;
  try {
    decoded = jwt.verify(header.split(" ")[1], process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
  } catch {
    return res.status(401).json({ message: "token invalid or expired" });
  }
  try {
    const user = await User.findById(decoded.id).select("role banned passwordChangedAt");
    if (!user) return res.status(401).json({ message: "Please log in again" });
    if (user.banned) {
      return res
        .status(403)
        .json({ message: "This account has been suspended" });
    }
    // a password change logs out every older session
    if (
      user.passwordChangedAt &&
      decoded.iat < Math.floor(user.passwordChangedAt.getTime() / 1000)
    ) {
      return res.status(401).json({ message: "Please log in again" });
    }
    req.userId = decoded.id;
    req.userRole = user.role || "user";
    next();
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Something went wrong" });
  }
};

// Like auth, but never blocks: logged-out visitors just have no req.userId.
// Used on public pages that show a little extra for logged-in users.
export const optionalAuth = (req, res, next) => {
  const header = req.headers.authorization;
  if (header && header.startsWith("Bearer ")) {
    try {
      req.userId = jwt.verify(header.split(" ")[1], process.env.JWT_SECRET, {
        algorithms: ["HS256"],
      }).id;
    } catch {
      // bad or expired token: treat as logged out
    }
  }
  next();
};

// Use after auth: only admins get through
export const requireAdmin = (req, res, next) => {
  if (req.userRole !== "admin") {
    return res.status(403).json({ message: "Admins only" });
  }
  next();
};
export default auth;
