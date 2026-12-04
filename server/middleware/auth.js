import jwt from "jsonwebtoken";

const auth = (req, res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ message: "No token provided" });
  }
  const token = header.split(" ")[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.id;
    next();
  } catch (err) {
    return res.status(401).json({ message: "token invalid or expired" });
  }
};

// Like auth, but never blocks: logged-out visitors just have no req.userId.
// Used on public pages that show a little extra for logged-in users.
export const optionalAuth = (req, res, next) => {
  const header = req.headers.authorization;
  if (header && header.startsWith("Bearer ")) {
    try {
      req.userId = jwt.verify(header.split(" ")[1], process.env.JWT_SECRET).id;
    } catch {
      // bad or expired token: treat as logged out
    }
  }
  next();
};
export default auth;
