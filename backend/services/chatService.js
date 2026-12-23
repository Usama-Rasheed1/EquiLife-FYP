const Message = require('../models/Message');

const SENDER_FIELDS = 'fullName profilePhoto gender';

const defaultAvatar = (sender) => (sender?.gender === 'female' ? '/user2.png' : '/user.jpg');
const avatarOf = (sender) => sender?.profilePhoto || defaultAvatar(sender);
const nameOf = (sender) => sender?.fullName || (sender ? 'Anonymous' : 'Deleted user');

/** The one shape used for a message everywhere: REST, live events and reports. */
const present = (doc, sender) => ({
  id: String(doc._id),
  _id: String(doc._id),
  groupName: doc.groupName,
  message: doc.content,
  senderId: sender ? String(sender._id) : null,
  sender: nameOf(sender),
  timestamp: doc.createdAt,
});

async function postMessage({ userId, groupName, content }) {
  const doc = await Message.create({ sender: userId, groupName, content });
  await doc.populate('sender', SENDER_FIELDS);
  return { ...present(doc, doc.sender), avatar: avatarOf(doc.sender) };
}

/**
 * One page of history, oldest first. `before` is the id of the oldest message
 * the client already has. Avatars can be large, so they are sent once per
 * person in `avatars` instead of on every message.
 */
async function history({ groupName, before, limit }) {
  const filter = { groupName };
  if (before) filter._id = { $lt: before };
  const docs = await Message.find(filter).sort({ _id: -1 }).limit(limit + 1).populate('sender', SENDER_FIELDS).lean();
  const hasMore = docs.length > limit;
  const page = docs.slice(0, limit).reverse();
  const avatars = {};
  page.forEach(({ sender }) => {
    if (sender) avatars[String(sender._id)] = avatarOf(sender);
  });
  return { messages: page.map((d) => present(d, d.sender)), avatars, hasMore };
}

module.exports = { SENDER_FIELDS, present, avatarOf, postMessage, history };
