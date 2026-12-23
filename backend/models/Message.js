const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  content: {
    type: String,
    required: true
  },
  // link message to a group using groupName (string)
  groupName: {
    type: String,
    required: true
  },
  abuseCount: {
    type: Number,
    default: 0
  },
  reportedBy: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  // isRead field removed per requirements
}, { timestamps: true });

// Chat history: newest messages of one group
messageSchema.index({ groupName: 1, _id: -1 });
// The admin report list only holds reported messages, so the index does too
messageSchema.index({ abuseCount: -1, _id: -1 }, { partialFilterExpression: { abuseCount: { $gt: 0 } } });

module.exports = mongoose.model('Message', messageSchema);