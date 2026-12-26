/** Holds the Socket.IO server so other modules can reach it without importing socket.js. */
let io = null;

const setIo = (instance) => { io = instance; };
const userRoom = (userId) => `user:${userId}`;

/** Closes every chat connection of a user, for example after a password change. */
const disconnectUser = (userId) => {
  if (io) io.in(userRoom(userId)).disconnectSockets(true);
};
const broadcastToGroup = (groupName, event, data) => {
  if (io) io.to(groupName).emit(event, data);
};

module.exports = { setIo, userRoom, disconnectUser, broadcastToGroup };
