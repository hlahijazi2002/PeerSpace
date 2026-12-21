import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    user: { type: String, ref: "User", required: true },
    actor: { type: String, ref: "User", required: true },
    type: {
      type: String,
      enum: [
        "like",
        "comment",
        "repost",
        "follow",
        "connection_request",
        "connection_accepted",
        "project_request",
        "project_accepted",
      ],
      required: true,
    },
    ref: { type: String, default: "" },
    link: { type: String, default: "/" },
    read: { type: Boolean, default: false },
  },
  { timestamps: true },
);

notificationSchema.index({ user: 1, createdAt: -1 });
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 60 });

export default mongoose.model("Notification", notificationSchema);
