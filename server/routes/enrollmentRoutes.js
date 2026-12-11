import express from "express";
import {
  getMyEnrollments,
  getEnrolledCourse,
  toggleLesson,
} from "../controllers/enrollmentController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect); // every route needs a logged in user

router.get("/my", getMyEnrollments); // must stay above "/:courseId"
router.get("/:courseId", getEnrolledCourse);
router.post("/:courseId/lessons/:lessonId/toggle", toggleLesson);

export default router;