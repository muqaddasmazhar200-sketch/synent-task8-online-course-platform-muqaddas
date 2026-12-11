import express from "express";
import {
  getCourses,
  getCategories,
  getCourseById,
} from "../controllers/courseController.js";

const router = express.Router();

router.get("/", getCourses);
router.get("/categories", getCategories); // must stay above "/:id"
router.get("/:id", getCourseById);

export default router;