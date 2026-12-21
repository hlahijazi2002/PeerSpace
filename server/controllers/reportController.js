import imageKit from "../configs/imageKit.js";
import Post from "../models/Post.js";
import Comment from "../models/Comment.js";
import Repost from "../models/Repost.js";
import Resource from "../models/Resource.js";
import Project from "../models/Project.js";
import User from "../models/User.js";
import Report from "../models/Report.js";

const fail = (res, status, message) => res.status(status).json({ success: false, message });
const handle = (fn) => async (req, res) => {
  try {
    await fn(req, res, req.auth().userId);
  } catch (error) {
    console.log(error);
    fail(res, 500, error.message);
  }
};

// Each target type: its model, how to find its author, and a short preview
const targets = {
  post: { model: Post, author: (d) => d.user, preview: (d) => (d.content || "[image post]").slice(0, 200) },
  resource: { model: Resource, author: (d) => d.user, preview: (d) => `${d.title} (${d.course})` },
  project: { model: Project, author: (d) => d.owner, preview: (d) => d.title },
  user: { model: User, author: (d) => d._id, preview: (d) => `${d.full_name} @${d.username}` },
};

export const createReport = handle(async (req, res, userId) => {
  const { targetType, targetId, reason, details } = req.body;
  const target = targets[targetType];
  if (!target) return fail(res, 400, "Invalid report type");

  const doc = await target.model.findById(String(targetId));
  if (!doc) return fail(res, 404, "Content not found");
  if (target.author(doc) === userId) return fail(res, 400, "You cannot report your own content");

  try {
    await Report.create({ reporter: userId, targetType, targetId: String(targetId), reason, details });
  } catch (error) {
    if (error.code === 11000) return fail(res, 400, "You already reported this");
    throw error;
  }
  res.json({ success: true, message: "Report sent. Thank you." });
});

export const getStats = handle(async (req, res) => {
  const [users, banned, posts, resources, projects, openReports] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ isBanned: true }),
    Post.countDocuments(),
    Resource.countDocuments(),
    Project.countDocuments(),
    Report.countDocuments({ status: "open" }),
  ]);
  res.json({ success: true, stats: { users, banned, posts, resources, projects, openReports } });
});

export const getReports = handle(async (req, res) => {
  const reports = await Report.find({ status: "open" })
    .populate("reporter", "full_name username")
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  const items = await Promise.all(
    reports.map(async (report) => {
      const target = targets[report.targetType];
      const doc = await target.model.findById(report.targetId).lean();
      const authorId = doc ? target.author(doc) : null;
      const author = authorId ? await User.findById(authorId).select("full_name username isBanned accessRole").lean() : null;
      return { ...report, preview: doc ? target.preview(doc) : "[already deleted]", author };
    }),
  );
  res.json({ success: true, reports: items });
});

export const dismissReport = handle(async (req, res) => {
  await Report.findByIdAndUpdate(req.params.id, { status: "resolved" });
  res.json({ success: true, message: "Report dismissed" });
});

export const removeContent = handle(async (req, res) => {
  const report = await Report.findById(req.params.id);
  if (!report) return fail(res, 404, "Report not found");

  const { targetType, targetId } = report;
  if (targetType === "user") return fail(res, 400, "Ban the user instead");

  if (targetType === "post") {
    await Promise.all([Comment.deleteMany({ post: targetId }), Repost.deleteMany({ post: targetId })]);
  }
  if (targetType === "resource") {
    const resource = await Resource.findById(targetId);
    if (resource) await imageKit.deleteFile(resource.file_id).catch((e) => console.log(e.message));
  }
  await targets[targetType].model.findByIdAndDelete(targetId);
  await Report.updateMany({ targetType, targetId }, { status: "resolved" });
  res.json({ success: true, message: "Content removed" });
});

export const setBan = (banned) =>
  handle(async (req, res, adminId) => {
    const user = await User.findById(req.params.id);
    if (!user) return fail(res, 404, "User not found");
    if (user.accessRole === "admin" || user._id === adminId) return fail(res, 400, "You cannot ban an admin");

    user.isBanned = banned;
    await user.save();
    res.json({ success: true, message: banned ? "User banned" : "User unbanned" });
  });
