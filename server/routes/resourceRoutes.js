import express from "express";
import multer from "multer";
import { protect } from "../middlewares/auth.js";
import { addResource, getResources, deleteResource, rateResource, toggleSave } from "../controllers/resourceController.js";

const upload = multer({
  storage: multer.diskStorage({}),
  limits: { fileSize: 4 * 1024 * 1024 },
}).single("file");

const uploadPdf = (req, res, next) =>
  upload(req, res, (error) =>
    error
      ? res.status(400).json({
          success: false,
          message: error.code === "LIMIT_FILE_SIZE" ? "File size must not exceed 4 MB." : error.message,
        })
      : next(),
  );

const resourceRouter = express.Router();

resourceRouter.get("/", protect, getResources);
resourceRouter.post("/", protect, uploadPdf, addResource);
resourceRouter.post("/:id/rate", protect, rateResource);
resourceRouter.post("/:id/save", protect, toggleSave);
resourceRouter.delete("/:id", protect, deleteResource);

export default resourceRouter;
