const router = require('express').Router();
const authController = require('../controllers/authController');
const otpController = require('../controllers/otpController');
const verifyToken = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const { auth, profile } = require('../validation/schemas');
const { otpRequestLimiter, otpVerifyLimiter, loginLimiter, passwordLimiter } = require('../middleware/rateLimiters');

// Signup
router.post('/register', otpRequestLimiter, validate({ body: auth.register }), otpController.register);
router.post('/verify-email-otp', otpVerifyLimiter, validate({ body: auth.verifyEmail }), otpController.verifyEmailOTP);
router.post('/resend-email-otp', otpRequestLimiter, validate({ body: auth.emailOnly }), otpController.resendEmailOTP);

// Password reset
router.post('/request-password-reset', otpRequestLimiter, validate({ body: auth.emailOnly }), otpController.requestPasswordReset);
router.post('/verify-reset-otp', otpVerifyLimiter, validate({ body: auth.emailAndOtp }), otpController.verifyPasswordResetOTP);
router.post('/reset-password', otpVerifyLimiter, validate({ body: auth.resetPassword }), otpController.resetPasswordWithOTP);

router.post('/login', loginLimiter, validate({ body: auth.login }), authController.login);

// Signed in
router.get('/profile', verifyToken, authController.getProfile);
router.put('/profile', verifyToken, validate({ body: profile.update }), authController.updateProfile);
router.post('/fitness-calculations', verifyToken, validate({ body: profile.fitness }), authController.saveFitnessCalculations);
router.post('/change-password', verifyToken, passwordLimiter, validate({ body: auth.changePassword }), authController.changePassword);

module.exports = router;
