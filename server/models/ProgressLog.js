const mongoose = require('mongoose');

const progressLogSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  // Stored as YYYY-MM-DD string for easy querying
  date: {
    type: String,
    required: true,
  },
  meals: {
    breakfast: { type: Boolean, default: false },
    lunch:     { type: Boolean, default: false },
    dinner:    { type: Boolean, default: false },
    snack:     { type: Boolean, default: false },
  },
  // Parallel boolean array aligned to the day's workout list
  workouts: {
    type: [Boolean],
    default: [],
  },
});

// Compound unique index: one log entry per user per day
progressLogSchema.index({ userId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('ProgressLog', progressLogSchema);
