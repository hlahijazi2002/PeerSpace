import express from "express";
import { protect } from "../middlewares/auth.js";
import { getNotifications, markAllRead } from "../controllers/notificationController.js";

const notificationRouter = express.Router();

notificationRouter.get("/", protect, getNotifications);
notificationRouter.post("/read-all", protect, markAllRead);

export default notificationRouter;
