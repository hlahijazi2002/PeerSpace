import Notification from "../models/Notification.js";

export const getNotifications = async (req, res) => {
  try {
    const { userId } = req.auth();
    const [notifications, unread] = await Promise.all([
      Notification.find({ user: userId })
        .populate("actor", "full_name profile_picture")
        .sort({ createdAt: -1 })
        .limit(50),
      Notification.countDocuments({ user: userId, read: false }),
    ]);
    res.json({ success: true, notifications, unread });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const markAllRead = async (req, res) => {
  try {
    const { userId } = req.auth();
    await Notification.updateMany({ user: userId, read: false }, { read: true });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
