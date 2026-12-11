import express from "express";
import {
  createOrder,
  confirmMockPayment,
  verifyPayment,
} from "../controllers/paymentController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/create-order", protect, createOrder);
router.post("/confirm-mock", protect, confirmMockPayment); // test gateway
router.post("/verify", protect, verifyPayment); // real Razorpay

export default router;