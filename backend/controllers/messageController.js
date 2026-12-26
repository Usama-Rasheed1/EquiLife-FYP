const Message = require('../models/Message');
const AppError = require('../utils/AppError');
const chat = require('../services/chatService');
const { broadcastToGroup } = require('../services/realtime');

/** POST /api/messages. The sender is always the signed-in user. */
exports.createMessage = async (req, res) => {
  const { groupName, content } = req.valid.body;
  const message = await chat.postMessage({ userId: req.user.id, groupName, content });
  broadcastToGroup(groupName, 'receive_message', message);
  res.status(201).json({ ok: true, message });
};

/** GET /api/messages?groupName=&before=&limit= */
exports.getMessages = async (req, res) => {
  res.json({ ok: true, ...(await chat.history(req.valid.query)) });
};

/** GET /api/messages/:messageId */
exports.getMessage = async (req, res) => {
  const doc = await Message.findById(req.valid.params.messageId).populate('sender', chat.SENDER_FIELDS).lean();
  if (!doc) throw new AppError(404, 'NOT_FOUND', 'Message not found');
  res.json({
    ok: true,
    message: {
      ...chat.present(doc, doc.sender),
      avatar: chat.avatarOf(doc.sender),
      reportedByCurrentUser: (doc.reportedBy || []).some((id) => String(id) === req.user.id),
    },
  });
};

/** POST /api/messages/:messageId/report-abuse. One report per person, counted in one step. */
exports.reportAbuse = async (req, res) => {
  const { messageId } = req.valid.params;
  const updated = await Message.findOneAndUpdate(
    { _id: messageId, reportedBy: { $ne: req.user.id } },
    { $addToSet: { reportedBy: req.user.id }, $inc: { abuseCount: 1 } },
    { returnDocument: 'after' }
  );
  if (!updated) {
    if (!(await Message.exists({ _id: messageId }))) throw new AppError(404, 'NOT_FOUND', 'Message not found');
    throw new AppError(409, 'ALREADY_REPORTED', 'You have already reported this message.');
  }
  res.json({ ok: true, message: 'Message reported', abuseCount: updated.abuseCount });
};
