import mongoose from "mongoose";

// One ticket = one person going to one event.
// The unique index on (event, user) is what guarantees "one ticket per person",
// even when two requests from the same user arrive at the same moment.
const ticketSchema = new mongoose.Schema(
  {
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    code: { type: String, required: true, unique: true },
    price: { type: Number, default: 0 }, // price at the time of claiming
  },
  { timestamps: true },
);
ticketSchema.index({ event: 1, user: 1 }, { unique: true });

export default mongoose.model("Ticket", ticketSchema);
