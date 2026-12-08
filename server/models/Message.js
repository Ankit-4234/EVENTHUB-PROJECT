import mongoose from "mongoose";

// A direct message between an attendee and the host, about one event.
const messageSchema = new mongoose.Schema(
  {
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      required: true,
    },
    from: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    to: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    text: {
      type: String,
      required: [true, "Message can't be empty"],
      trim: true,
      maxlength: [500, "Message is too long (max 500 characters)"],
    },
    read: { type: Boolean, default: false },
  },
  { timestamps: true },
);
messageSchema.index({ event: 1, from: 1, to: 1, createdAt: 1 });
messageSchema.index({ to: 1, read: 1 });

export default mongoose.model("Message", messageSchema);
