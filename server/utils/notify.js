import Notification from "../models/Notification.js";
import { io } from "../configs/socket.js";

// Never throws: a failed notification must not break the main action
export const notify = async ({ to, from, type, ref = "", link = "/" }) => {
  try {
    to = String(to || "");
    if (!to || to === from) return;

    const duplicate = await Notification.findOne({ user: to, actor: from, type, ref, read: false });
    if (duplicate) return;

    const notification = await Notification.create({ user: to, actor: from, type, ref, link });
    await notification.populate("actor", "full_name profile_picture");
    io?.to(to).emit("notification", notification);
  } catch (error) {
    console.log("notify error:", error.message);
  }
};
