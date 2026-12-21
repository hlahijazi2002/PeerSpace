import mongoose from "mongoose";

const reportSchema = new mongoose.Schema(
  {
    reporter: { type: String, ref: "User", required: true },
    targetType: { type: String, enum: ["post", "resource", "project", "user"], required: true },
    targetId: { type: String, required: true },
    reason: { type: String, enum: ["spam", "inappropriate", "harassment", "copyright", "other"], required: true },
    details: { type: String, trim: true, maxlength: 500, default: "" },
    status: { type: String, enum: ["open", "resolved"], default: "open" },
  },
  { timestamps: true },
);

reportSchema.index({ reporter: 1, targetType: 1, targetId: 1 }, { unique: true });

export default mongoose.model("Report", reportSchema);
