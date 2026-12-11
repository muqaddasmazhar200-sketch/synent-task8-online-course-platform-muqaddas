import mongoose from "mongoose";
import Course from "../models/Course.js";
import Enrollment from "../models/Enrollment.js";

// ---------- Helpers ----------

// Escape special characters so a search text cannot break the regex
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Public version of a course: remove video links from all lessons.
// Video links are only given to enrolled users (see Step 8).
const publicCourse = (course) => {
  const obj = course.toObject ? course.toObject() : course;
  obj.modules = (obj.modules || []).map((mod) => ({
    ...mod,
    lessons: (mod.lessons || []).map(({ videoUrl, ...lesson }) => lesson),
  }));
  return obj;
};

// Find a course by id, or send a 404 reply
const findCourseOr404 = async (id, res) => {
  if (!mongoose.isValidObjectId(id)) {
    res.status(404).json({ message: "Course not found" });
    return null;
  }
  const course = await Course.findById(id);
  if (!course) {
    res.status(404).json({ message: "Course not found" });
    return null;
  }
  return course;
};

// ==========================================
// PUBLIC ROUTES
// ==========================================

// GET /api/courses?search=react&category=Web&minPrice=0&maxPrice=5000&sort=price_asc
export const getCourses = async (req, res) => {
  try {
    const { search, category, minPrice, maxPrice, sort } = req.query;
    const filter = {};

    if (search) {
      const regex = new RegExp(escapeRegex(String(search).trim()), "i");
      filter.$or = [{ title: regex }, { description: regex }];
    }

    if (category && category !== "All") {
      filter.category = String(category);
    }

    const min = Number(minPrice);
    const max = Number(maxPrice);
    if (minPrice && !Number.isNaN(min)) {
      filter.price = { ...filter.price, $gte: min };
    }
    if (maxPrice && !Number.isNaN(max)) {
      filter.price = { ...filter.price, $lte: max };
    }

    let sortBy = { createdAt: -1 }; // newest first
    if (sort === "price_asc") sortBy = { price: 1 };
    if (sort === "price_desc") sortBy = { price: -1 };

    const courses = await Course.find(filter).sort(sortBy).lean();
    res.json(courses.map(publicCourse));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/courses/categories
export const getCategories = async (req, res) => {
  try {
    const categories = await Course.distinct("category");
    res.json(categories.sort());
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/courses/:id
export const getCourseById = async (req, res) => {
  try {
    const course = await findCourseOr404(req.params.id, res);
    if (!course) return;
    res.json(publicCourse(course));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ==========================================
// ADMIN ROUTES (full data, including video links)
// ==========================================

// GET /api/admin/courses
export const getAdminCourses = async (req, res) => {
  try {
    const courses = await Course.find().sort({ createdAt: -1 });
    res.json(courses);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/admin/courses/:id
export const getAdminCourseById = async (req, res) => {
  try {
    const course = await findCourseOr404(req.params.id, res);
    if (!course) return;
    res.json(course);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// POST /api/admin/courses
export const createCourse = async (req, res) => {
  try {
    const { title, description, price, category, thumbnail } = req.body;

    if (!title || !description || price === undefined || price === "") {
      return res
        .status(400)
        .json({ message: "Title, description and price are required" });
    }
    if (Number.isNaN(Number(price)) || Number(price) < 0) {
      return res.status(400).json({ message: "Price must be 0 or more" });
    }

    const course = await Course.create({
      title,
      description,
      price: Number(price),
      category: category || "General",
      thumbnail: thumbnail || "",
    });

    res.status(201).json(course);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// PUT /api/admin/courses/:id
export const updateCourse = async (req, res) => {
  try {
    const course = await findCourseOr404(req.params.id, res);
    if (!course) return;

    const { title, description, price, category, thumbnail } = req.body;

    if (title !== undefined) course.title = title;
    if (description !== undefined) course.description = description;
    if (category !== undefined) course.category = category || "General";
    if (thumbnail !== undefined) course.thumbnail = thumbnail;
    if (price !== undefined) {
      if (Number.isNaN(Number(price)) || Number(price) < 0) {
        return res.status(400).json({ message: "Price must be 0 or more" });
      }
      course.price = Number(price);
    }

    await course.save();
    res.json(course);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// DELETE /api/admin/courses/:id
export const deleteCourse = async (req, res) => {
  try {
    const course = await findCourseOr404(req.params.id, res);
    if (!course) return;

    // Remove enrollments of this course too
    await Enrollment.deleteMany({ course: course._id });
    await course.deleteOne();

    res.json({ message: "Course deleted" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ---------- MODULES ----------

// POST /api/admin/courses/:id/modules
export const addModule = async (req, res) => {
  try {
    const course = await findCourseOr404(req.params.id, res);
    if (!course) return;

    if (!req.body.title) {
      return res.status(400).json({ message: "Module title is required" });
    }

    course.modules.push({ title: req.body.title, lessons: [] });
    await course.save();
    res.status(201).json(course);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// PUT /api/admin/courses/:id/modules/:moduleId
export const updateModule = async (req, res) => {
  try {
    const course = await findCourseOr404(req.params.id, res);
    if (!course) return;

    const mod = course.modules.id(req.params.moduleId);
    if (!mod) return res.status(404).json({ message: "Module not found" });

    if (req.body.title) mod.title = req.body.title;
    await course.save();
    res.json(course);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// DELETE /api/admin/courses/:id/modules/:moduleId
export const deleteModule = async (req, res) => {
  try {
    const course = await findCourseOr404(req.params.id, res);
    if (!course) return;

    const mod = course.modules.id(req.params.moduleId);
    if (!mod) return res.status(404).json({ message: "Module not found" });

    course.modules.pull(req.params.moduleId);
    await course.save();
    res.json(course);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ---------- LESSONS ----------

// POST /api/admin/courses/:id/modules/:moduleId/lessons
export const addLesson = async (req, res) => {
  try {
    const course = await findCourseOr404(req.params.id, res);
    if (!course) return;

    const mod = course.modules.id(req.params.moduleId);
    if (!mod) return res.status(404).json({ message: "Module not found" });

    const { title, videoUrl, duration } = req.body;
    if (!title || !videoUrl) {
      return res
        .status(400)
        .json({ message: "Lesson title and video URL are required" });
    }

    mod.lessons.push({ title, videoUrl, duration: Number(duration) || 0 });
    await course.save();
    res.status(201).json(course);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// PUT /api/admin/courses/:id/modules/:moduleId/lessons/:lessonId
export const updateLesson = async (req, res) => {
  try {
    const course = await findCourseOr404(req.params.id, res);
    if (!course) return;

    const mod = course.modules.id(req.params.moduleId);
    if (!mod) return res.status(404).json({ message: "Module not found" });

    const lesson = mod.lessons.id(req.params.lessonId);
    if (!lesson) return res.status(404).json({ message: "Lesson not found" });

    const { title, videoUrl, duration } = req.body;
    if (title) lesson.title = title;
    if (videoUrl) lesson.videoUrl = videoUrl;
    if (duration !== undefined) lesson.duration = Number(duration) || 0;

    await course.save();
    res.json(course);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// DELETE /api/admin/courses/:id/modules/:moduleId/lessons/:lessonId
export const deleteLesson = async (req, res) => {
  try {
    const course = await findCourseOr404(req.params.id, res);
    if (!course) return;

    const mod = course.modules.id(req.params.moduleId);
    if (!mod) return res.status(404).json({ message: "Module not found" });

    const lesson = mod.lessons.id(req.params.lessonId);
    if (!lesson) return res.status(404).json({ message: "Lesson not found" });

    mod.lessons.pull(req.params.lessonId);
    await course.save();
    res.json(course);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};