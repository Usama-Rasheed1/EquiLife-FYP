import { api } from '../lib/api';

const authService = {
  register: (fullName, email, password) => api.post('/api/auth/register', { fullName, email, password }),
  login: (email, password) => api.post('/api/auth/login', { email, password }),
  /** `password` makes sure the account keeps the password this person typed. */
  verifyEmailOTP: (email, otp, password) => api.post('/api/auth/verify-email-otp', { email, otp, password }),
  resendEmailOTP: (email) => api.post('/api/auth/resend-email-otp', { email }),
  requestPasswordReset: (email) => api.post('/api/auth/request-password-reset', { email }),
  verifyResetOTP: (email, otp) => api.post('/api/auth/verify-reset-otp', { email, otp }),
  resetPassword: (email, otp, newPassword) => api.post('/api/auth/reset-password', { email, otp, newPassword }),
  getProfile: async () => (await api.get('/api/auth/profile')).user,
  updateProfile: async (fields) => (await api.put('/api/auth/profile', fields)).user,
  changePassword: (currentPassword, newPassword) => api.post('/api/auth/change-password', { currentPassword, newPassword }),
  saveFitnessCalculations: async (fields) => (await api.post('/api/auth/fitness-calculations', fields)).user,
};

export default authService;
