const Notification = require('../models/Notification');
const notificationService = require('../services/notificationService');
const AppError = require('../utils/AppError');
const { paginate } = require('../utils/pagination');

/** GET /api/notifications?page=&limit= */
exports.getNotifications = async (req, res) => {
  const userId = req.user.id;
  const [{ items, pagination }, unreadCount] = await Promise.all([
    paginate(Notification, { userId }, req.valid.query, (q) => q.sort({ createdAt: -1, _id: -1 })),
    notificationService.unreadCount(userId),
  ]);
  res.json({ ok: true, notifications: items, unreadCount, pagination });
};

/** GET /api/notifications/unreadCount */
exports.getUnreadCount = async (req, res) => {
  res.json({ ok: true, unreadCount: await notificationService.unreadCount(req.user.id) });
};

/** POST /api/notifications/:id/read */
exports.markAsRead = async (req, res) => {
  const notification = await notificationService.markRead(req.user.id, req.valid.params.id);
  if (!notification) throw new AppError(404, 'NOT_FOUND', 'Notification not found');
  res.json({ ok: true, notification, unreadCount: await notificationService.unreadCount(req.user.id) });
};

/** POST /api/notifications/init: creates the welcome messages if they are missing */
exports.init = async (req, res) => {
  await notificationService.createInitialNotifications(req.user.id);
  res.json({ ok: true, message: 'Initial notifications created' });
};
