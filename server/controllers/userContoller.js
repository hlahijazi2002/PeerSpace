import imagekit from "../configs/imageKit.js";
import User from "../models/User.js";
import { notify } from "../utils/notify.js";
import fs from "fs";
import Connection from "../models/Connections.js";
import Post from "../models/Post.js";
import { clerkClient } from "@clerk/express";
import { inngest } from "../inggest/index.js";
// Get user data using userId
export const getUserData = async (req, res) => {
  try {
    const { userId } = req.auth();

    if (!userId) {
      return res.json({ success: false, message: "Not authenticated" });
    }

    let user = await User.findById(userId);

    if (!user) {
      const clerkUser = await clerkClient.users.getUser(userId);
      const email = clerkUser.emailAddresses[0]?.emailAddress || "";
      let username = clerkUser.username || email.split("@")[0];

      const taken = await User.findOne({ username });
      if (taken) {
        username = username + Math.floor(Math.random() * 10000);
      }

      try {
        user = await User.create({
          _id: userId,
          email,
          full_name:
            `${clerkUser.firstName || ""} ${clerkUser.lastName || ""}`.trim() ||
            username,
          username,
          profile_picture: clerkUser.imageUrl,
          bio: "Hey there! I am using PeerSpace",
        });
      } catch (err) {
        if (err.code !== 11000) throw err;
        user = await User.findById(userId);
        if (!user) throw err;
      }
    }

    res.json({ success: true, user });
  } catch (error) {
    console.log(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Update academic info
export const updateAcademicInfo = async (req, res) => {
  try {
    const { userId } = req.auth();
    const { role, university, major, year, skills, interests } = req.body;

    if (!university?.trim() || !major?.trim()) {
      return res.status(400).json({ success: false, message: "University and major are required" });
    }
    if (role === "student" && !year) {
      return res.status(400).json({ success: false, message: "Study year is required" });
    }

    const clean = (list) =>
      Array.isArray(list)
        ? [...new Set(list.map((v) => String(v).trim()).filter(Boolean))].slice(0, 15)
        : [];

    const user = await User.findByIdAndUpdate(
      userId,
      {
        role,
        university,
        major,
        year: role === "student" ? Number(year) : null,
        skills: clean(skills),
        interests: clean(interests),
      },
      { new: true, runValidators: true },
    );

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    res.json({ success: true, user, message: "Academic info saved" });
  } catch (error) {
    console.log(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Update user data
export const updateUserData = async (req, res) => {
  try {
    const { userId } = req.auth();
    let { username, bio, location, full_name } = req.body;

    const tempUser = await User.findById(userId);

    if (!tempUser) {
      return res.json({
        success: false,
        message: "User not found",
      });
    }

    if (!username) {
      username = tempUser.username;
    }

    if (tempUser.username !== username) {
      const existingUser = await User.findOne({ username });

      if (existingUser) {
        username = tempUser.username;
      }
    }

    const updatedData = {
      username,
      bio,
      location,
      full_name,
    };

    const profileImage = req.files?.profile?.[0];
    const coverImage = req.files?.cover?.[0];

    if (profileImage) {
      const buffer = fs.readFileSync(profileImage.path);

      const response = await imagekit.upload({
        file: buffer,
        fileName: profileImage.originalname,
      });

      const url = imagekit.url({
        path: response.filePath,
        transformation: [
          { quality: "auto" },
          { format: "webp" },
          { width: "512" },
        ],
      });

      updatedData.profile_picture = url;
    }

    if (coverImage) {
      const buffer = fs.readFileSync(coverImage.path);

      const response = await imagekit.upload({
        file: buffer,
        fileName: coverImage.originalname,
      });

      const url = imagekit.url({
        path: response.filePath,
        transformation: [
          { quality: "auto" },
          { format: "webp" },
          { width: "1280" },
        ],
      });

      updatedData.cover_photo = url;
    }

    const user = await User.findByIdAndUpdate(userId, updatedData, {
      new: true,
      runValidators: true,
    });

    res.json({
      success: true,
      user,
      message: "Profile updated successfully",
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Discover users using username, email, location, or name
export const discoverUsers = async (req, res) => {
  try {
    const { userId } = req.auth();
    const { input = "", university = "", major = "", year = "" } = req.body;

    const toRegex = (text) =>
      new RegExp(String(text).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");

    const query = { _id: { $ne: userId } };
    if (input.trim()) {
      const regex = toRegex(input);
      query.$or = ["username", "full_name", "location", "skills", "interests"].map(
        (field) => ({ [field]: regex }),
      );
    }
    if (university.trim()) query.university = toRegex(university);
    if (major.trim()) query.major = toRegex(major);
    if (year) query.year = Number(year);

    const searching = Object.keys(query).length > 1;
    let users = await User.find(query).select("-email").limit(searching ? 50 : 500);

    // No search: suggest classmates by what they share with the current user
    if (!searching) {
      const me = await User.findById(userId);
      const lower = (v) => String(v || "").trim().toLowerCase();
      const shared = (mine = [], theirs = []) => {
        const set = new Set(mine.map(lower));
        return theirs.filter((v) => set.has(lower(v))).length;
      };
      const same = (a, b) => (lower(a) && lower(a) === lower(b) ? 1 : 0);
      const score = (u) =>
        3 * same(me?.university, u.university) +
        3 * same(me?.major, u.major) +
        2 * shared(me?.interests, u.interests) +
        shared(me?.skills, u.skills);

      users = users
        .map((u) => ({ u, points: score(u) }))
        .filter((item) => item.points > 0)
        .sort((a, b) => b.points - a.points)
        .slice(0, 12)
        .map((item) => item.u);
    }

    res.json({ success: true, users });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Follow user
export const followUser = async (req, res) => {
  try {
    const { userId } = req.auth();
    const { id } = req.body;

    if (userId === id) {
      return res.json({
        success: false,
        message: "You cannot follow yourself",
      });
    }

    const user = await User.findById(userId);
    const toUser = await User.findById(id);

    if (!user || !toUser) {
      return res.json({
        success: false,
        message: "User not found",
      });
    }

    if (user.following.some((followedId) => followedId.toString() === id)) {
      return res.json({
        success: false,
        message: "You are already following this user",
      });
    }

    user.following.push(id);
    toUser.followers.push(userId);

    await user.save();
    await toUser.save();

    await notify({ to: id, from: userId, type: "follow", link: `/profile/${userId}` });

    res.json({
      success: true,
      message: "Now you are following this user",
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Unfollow user
export const unfollowUser = async (req, res) => {
  try {
    const { userId } = req.auth();
    const { id } = req.body;

    const user = await User.findById(userId);
    const toUser = await User.findById(id);

    if (!user || !toUser) {
      return res.json({
        success: false,
        message: "User not found",
      });
    }

    user.following = user.following.filter(
      (followedId) => followedId.toString() !== id,
    );

    toUser.followers = toUser.followers.filter(
      (followerId) => followerId.toString() !== userId,
    );

    await user.save();
    await toUser.save();

    res.json({
      success: true,
      message: "You no longer follow this user",
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// send connection request

export const sendConnectionRequest = async (req, res) => {
  try {
    const { userId } = req.auth();
    const { id } = req.body;

    if (userId === id) {
      return res.json({
        success: false,
        message: "You cannot connect with yourself",
      });
    }

    const toUser = await User.findById(id);

    if (!toUser) {
      return res.json({
        success: false,
        message: "User not found",
      });
    }

    const last24Hours = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const requestCount = await Connection.countDocuments({
      from_user_id: userId,
      created_at: { $gt: last24Hours },
    });

    if (requestCount >= 20) {
      return res.json({
        success: false,
        message:
          "You have sent more than 20 connection requests in the last 24 hours",
      });
    }

    const existingConnection = await Connection.findOne({
      $or: [
        { from_user_id: userId, to_user_id: id },
        { from_user_id: id, to_user_id: userId },
      ],
    });

    if (existingConnection) {
      if (existingConnection.status === "accepted") {
        return res.json({
          success: true,
          message: "You are already connected",
        });
      }

      if (existingConnection.from_user_id === userId) {
        return res.json({
          success: true,
          message: "Connection request already sent",
        });
      }

      return res.json({
        success: false,
        message: "This user has already sent you a connection request",
      });
    }

    const newConnection = await Connection.create({
      from_user_id: userId,
      to_user_id: id,
    });

    await notify({ to: id, from: userId, type: "connection_request", link: "/connections" });

    await inngest.send({
      name: "app/connection-request",
      data: { connectionId: newConnection._id },
    });

    return res.json({
      success: true,
      message: "Connection request sent successfully",
    });
  } catch (error) {
    console.log("Send Connection Request Error:", error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// get user connections

export const getUserConnections = async (req, res) => {
  try {
    const { userId } = req.auth();

    const user = await User.findById(userId).populate(
      "connections followers following",
    );

    if (!user) {
      return res.json({
        success: false,
        message: "User not found",
      });
    }

    const pendingConnections = await Connection.find({
      to_user_id: userId,
      status: "pending",
    }).populate("from_user_id");

    const sentRequests = await Connection.find({
      from_user_id: userId,
      status: "pending",
    }).select("to_user_id");

    res.json({
      success: true,
      sentRequests: sentRequests.map((connection) => connection.to_user_id),
      connections: user.connections,
      followers: user.followers,
      following: user.following,
      pendingConnections: pendingConnections.map(
        (connection) => connection.from_user_id,
      ),
    });
  } catch (error) {
    console.log("Get User Connections Error:", error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Accept Connection Request

export const acceptConnectionRequest = async (req, res) => {
  try {
    const { userId } = req.auth();
    const { id } = req.body;

    const connection = await Connection.findOne({
      from_user_id: id,
      to_user_id: userId,
      status: "pending",
    });

    if (!connection) {
      return res.json({
        success: false,
        message: "Connection request not found",
      });
    }

    const user = await User.findById(userId);
    const toUser = await User.findById(id);

    if (!user || !toUser) {
      return res.json({
        success: false,
        message: "User not found",
      });
    }

    if (!user.connections.includes(id)) {
      user.connections.push(id);
    }

    if (!toUser.connections.includes(userId)) {
      toUser.connections.push(userId);
    }

    await user.save();
    await toUser.save();

    connection.status = "accepted";
    await connection.save();

    await notify({ to: id, from: userId, type: "connection_accepted", link: `/profile/${userId}` });

    return res.json({
      success: true,
      message: "Connection accepted successfully",
    });
  } catch (error) {
    console.log("Accept Connection Error:", error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const getUserProfile = async (req, res) => {
  try {
    const { profileId } = req.body;
    const profile = await User.findById(profileId).select("-email");
    if (!profile) {
      return res.json({ success: false, message: "Profile not found" });
    }
    const posts = await Post.find({ user: profileId }).populate("user", "-email");
    res.json({ success: true, profile, posts });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};
