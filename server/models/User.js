import mongoose from "mongoose";
const userSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    email: { type: String, required: true },
    full_name: { type: String, required: true },
    username: { type: String, unique: true },
    bio: { type: String, default: "Hey there! I am using PeerSpace" },
    profile_picture: { type: String, default: "" },
    cover_photo: { type: String, default: "" },
    location: { type: String, default: "" },
    isVerified: { type: Boolean, default: false },
    universityEmail: { type: String, lowercase: true, trim: true, select: false, unique: true, sparse: true },
    verification: {
      pendingEmail: { type: String, select: false },
      codeHash: { type: String, select: false },
      expiresAt: { type: Date, select: false },
      sentAt: { type: Date, select: false },
      attempts: { type: Number, default: 0, select: false },
    },
    accessRole: { type: String, enum: ["user", "admin"], default: "user" },
    isBanned: { type: Boolean, default: false },
    role: { type: String, enum: ["student", "graduate"], default: "student" },
    university: { type: String, trim: true, maxlength: 100, default: "" },
    major: { type: String, trim: true, maxlength: 100, default: "" },
    year: { type: Number, min: 1, max: 7, default: null },
    skills: [{ type: String, trim: true, maxlength: 40 }],
    interests: [{ type: String, trim: true, maxlength: 40 }],
    followers: [{ type: String, ref: "User" }],
    following: [{ type: String, ref: "User" }],
    connections: [{ type: String, ref: "User" }],
  },
  { timestamps: true, minimize: false },
);

const User = mongoose.model("User", userSchema);

export default User;
