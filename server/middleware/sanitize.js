// Blocks MongoDB operator injection. A request whose JSON body or query
// contains a key starting with "$" (like {"email": {"$gt": ""}}) or containing
// "." is rejected before it can reach the database.
const hasBadKey = (value, depth = 0) => {
  if (depth > 6) return true; // absurdly deep objects are never legitimate
  if (Array.isArray(value)) return value.some((v) => hasBadKey(v, depth + 1));
  if (value && typeof value === "object") {
    return Object.entries(value).some(
      ([key, v]) => key.startsWith("$") || key.includes(".") || hasBadKey(v, depth + 1),
    );
  }
  return false;
};

const noMongoOperators = (req, res, next) => {
  if (hasBadKey(req.body) || hasBadKey(req.query)) {
    return res.status(400).json({ message: "Invalid request" });
  }
  next();
};
export default noMongoOperators;
