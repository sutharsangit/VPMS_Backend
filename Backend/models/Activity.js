const mongoose = require('mongoose');

const activitySchema = new mongoose.Schema({
  visitorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Visitor', required: true },
  action: {
    type: String,
    enum: ['Created', 'Approved', 'Rejected', 'CheckedIn', 'CheckedOut', 'Cancelled'],
    required: true
  },
  performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  timestamp: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Activity', activitySchema);
