import mongoose from "mongoose";

// One ticket = one person going to one event.
// The unique index on (event, user) is what guarantees "one ticket per person",
// even when two requests from the same user arrive at the same moment.
//
// Free events: the ticket is "approved" straight away.
// Paid events: it starts as "pending" with a payment screenshot, and the host
// accepts ("approved") or rejects it after checking the payment.
// Old tickets saved before this field existed count as approved.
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
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "approved",
    },
    // screenshot of the payment (small compressed image). Not loaded unless asked for.
    paymentProof: { type: String, default: "", select: false },
    reference: { type: String, default: "", trim: true, maxlength: 60 },
    rejectReason: { type: String, default: "", trim: true, maxlength: 200 },
    decidedAt: { type: Date, default: null },
    referredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    checkedIn: { type: Boolean, default: false }, // set by the host at the door
    checkedInAt: { type: Date, default: null },
  },
  { timestamps: true },
);
ticketSchema.index({ event: 1, user: 1 }, { unique: true });
ticketSchema.index({ event: 1, status: 1 });

export default mongoose.model("Ticket", ticketSchema);
