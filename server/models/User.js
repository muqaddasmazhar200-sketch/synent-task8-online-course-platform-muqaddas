import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: { type: String, required: true, minlength: 6 },
    role: { type: String, enum: ["user", "admin"], default: "user" },

    isVerified: { type: Boolean, default: false },

    // Email verification code (OTP). Only a hash is stored.
    verifyOtp: { type: String, select: false },
    verifyOtpExpire: Date,
    verifyOtpAttempts: { type: Number, default: 0 },
    verifyOtpSentAt: Date,

    // Password reset code (OTP). Only a hash is stored.
    resetOtp: { type: String, select: false },
    resetOtpExpire: Date,
    resetOtpAttempts: { type: Number, default: 0 },
    resetOtpSentAt: Date,
  },
  { timestamps: true }
);

// Encrypt the password before saving
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 10);
});

// Used at login to compare passwords
userSchema.methods.matchPassword = function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

export default mongoose.model("User", userSchema);