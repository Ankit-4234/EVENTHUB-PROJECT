import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    }, // who receives it
    type: {
      type: String,
      enum: [
        "joined",
        "request",
        "approved",
        "rejected",
        "referral",
        "message",
        "removed",
      ],
      required: true,
    },
    text: { type: String, required: true, maxlength: 300 },
    event: { type: mongoose.Schema.Types.ObjectId, ref: "Event" },
    eventTitle: { type: String, default: "" },
    read: { type: Boolean, default: false },
  },
  { timestamps: true },
);
notificationSchema.index({ user: 1, createdAt: -1 });
// notifications clean themselves up after 60 days
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 60 });

export default mongoose.model("Notification", notificationSchema);
