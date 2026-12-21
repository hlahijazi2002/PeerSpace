import express from "express";
import { protect } from "../middlewares/auth.js";
import {
  getProjects,
  addProject,
  joinProject,
  respondToRequest,
  deleteProject,
} from "../controllers/projectController.js";

const projectRouter = express.Router();

projectRouter.get("/", protect, getProjects);
projectRouter.post("/", protect, addProject);
projectRouter.post("/:id/join", protect, joinProject);
projectRouter.post("/:id/respond", protect, respondToRequest);
projectRouter.delete("/:id", protect, deleteProject);

export default projectRouter;
