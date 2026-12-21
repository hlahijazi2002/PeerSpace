import fs from "fs";
import imageKit from "../configs/imageKit.js";
import Resource from "../models/Resource.js";

const fail = (res, status, message) => res.status(status).json({ success: false, message });

export const addResource = async (req, res) => {
  try {
    const { userId } = req.auth();
    const { title, course, type } = req.body;
    if (!req.file) return fail(res, 400, "PDF file is required");
    if (!title?.trim() || !course?.trim()) return fail(res, 400, "Title and course are required");

    const buffer = fs.readFileSync(req.file.path);
    if (buffer.subarray(0, 5).toString() !== "%PDF-") return fail(res, 400, "Only PDF files are allowed");

    const uploaded = await imageKit.upload({
      file: buffer,
      fileName: req.file.originalname,
      folder: "resources",
    });

    await Resource.create({
      user: userId,
      title,
      course,
      type,
      file_url: uploaded.url,
      file_id: uploaded.fileId,
    });
    res.json({ success: true, message: "Resource added" });
  } catch (error) {
    console.log(error);
    fail(res, 500, error.message);
  } finally {
    if (req.file) fs.unlink(req.file.path, () => {});
  }
};

export const getResources = async (req, res) => {
  try {
    const { userId } = req.auth();
    const search = String(req.query.search || "").trim();
    const query = {};
    if (search) {
      const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      query.$or = [{ title: regex }, { course: regex }];
    }
    if (req.query.saved === "1") query.saves = userId;

    const found = await Resource.find(query)
      .populate("user", "full_name username isVerified")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    // Never send the raw lists of who rated or saved
    const resources = found.map(({ ratings = [], saves = [], ...item }) => {
      const count = ratings.length;
      const average = count ? ratings.reduce((sum, r) => sum + r.value, 0) / count : 0;
      return {
        ...item,
        average: Math.round(average * 10) / 10,
        ratingsCount: count,
        myRating: ratings.find((r) => r.user === userId)?.value || 0,
        saved: saves.includes(userId),
        savesCount: saves.length,
      };
    });

    if (req.query.sort === "top") {
      // Weighted score so one 5-star rating does not beat many good ones
      const score = (r) => (r.average * r.ratingsCount + 3 * 2) / (r.ratingsCount + 2);
      resources.sort((x, y) => score(y) - score(x));
    }
    res.json({ success: true, resources });
  } catch (error) {
    fail(res, 500, error.message);
  }
};

export const rateResource = async (req, res) => {
  try {
    const { userId } = req.auth();
    const value = Number(req.body.value);
    if (!Number.isInteger(value) || value < 1 || value > 5) return fail(res, 400, "Rating must be 1 to 5");

    const resource = await Resource.findById(req.params.id).select("user");
    if (!resource) return fail(res, 404, "Resource not found");
    if (resource.user === userId) return fail(res, 400, "You cannot rate your own resource");

    await Resource.updateOne({ _id: resource._id }, { $pull: { ratings: { user: userId } } });
    await Resource.updateOne({ _id: resource._id }, { $push: { ratings: { user: userId, value } } });
    res.json({ success: true, message: "Rating saved" });
  } catch (error) {
    fail(res, 500, error.message);
  }
};

export const toggleSave = async (req, res) => {
  try {
    const { userId } = req.auth();
    const resource = await Resource.findById(req.params.id).select("saves");
    if (!resource) return fail(res, 404, "Resource not found");

    const saved = resource.saves.includes(userId);
    await Resource.updateOne(
      { _id: resource._id },
      saved ? { $pull: { saves: userId } } : { $addToSet: { saves: userId } },
    );
    res.json({ success: true, message: saved ? "Removed from saved" : "Saved" });
  } catch (error) {
    fail(res, 500, error.message);
  }
};

export const deleteResource = async (req, res) => {
  try {
    const { userId } = req.auth();
    const resource = await Resource.findOneAndDelete({ _id: req.params.id, user: userId });
    if (!resource) return fail(res, 404, "Resource not found");
    await imageKit.deleteFile(resource.file_id).catch((error) => console.log(error.message));
    res.json({ success: true, message: "Resource deleted" });
  } catch (error) {
    fail(res, 500, error.message);
  }
};
