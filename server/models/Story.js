import mongoose from "mongoose";

const storySchema = new mongoose.Schema(
  {
    user: { type: String, ref: "User", required: true },
    content: { type: String },
    media: [{ type: String }],
    media_type: {
      type: String,
      enum: ["text", "image", "video"],
      required: true,
    },
    views_count: [{ type: String, ref: "User" }],
    background_color: { type: String },
  },
  { timestamps: true, minimize: false },
);

// Stories disappear 24 hours after they are created (MongoDB removes them automatically)
storySchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 });

const Story = mongoose.model("Story", storySchema);

export default Story;
