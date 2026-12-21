import express from "express";
import { protect, requireAdmin } from "../middlewares/auth.js";
import {
  createReport,
  getStats,
  getReports,
  dismissReport,
  removeContent,
  setBan,
} from "../controllers/reportController.js";

export const reportRouter = express.Router();
reportRouter.post("/", protect, createReport);

export const adminRouter = express.Router();
adminRouter.use(protect, requireAdmin);
adminRouter.get("/stats", getStats);
adminRouter.get("/reports", getReports);
adminRouter.post("/reports/:id/dismiss", dismissReport);
adminRouter.post("/reports/:id/remove", removeContent);
adminRouter.post("/users/:id/ban", setBan(true));
adminRouter.post("/users/:id/unban", setBan(false));
