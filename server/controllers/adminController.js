import User from "../models/User.js";
import Enrollment from "../models/Enrollment.js";
import "../models/Course.js";
import "../models/Payment.js"; // needed so populate() knows these models

// GET /api/admin/users
export const getUsers = async (req, res) => {
  try {
       const users = await User.find().select("-password").sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/admin/enrollments
export const getEnrollments = async (req, res) => {
  try {
    const enrollments = await Enrollment.find()
      .populate("user", "name email")
      .populate("course", "title price")
      .populate("payment", "status amount razorpayPaymentId")
      .sort({ createdAt: -1 });
    res.json(enrollments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};