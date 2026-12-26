const Message = require('../models/Message');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { paginate } = require('../utils/pagination');
const { deleteUser } = require('../services/userDeletion');
const { broadcastToGroup } = require('../services/realtime');
const { SUPER_ADMIN_ROLES } = require('../middleware/roleMiddleware');

// Admins manage accounts. They do not see health data, photos or birth dates.
const ACCOUNT_FIELDS = 'fullName email role isVerified createdAt updatedAt';
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const listByRole = (role, key) => async (req, res) => {
  const { search, ...page } = req.valid.query;
  const filter = { role };
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ fullName: pattern }, { email: pattern }];
  }
  const { items, pagination } = await paginate(User, filter, page, (q) => q.select(ACCOUNT_FIELDS).sort({ createdAt: -1, _id: -1 }));
  res.json({ ok: true, [key]: items, pagination });
};

exports.listUsers = listByRole('user', 'users');
exports.listAdmins = listByRole('admin', 'admins');

const findAccount = async (userId) => {
  const user = await User.findById(userId).select(ACCOUNT_FIELDS);
  if (!user) throw new AppError(404, 'NOT_FOUND', 'User not found');
  return user;
};

exports.createAdmin = async (req, res) => {
  const { fullName, email, password } = req.valid.body;
  if (await User.exists({ email })) throw new AppError(409, 'EMAIL_TAKEN', 'That email already has an account.');
  const { _id } = await User.create({ fullName, email, password, role: 'admin', isVerified: true });
  res.status(201).json({ ok: true, message: 'Admin created', admin: await findAccount(_id) });
};

exports.deleteAdmin = async (req, res) => {
  const user = await findAccount(req.valid.params.userId);
  if (SUPER_ADMIN_ROLES.includes(user.role)) throw new AppError(403, 'FORBIDDEN', 'Super admins cannot be deleted.');
  if (user.role !== 'admin') throw new AppError(400, 'NOT_AN_ADMIN', 'That account is not an admin.');
  await deleteUser(user._id);
  res.json({ ok: true, message: 'Admin deleted' });
};

const requirePlainUser = (user) => {
  if (user.role !== 'user') throw new AppError(403, 'FORBIDDEN', 'Admin accounts cannot be changed here.');
};

exports.verifyUser = async (req, res) => {
  const user = await findAccount(req.valid.params.userId);
  requirePlainUser(user);
  user.isVerified = true;
  await user.save();
  res.json({ ok: true, message: 'User verified', user });
};

exports.deleteUser = async (req, res) => {
  const user = await findAccount(req.valid.params.userId);
  requirePlainUser(user);
  await deleteUser(user._id);
  res.json({ ok: true, message: 'User deleted' });
};

exports.reportedMessages = async (req, res) => {
  const { items, pagination } = await paginate(Message, { abuseCount: { $gt: 0 } }, req.valid.query, (q) =>
    q.select('-reportedBy').populate('sender', 'fullName email').sort({ abuseCount: -1, _id: -1 })
  );
  res.json({ ok: true, messages: items, pagination });
};

exports.deleteMessage = async (req, res) => {
  const message = await Message.findByIdAndDelete(req.valid.params.messageId);
  if (!message) throw new AppError(404, 'NOT_FOUND', 'Message not found');
  broadcastToGroup(message.groupName, 'message_deleted', { id: String(message._id), groupName: message.groupName });
  res.json({ ok: true, message: 'Message deleted' });
};
