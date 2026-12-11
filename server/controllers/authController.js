import crypto from "crypto";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import sendEmail from "../utils/sendEmail.js";

const OTP_MINUTES = 10; // how long a code is valid
const RESEND_SECONDS = 60; // wait time before a new code can be requested
const MAX_ATTEMPTS = 5; // wrong guesses allowed per code

// ---------- Helpers ----------

// Create a JWT token that is valid for 7 days
const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" });

// User data sent to the frontend (never send the password)
const userResponse = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  isVerified: user.isVerified,
  token: generateToken(user._id),
});

// Make user text safe to put inside an HTML email
const escapeHtml = (text) =>
  String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

// A random 6-digit code
const generateOtp = () => String(crypto.randomInt(100000, 1000000));

// Hash a code (HMAC with the server secret, tied to the user id)
const hashOtp = (userId, otp) =>
  crypto
    .createHmac("sha256", process.env.JWT_SECRET)
    .update(`${userId}:${otp}`)
    .digest("hex");

const sameHash = (a, b) =>
  a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

const otpError = {
  expired: "This code has expired. Please request a new one.",
  invalid: "Wrong code. Please try again.",
  locked: "Too many wrong attempts. Please request a new code.",
};

// prefix is "verify" or "reset" (they use different fields on the user)
const issueOtp = async (user, prefix) => {
  const otp = generateOtp();
  user[`${prefix}Otp`] = hashOtp(user._id, otp);
  user[`${prefix}OtpExpire`] = Date.now() + OTP_MINUTES * 60 * 1000;
  user[`${prefix}OtpAttempts`] = 0;
  user[`${prefix}OtpSentAt`] = Date.now();
  await user.save();
  return otp;
};

const clearOtp = (user, prefix) => {
  user[`${prefix}Otp`] = undefined;
  user[`${prefix}OtpExpire`] = undefined;
  user[`${prefix}OtpAttempts`] = 0;
  user[`${prefix}OtpSentAt`] = undefined;
};

// Seconds the user still has to wait before a new code can be sent
const waitSeconds = (user, prefix) => {
  const sentAt = user[`${prefix}OtpSentAt`];
  if (!sentAt) return 0;
  const passed = Math.floor((Date.now() - new Date(sentAt).getTime()) / 1000);
  return Math.max(RESEND_SECONDS - passed, 0);
};

// Returns "ok", "expired", "invalid" or "locked".
// The user must be loaded with .select("+verifyOtp") or .select("+resetOtp").
const checkOtp = async (user, prefix, otp) => {
  const saved = user[`${prefix}Otp`];
  const expire = user[`${prefix}OtpExpire`];

  if (!saved || !expire || new Date(expire).getTime() < Date.now()) {
    return "expired";
  }

  if (sameHash(saved, hashOtp(user._id, String(otp).trim()))) {
    return "ok";
  }

  user[`${prefix}OtpAttempts`] = (user[`${prefix}OtpAttempts`] || 0) + 1;

  if (user[`${prefix}OtpAttempts`] >= MAX_ATTEMPTS) {
    clearOtp(user, prefix);
    await user.save();
    return "locked";
  }

  await user.save();
  return "invalid";
};

