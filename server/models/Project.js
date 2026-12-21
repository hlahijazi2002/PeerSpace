import mongoose from "mongoose";

const projectSchema = new mongoose.Schema(
  {
    owner: { type: String, ref: "User", required: true },
    title: { type: String, required: true, trim: true, maxlength: 150 },
    description: { type: String, required: true, trim: true, maxlength: 1000 },
    skills: [{ type: String, trim: true, maxlength: 40 }],
    requests: [{ type: String, ref: "User" }],
    members: [{ type: String, ref: "User" }],
  },
  { timestamps: true },
);

export default mongoose.model("Project", projectSchema);
