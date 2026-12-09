import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: { type: String, required: true },
    // "admin" can only be given from the terminal (npm run make-admin),
    // never through the website, so nobody can promote themselves.
    role: { type: String, enum: ["user", "admin"], default: "user" },
    // suspended accounts can't log in or do anything
    banned: { type: Boolean, default: false },
    // email me about tickets, payments and messages (security emails always send)
    emailNotifications: { type: Boolean, default: true },
    // password reset: only a hash of the emailed token is stored, never the token
    resetTokenHash: { type: String, select: false },
    resetTokenExpires: { type: Date, select: false },
    resetRequestedAt: { type: Date, select: false },
    // logins from before this moment stop working (set when the password changes)
    passwordChangedAt: { type: Date },
  },
  { timestamps: true },
);
export default mongoose.model("User", userSchema);
