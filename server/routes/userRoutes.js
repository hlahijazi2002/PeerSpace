import express from "express";
import {
  acceptConnectionRequest,
  discoverUsers,
  getUserConnections,
  sendConnectionRequest,
} from "../controllers/userContoller.js";
import { protect } from "../middlewares/auth.js";
import { sendCode, confirmCode } from "../controllers/verificationController.js";
import { upload } from "../configs/multer.js";
import {
  followUser,
  getUserData,
  unfollowUser,
  updateUserData,
  updateAcademicInfo,
  getUserProfile,
} from "../controllers/userContoller.js";
import { getUserRecentMessages } from "../controllers/messageController.js";

const userRouter = express.Router();

userRouter.get("/data", protect, getUserData);
userRouter.post(
  "/update",
  upload.fields([
    { name: "profile", maxCount: 1 },
    { name: "cover", maxCount: 1 },
  ]),
  protect,
  updateUserData,
);

userRouter.post("/academic", protect, updateAcademicInfo);
userRouter.post("/verify/send", protect, sendCode);
userRouter.post("/verify/confirm", protect, confirmCode);

userRouter.post("/discover", protect, discoverUsers);

userRouter.post("/follow", protect, followUser);

userRouter.post("/unfollow", protect, unfollowUser);

userRouter.post("/connect", protect, sendConnectionRequest);

userRouter.post("/accept", protect, acceptConnectionRequest);

userRouter.get("/connections", protect, getUserConnections);

userRouter.post("/profiles", protect, getUserProfile);

userRouter.post("/recent-messages", protect, getUserRecentMessages);

export default userRouter;
