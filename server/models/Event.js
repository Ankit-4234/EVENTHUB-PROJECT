import mongoose from "mongoose";

// Only allow http(s) links, so nobody can store a javascript: URL
const isHttpUrl = (v) => !v || /^https?:\/\/\S+$/i.test(v);
const urlRule = {
  validator: isHttpUrl,
  message: "Links must start with http:// or https://",
};

const commentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true },
    text: {
      type: String,
      required: [true, "Comment can't be empty"],
      trim: true,
      maxlength: [500, "Comment is too long (max 500 characters)"],
    },
  },
  { timestamps: true },
);
const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Please enter an event title"],
      trim: true,
      maxlength: [100, "Title is too long (max 100 characters)"],
    },
    description: {
      type: String,
      required: [true, "Please describe your event"],
      trim: true,
      maxlength: [2000, "Description is too long (max 2000 characters)"],
    },
    category: {
      type: String,
      required: [true, "Please choose a category"],
      enum: {
        values: [
          "Music",
          "Sports",
          "Tech",
          "Education",
          "Community",
          "Food",
          "Other",
        ],
        message: "Please choose a valid category",
      },
    },
    date: { type: Date, required: [true, "Please pick the event date"] },
    // last day of the event. Always saved (same as date for one-day events).
    // Events created before this field existed have none and end on `date`.
    endDate: { type: Date },
    time: { type: String, required: [true, "Please set the start time"] },
    endTime: { type: String, default: "" },
    location: {
      type: String,
      required: [true, "Please enter the location"],
      trim: true,
      maxlength: [200, "Location is too long (max 200 characters)"],
    },
    // optional link: Google Maps, Zoom, Meet...
    locationUrl: {
      type: String,
      default: "",
      trim: true,
      maxlength: [500, "Location link is too long"],
      validate: urlRule,
    },
    image: {
      type: String,
      default: "",
      trim: true,
      maxlength: [500, "Image link is too long"],
      validate: urlRule,
    },
    // Paid events: QR image attendees scan to pay, plus optional instructions.
    // The image is big, so it is only loaded when asked for (select: false).
    paymentQr: { type: String, default: "", select: false },
    paymentNote: {
      type: String,
      default: "",
      trim: true,
      maxlength: [300, "Payment instructions are too long (max 300 characters)"],
    },
    // Host-chosen picture behind the event page. The image is big, so it is not
    // loaded with the event (select: false) and is served from its own URL.
    backgroundImage: { type: String, default: "", select: false },
    backgroundVersion: { type: Number, default: 0 }, // 0 = no background
    backgroundDim: { type: Number, default: 35, min: 0, max: 80 }, // % darkening
    // 0 = free. Payments aren't connected yet, so tickets are claimed free for now.
    ticketPrice: {
      type: Number,
      default: 0,
      min: [0, "Ticket price can't be negative"],
    },
    // total tickets available (0 = unlimited)
    capacity: {
      type: Number,
      default: 0,
      min: [0, "Tickets available can't be negative"],
    },
    // tickets already claimed. Only changed with atomic $inc, never read-then-save.
    ticketsSold: { type: Number, default: 0, min: 0 },
    organizer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    comments: [commentSchema],
  },
  { timestamps: true },
);
export default mongoose.model("Event", eventSchema);
