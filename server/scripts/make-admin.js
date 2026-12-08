// Gives an existing account admin rights. Run from the terminal:
//   npm run make-admin -- you@example.com
import dotenv from "dotenv";
import mongoose from "mongoose";
import User from "../models/User.js";

dotenv.config();
const email = (process.argv[2] || "").trim().toLowerCase();
if (!email) {
  console.error("Usage: npm run make-admin -- you@example.com");
  process.exit(1);
}
if (!process.env.MONGO_URI) {
  console.error("MONGO_URI is not set");
  process.exit(1);
}
await mongoose.connect(process.env.MONGO_URI);
const user = await User.findOneAndUpdate(
  { email },
  { role: "admin" },
  { returnDocument: "after" },
);
console.log(
  user
    ? `Done: ${user.email} is now an admin.`
    : "No user with that email. Register on the website first, then run this again.",
);
await mongoose.disconnect();
