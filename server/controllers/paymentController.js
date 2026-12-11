import crypto from "crypto";
import mongoose from "mongoose";
import Razorpay from "razorpay";
import Course from "../models/Course.js";
import Enrollment from "../models/Enrollment.js";
import Payment from "../models/Payment.js";
import sendEmail from "../utils/sendEmail.js";

// PAYMENT_MODE=mock      -> built-in test gateway (no account needed)
// PAYMENT_MODE=razorpay  -> real Razorpay (needs keys in .env)
const isMock = () => process.env.PAYMENT_MODE !== "razorpay";

// Create the Razorpay client only when needed
const getRazorpay = () =>
  new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });

// Create an enrollment (or return the existing one)
const enrollUser = async (userId, courseId, paymentId) => {
  const existing = await Enrollment.findOne({ user: userId, course: courseId });
  if (existing) return { enrollment: existing, isNew: false };

  try {
    const enrollment = await Enrollment.create({
      user: userId,
      course: courseId,
      payment: paymentId,
    });
    return { enrollment, isNew: true };
  } catch (error) {
    // Duplicate key: another request already created it
    if (error.code === 11000) {
      const enrollment = await Enrollment.findOne({ user: userId, course: courseId });
      return { enrollment, isNew: false };
    }
    throw error;
  }
};

// Email sent after a successful enrollment
const sendEnrollmentEmail = async (user, course, amount) => {
  await sendEmail({
    to: user.email,
    subject: `You are enrolled in ${course.title}`,
    html: `
      <h2>Congratulations, ${user.name}!</h2>
      <p>You are now enrolled in <strong>${course.title}</strong>.</p>
      <p>Amount paid: Rs. ${amount}</p>
      <p>Open your dashboard to start learning:</p>
      <p><a href="${process.env.CLIENT_URL}/my-learning">${process.env.CLIENT_URL}/my-learning</a></p>
    `,
  });
};

// Mark the payment as paid, create the enrollment and send the email.
// Used by both the mock gateway and Razorpay.
const completePayment = async (payment, user, gatewayPaymentId, signature) => {
  payment.status = "paid";
  payment.razorpayPaymentId = gatewayPaymentId;
  if (signature) payment.razorpaySignature = signature;
  await payment.save();

  const { enrollment, isNew } = await enrollUser(
    user._id,
    payment.course,
    payment._id
  );

  if (isNew) {
    try {
      const course = await Course.findById(payment.course);
      await sendEnrollmentEmail(user, course, payment.amount);
    } catch (e) {
      console.error("Enrollment email failed:", e.message);
    }
  }

  return enrollment;
};

// ---------- STEP 1: CREATE ORDER ----------
// POST /api/payments/create-order   body: { courseId }
export const createOrder = async (req, res) => {
  try {
    const { courseId } = req.body;

    if (!mongoose.isValidObjectId(courseId)) {
      return res.status(400).json({ message: "Invalid course" });
    }

    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ message: "Course not found" });
    }

    const already = await Enrollment.findOne({
      user: req.user._id,
      course: course._id,
    });
    if (already) {
      return res.status(400).json({ message: "You are already enrolled" });
    }

    // Free course: enroll directly, no payment needed
    if (course.price === 0) {
      const { isNew } = await enrollUser(req.user._id, course._id);
      if (isNew) {
        try {
          await sendEnrollmentEmail(req.user, course, 0);
        } catch (e) {
          console.error("Enrollment email failed:", e.message);
        }
      }
      return res.json({ free: true, message: "Enrolled successfully" });
    }

    // ----- Test gateway -----
    if (isMock()) {
      const orderId = `order_mock_${crypto.randomBytes(8).toString("hex")}`;

      await Payment.create({
        user: req.user._id,
        course: course._id,
        razorpayOrderId: orderId,
        amount: course.price,
        currency: "INR",
        status: "created",
      });

      return res.json({
        mock: true,
        orderId,
        amount: course.price,
        currency: "INR",
        courseTitle: course.title,
      });
    }

    // ----- Real Razorpay (amount is in paise: Rs. 1 = 100 paise) -----
    const order = await getRazorpay().orders.create({
      amount: Math.round(course.price * 100),
      currency: "INR",
      receipt: `rcpt_${Date.now()}`,
    });

    await Payment.create({
      user: req.user._id,
      course: course._id,
      razorpayOrderId: order.id,
      amount: course.price,
      currency: "INR",
      status: "created",
    });

    res.json({
      mock: false,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
      courseTitle: course.title,
    });
  } catch (error) {
    console.error("Create order failed:", error.error?.description || error.message);
    res.status(500).json({ message: "Could not start the payment. Try again." });
  }
};

// ---------- STEP 2 (test gateway): CONFIRM PAYMENT ----------
// POST /api/payments/confirm-mock   body: { orderId, success }
export const confirmMockPayment = async (req, res) => {
  try {
    if (!isMock()) {
      return res.status(400).json({ message: "Test payments are turned off" });
    }

    const { orderId, success } = req.body;

    if (typeof orderId !== "string" || !orderId.startsWith("order_mock_")) {
      return res.status(400).json({ message: "Invalid order" });
    }

    // The payment must belong to the logged in user
    const payment = await Payment.findOne({
      razorpayOrderId: orderId,
      user: req.user._id,
    });
    if (!payment) {
      return res.status(404).json({ message: "Payment not found" });
    }

    // Already paid before: just return the enrollment
    if (payment.status === "paid") {
      const enrollment = await Enrollment.findOne({
        user: req.user._id,
        course: payment.course,
      });
      return res.json({ message: "Payment already completed", enrollment });
    }

    // User pressed "Fail" in the test popup
    if (success === false) {
      payment.status = "failed";
      await payment.save();
      return res.status(400).json({ message: "Payment failed" });
    }

    const enrollment = await completePayment(
      payment,
      req.user,
      `pay_mock_${Date.now()}`
    );

    res.json({ message: "Payment successful. You are enrolled!", enrollment });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ---------- STEP 2 (real Razorpay): VERIFY PAYMENT ----------
// POST /api/payments/verify
// body: { razorpay_order_id, razorpay_payment_id, razorpay_signature }
export const verifyPayment = async (req, res) => {
  try {
    if (isMock()) {
      return res.status(400).json({ message: "Razorpay is not turned on" });
    }

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    if (
      typeof razorpay_order_id !== "string" ||
      typeof razorpay_payment_id !== "string" ||
      typeof razorpay_signature !== "string"
    ) {
      return res.status(400).json({ message: "Missing payment details" });
    }

    const payment = await Payment.findOne({
      razorpayOrderId: razorpay_order_id,
      user: req.user._id,
    });
    if (!payment) {
      return res.status(404).json({ message: "Payment not found" });
    }

    if (payment.status === "paid") {
      const enrollment = await Enrollment.findOne({
        user: req.user._id,
        course: payment.course,
      });
      return res.json({ message: "Payment already verified", enrollment });
    }

    // Signature = HMAC SHA256 of "order_id|payment_id"
    const expected = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    const valid =
      expected.length === razorpay_signature.length &&
      crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(razorpay_signature));

    if (!valid) {
      payment.status = "failed";
      await payment.save();
      return res.status(400).json({ message: "Payment verification failed" });
    }

    const enrollment = await completePayment(
      payment,
      req.user,
      razorpay_payment_id,
      razorpay_signature
    );

    res.json({ message: "Payment successful. You are enrolled!", enrollment });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};