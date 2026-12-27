// Removes everything that points to users who no longer exist (orphans).
//   node cleanup.js
import "dotenv/config";
import mongoose from "mongoose";
import User from "./models/User.js";
import Post from "./models/Post.js";
import Comment from "./models/Comment.js";
import Repost from "./models/Repost.js";
import Story from "./models/Story.js";
import Message from "./models/Message.js";
import Connection from "./models/Connections.js";
import Resource from "./models/Resource.js";
import Project from "./models/Project.js";
import Report from "./models/Report.js";
import Notification from "./models/Notification.js";
import imageKit from "./configs/imageKit.js";

await mongoose.connect(`${process.env.MONGO_URL}/peerspace`);

const alive = new Set((await User.find().select("_id").lean()).map((u) => u._id));
const gone = (ids) => [...new Set(ids.flat())].filter((id) => id && !alive.has(String(id)));
const report = (name, result) => console.log(`${name}: ${result.deletedCount ?? result.modifiedCount ?? 0}`);

// 1. Delete documents that belong to a missing user
const owned = [
  ["Posts", Post, ["user"]],
  ["Stories", Story, ["user"]],
  ["Comments", Comment, ["user"]],
  ["Reposts", Repost, ["user"]],
  ["Messages", Message, ["from_user_id", "to_user_id"]],
  ["Connections", Connection, ["from_user_id", "to_user_id"]],
  ["Projects", Project, ["owner"]],
  ["Reports", Report, ["reporter"]],
  ["Notifications", Notification, ["user", "actor"]],
];
for (const [name, Model, fields] of owned) {
  const dead = gone(await Promise.all(fields.map((f) => Model.distinct(f))));
  report(name, await Model.deleteMany({ $or: fields.map((f) => ({ [f]: { $in: dead } })) }));
}

for (const r of await Resource.find({ user: { $nin: [...alive] } })) {
  await imageKit.deleteFile(r.file_id).catch((e) => console.log("ImageKit:", e.message));
  await Resource.deleteOne({ _id: r._id });
  console.log("Resource removed:", r.title);
}

// 2. Delete comments, reposts and notifications of posts that no longer exist
const posts = new Set((await Post.find().select("_id").lean()).map((p) => String(p._id)));
for (const [name, Model, field] of [["Comments on missing posts", Comment, "post"], ["Reposts of missing posts", Repost, "post"]]) {
  const dead = (await Model.distinct(field)).filter((id) => !posts.has(String(id)));
  report(name, await Model.deleteMany({ [field]: { $in: dead } }));
}

// 3. Remove missing users from lists
const lists = async (Model, paths) => {
  const dead = gone(await Promise.all(paths.map((p) => Model.distinct(p))));
  if (!dead.length) return;
  const pull = Object.fromEntries(paths.map((p) => [p.split(".")[0], p.includes(".") ? { user: { $in: dead } } : { $in: dead }]));
  report(`Lists in ${Model.modelName}`, await Model.updateMany({}, { $pull: pull }));
};
await lists(User, ["followers"]);
await lists(User, ["following"]);
await lists(User, ["connections"]);
await lists(Post, ["likes_count"]);
await lists(Project, ["members"]);
await lists(Project, ["requests"]);
await lists(Resource, ["saves"]);
await lists(Resource, ["ratings.user"]);

console.log("Cleanup finished");
await mongoose.disconnect();
