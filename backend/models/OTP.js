const mongoose = require('mongoose');

/**
 * One-time codes. One record per user and purpose, so a code for verifying an
 * email can never reset a password.
 */
const otpSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    purpose: { type: String, enum: ['verify', 'reset'], required: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    /** HMAC of the code. Empty once the code has been used. */
    otpHash: { type: String, default: '' },
    expiresAt: { type: Date, required: true },
    attempts: { type: Number, default: 0 },
    /** Codes mailed before purgeAt. */
    sendCount: { type: Number, default: 0 },
    /** The record outlives the code, so waiting for a code to expire does not reset the send limit. */
    purgeAt: { type: Date, required: true },
  },
  { timestamps: true }
);

otpSchema.index({ userId: 1, purpose: 1 }, { unique: true });
otpSchema.index({ purgeAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('OTP', otpSchema);