// Create a code and email it. If the email fails, the code is removed.
const sendOtpEmail = async (user, prefix) => {
  const otp = await issueOtp(user, prefix);
  const isVerify = prefix === "verify";

  const intro = isVerify
    ? "Welcome to Course Platform! Use this code to verify your email address:"
    : "Use this code to reset your password:";

  try {
    await sendEmail({
      to: user.email,
      subject: isVerify
        ? `${otp} is your verification code`
        : `${otp} is your password reset code`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:480px">
          <h2>Hi ${escapeHtml(user.name)},</h2>
          <p>${intro}</p>
          <p style="font-size:32px;font-weight:bold;letter-spacing:6px;margin:16px 0">${otp}</p>
          <p>This code is valid for ${OTP_MINUTES} minutes. Do not share it with anyone.</p>
          <p>If you did not request this, you can ignore this email.</p>
        </div>
      `,
    });
  } catch (error) {
    clearOtp(user, prefix);
    await user.save();
    throw error;
  }
};

// ---------- REGISTER ----------
export const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "Please fill all fields" });
    }

    if (password.length < 6) {
      return res
        .status(400)
        .json({ message: "Password must be at least 6 characters" });
    }

    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) {
      return res.status(400).json({ message: "Email is already registered" });
    }

    const user = await User.create({ name, email, password });

    // If the email fails, registration still succeeds (the user can resend)
    try {
      await sendOtpEmail(user, "verify");
    } catch (emailError) {
      console.error("Verification email failed:", emailError.message);
    }

    res.status(201).json(userResponse(user));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ---------- LOGIN ----------
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Please enter email and password" });
    }

    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    res.json(userResponse(user));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ---------- CURRENT LOGGED IN USER ----------
export const getMe = async (req, res) => {
  res.json(req.user);
};

// ---------- VERIFY EMAIL (logged in user sends the 6-digit code) ----------
export const verifyEmail = async (req, res) => {
  try {
    const otp = String(req.body.otp || "").trim();

    if (!/^\d{6}$/.test(otp)) {
      return res.status(400).json({ message: "Please enter the 6-digit code" });
    }

    const user = await User.findById(req.user._id).select("+verifyOtp");

    if (user.isVerified) {
      return res.json({ message: "Email is already verified", isVerified: true });
    }

    const result = await checkOtp(user, "verify", otp);
    if (result !== "ok") {
      return res.status(400).json({ message: otpError[result] });
    }

    user.isVerified = true;
    clearOtp(user, "verify");
    await user.save();

    res.json({ message: "Email verified successfully", isVerified: true });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ---------- SEND A NEW VERIFICATION CODE ----------
export const resendVerification = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (user.isVerified) {
      return res.status(400).json({ message: "Email is already verified" });
    }

    const wait = waitSeconds(user, "verify");
    if (wait > 0) {
      return res.status(429).json({
        message: `Please wait ${wait} seconds before asking for a new code`,
        retryAfter: wait,
      });
    }

    await sendOtpEmail(user, "verify");
    res.json({
      message: "A new code has been sent to your email",
      retryAfter: RESEND_SECONDS,
    });
  } catch (error) {
    console.error("Resend verification failed:", error.message);
    res.status(500).json({ message: "Could not send the email. Try again later." });
  }
};

// ---------- FORGOT PASSWORD (send a code) ----------
export const forgotPassword = async (req, res) => {
  // Same reply whether the email exists or not,
  // so nobody can find out which emails are registered
  const reply = {
    message: "If this email is registered, a 6-digit code has been sent",
    retryAfter: RESEND_SECONDS,
  };

  try {
    const { email } = req.body;
    if (!email || typeof email !== "string") {
      return res.status(400).json({ message: "Please enter your email" });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });

    // Unknown email, or a code was sent less than a minute ago
    if (!user || waitSeconds(user, "reset") > 0) {
      return res.json(reply);
    }

    try {
      await sendOtpEmail(user, "reset");
    } catch (emailError) {
      console.error("Reset email failed:", emailError.message);
    }

    res.json(reply);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ---------- RESET PASSWORD (email + code + new password) ----------
export const resetPassword = async (req, res) => {
  try {
    const { email, otp, password } = req.body;

    if (!email || !otp || !password) {
      return res.status(400).json({ message: "Please fill all fields" });
    }

    if (password.length < 6) {
      return res
        .status(400)
        .json({ message: "Password must be at least 6 characters" });
    }

    const user = await User.findOne({
      email: String(email).toLowerCase().trim(),
    }).select("+resetOtp");

    // Do not reveal whether the email exists
    if (!user) {
      return res.status(400).json({ message: otpError.expired });
    }

    const result = await checkOtp(user, "reset", otp);
    if (result !== "ok") {
      return res.status(400).json({ message: otpError[result] });
    }

    // The User model encrypts the new password automatically on save
    user.password = password;
    clearOtp(user, "reset");
    await user.save();

    res.json({ message: "Password updated. You can now log in." });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};