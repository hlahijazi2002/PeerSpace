import Project from "../models/Project.js";
import { notify } from "../utils/notify.js";

const fields = "full_name username";

const handle = (fn) => async (req, res) => {
  try {
    await fn(req, res, req.auth().userId);
  } catch (error) {
    console.log(error);
    res.status(500).json({ success: false, message: error.message });
  }
};
const fail = (res, status, message) => res.status(status).json({ success: false, message });

export const getProjects = handle(async (req, res, userId) => {
  const projects = await Project.find()
    .populate("owner members requests", fields)
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  // Only the owner can see who asked to join
  const safe = projects.map(({ requests, ...project }) => {
    const isOwner = project.owner?._id === userId;
    return {
      ...project,
      requests: isOwner ? requests : [],
      requested: requests.some((u) => u._id === userId),
    };
  });
  res.json({ success: true, projects: safe });
});

export const addProject = handle(async (req, res, userId) => {
  const { title, description, skills } = req.body;
  if (!title?.trim() || !description?.trim()) return fail(res, 400, "Title and description are required");

  await Project.create({
    owner: userId,
    title,
    description,
    skills: Array.isArray(skills) ? skills.map((s) => String(s).trim()).filter(Boolean).slice(0, 10) : [],
  });
  res.json({ success: true, message: "Project published" });
});

export const joinProject = handle(async (req, res, userId) => {
  const project = await Project.findOneAndUpdate(
    { _id: req.params.id, owner: { $ne: userId }, members: { $ne: userId } },
    { $addToSet: { requests: userId } },
  );
  if (!project) return fail(res, 400, "You cannot join this project");
  await notify({ to: project.owner, from: userId, type: "project_request", ref: String(project._id), link: "/projects" });
  res.json({ success: true, message: "Request sent" });
});

export const respondToRequest = handle(async (req, res, userId) => {
  const { memberId, accept } = req.body;
  const update = { $pull: { requests: memberId } };
  if (accept) update.$addToSet = { members: memberId };

  const project = await Project.findOneAndUpdate(
    { _id: req.params.id, owner: userId, requests: memberId },
    update,
  );
  if (!project) return fail(res, 404, "Request not found");
  if (accept) await notify({ to: memberId, from: userId, type: "project_accepted", ref: String(project._id), link: "/projects" });
  res.json({ success: true, message: accept ? "Member accepted" : "Request rejected" });
});

export const deleteProject = handle(async (req, res, userId) => {
  const project = await Project.findOneAndDelete({ _id: req.params.id, owner: userId });
  if (!project) return fail(res, 404, "Project not found");
  res.json({ success: true, message: "Project deleted" });
});
