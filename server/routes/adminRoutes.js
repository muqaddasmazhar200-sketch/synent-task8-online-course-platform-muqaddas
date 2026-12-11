import express from "express";
import { protect, adminOnly } from "../middleware/authMiddleware.js";
import {
  getAdminCourses,
  getAdminCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
  addModule,
  updateModule,
  deleteModule,
  addLesson,
  updateLesson,
  deleteLesson,
} from "../controllers/courseController.js";
import { getUsers, getEnrollments } from "../controllers/adminController.js";

const router = express.Router();

// Every route in this file needs a logged in admin
router.use(protect, adminOnly);

// Courses
router.get("/courses", getAdminCourses);
router.post("/courses", createCourse);
router.get("/courses/:id", getAdminCourseById);
router.put("/courses/:id", updateCourse);
router.delete("/courses/:id", deleteCourse);

// Modules
router.post("/courses/:id/modules", addModule);
router.put("/courses/:id/modules/:moduleId", updateModule);
router.delete("/courses/:id/modules/:moduleId", deleteModule);

// Lessons
router.post("/courses/:id/modules/:moduleId/lessons", addLesson);
router.put("/courses/:id/modules/:moduleId/lessons/:lessonId", updateLesson);
router.delete("/courses/:id/modules/:moduleId/lessons/:lessonId", deleteLesson);

// Users and enrollments
router.get("/users", getUsers);
router.get("/enrollments", getEnrollments);

export default router;