import mongoose from "mongoose";
import Enrollment from "../models/Enrollment.js";

// All lesson ids of a course
const lessonIdsOf = (course) =>
  course.modules.flatMap((mod) => mod.lessons.map((lesson) => String(lesson._id)));

// Progress = completed lessons / total lessons.
// Only lessons that still exist are counted (admin may delete lessons later).
const progressOf = (course, completedLessons) => {
  const allIds = lessonIdsOf(course);
  const done = new Set(completedLessons.map(String));
  const completedCount = allIds.filter((id) => done.has(id)).length;
  const percent =
    allIds.length === 0 ? 0 : Math.round((completedCount / allIds.length) * 100);

  return { totalLessons: allIds.length, completedCount, percent };
};

// ---------- MY ENROLLED COURSES ----------
// GET /api/enrollments/my
export const getMyEnrollments = async (req, res) => {
  try {
    const enrollments = await Enrollment.find({ user: req.user._id })
      .populate("course")
      .sort({ createdAt: -1 });

    const result = enrollments
      .filter((item) => item.course) // skip if the course was deleted
      .map((item) => ({
        _id: item._id,
        enrolledAt: item.createdAt,
        course: {
          _id: item.course._id,
          title: item.course.title,
          description: item.course.description,
          category: item.course.category,
          thumbnail: item.course.thumbnail,
        },
        progress: progressOf(item.course, item.completedLessons),
      }));

    res.json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ---------- ONE ENROLLED COURSE (with video links) ----------
// GET /api/enrollments/:courseId
export const getEnrolledCourse = async (req, res) => {
  try {
    const { courseId } = req.params;

    if (!mongoose.isValidObjectId(courseId)) {
      return res.status(404).json({ message: "Course not found" });
    }

    const enrollment = await Enrollment.findOne({
      user: req.user._id,
      course: courseId,
    }).populate("course");

    if (!enrollment || !enrollment.course) {
      return res.status(403).json({ message: "You are not enrolled in this course" });
    }

    res.json({
      course: enrollment.course, // full data, including videoUrl
      completedLessons: enrollment.completedLessons.map(String),
      progress: progressOf(enrollment.course, enrollment.completedLessons),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ---------- MARK A LESSON COMPLETED / NOT COMPLETED ----------
// POST /api/enrollments/:courseId/lessons/:lessonId/toggle
export const toggleLesson = async (req, res) => {
  try {
    const { courseId, lessonId } = req.params;

    if (!mongoose.isValidObjectId(courseId) || !mongoose.isValidObjectId(lessonId)) {
      return res.status(404).json({ message: "Lesson not found" });
    }

    const enrollment = await Enrollment.findOne({
      user: req.user._id,
      course: courseId,
    }).populate("course");

    if (!enrollment || !enrollment.course) {
      return res.status(403).json({ message: "You are not enrolled in this course" });
    }

    // The lesson must really belong to this course
    if (!lessonIdsOf(enrollment.course).includes(lessonId)) {
      return res.status(404).json({ message: "Lesson not found" });
    }

    const alreadyDone = enrollment.completedLessons.some(
      (id) => String(id) === lessonId
    );

    if (alreadyDone) {
      enrollment.completedLessons = enrollment.completedLessons.filter(
        (id) => String(id) !== lessonId
      );
    } else {
      enrollment.completedLessons.push(lessonId);
    }

    await enrollment.save();

    res.json({
      completedLessons: enrollment.completedLessons.map(String),
      progress: progressOf(enrollment.course, enrollment.completedLessons),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};