import mongoose from "mongoose";

const resourceSchema = new mongoose.Schema(
  {
    user: { type: String, ref: "User", required: true },
    title: { type: String, required: true, trim: true, maxlength: 150 },
    course: { type: String, required: true, trim: true, maxlength: 100 },
    type: { type: String, enum: ["summary", "exam", "slides", "other"], default: "summary" },
    ratings: [
      {
        _id: false,
        user: { type: String, required: true },
        value: { type: Number, min: 1, max: 5, required: true },
      },
    ],
    saves: [{ type: String }],
    file_url: { type: String, required: true },
    file_id: { type: String, required: true },
  },
  { timestamps: true },
);

export default mongoose.model("Resource", resourceSchema);
