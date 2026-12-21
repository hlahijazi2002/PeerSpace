import User from "../models/User.js";

export const protect = async (req, res, next) => {
  try {
    const { userId } = await req.auth();
    if (!userId) {
      return res.json({ success: false, message: "not authentication" });
    }

    const account = await User.findById(userId).select("isBanned accessRole");
    if (account?.isBanned) {
      return res.status(403).json({ success: false, message: "Your account has been suspended" });
    }
    req.isAdmin = account?.accessRole === "admin";
    next();
  } catch (error) {
    res.json({ success: false, message: error.message });
  }
};

export const requireAdmin = (req, res, next) => {
  if (!req.isAdmin) {
    return res.status(403).json({ success: false, message: "Admins only" });
  }
  next();
};
