import mongoose from "mongoose";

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
    time: { type: String, required: [true, "Please set the start time"] },
    location: {
      type: String,
      required: [true, "Please enter the location"],
      trim: true,
    },
    image: { type: String, default: "", trim: true },
    capacity: {
      type: Number,
      default: 0,
      min: [0, "Capacity can't be negative"],
    },
    organizer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    attendees: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    comments: [commentSchema],
  },
  { timestamps: true },
);
export default mongoose.model("Event", eventSchema);
