const express = require('express');
const protect = require('../middleware/auth');
const ProgressLog = require('../models/ProgressLog');

const router = express.Router();

// All progress routes are protected
router.use(protect);

// ─── POST /api/progress/log ───────────────────────────────────────────────────
// Body: { date: "YYYY-MM-DD", meals: { breakfast, lunch, dinner, snack }, workouts: [bool] }
// Upserts the log for the authenticated user on the given date.
router.post('/log', async (req, res) => {
  const { date, meals, workouts } = req.body;

  if (!date) {
    return res.status(400).json({ message: 'date is required (YYYY-MM-DD format)' });
  }

  // Sanitise: ensure meals object only has expected keys
  const sanitisedMeals = {
    breakfast: Boolean(meals?.breakfast),
    lunch:     Boolean(meals?.lunch),
    dinner:    Boolean(meals?.dinner),
    snack:     Boolean(meals?.snack),
  };

  // Sanitise: workouts must be an array of booleans
  const sanitisedWorkouts = Array.isArray(workouts)
    ? workouts.map(Boolean)
    : [];

  try {
    const log = await ProgressLog.findOneAndUpdate(
      { userId: req.user.id, date },
      {
        userId:   req.user.id,
        date,
        meals:    sanitisedMeals,
        workouts: sanitisedWorkouts,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    return res.status(200).json({ message: 'Progress log saved', log });
  } catch (error) {
    console.error('Progress log save error:', error.message);
    return res.status(500).json({ message: 'Server error saving progress log' });
  }
});

// ─── GET /api/progress/log?date=YYYY-MM-DD ────────────────────────────────────
// Returns the authenticated user's log for the given date, or null if none exists.
router.get('/log', async (req, res) => {
  const { date } = req.query;

  if (!date) {
    return res.status(400).json({ message: 'date query param is required (YYYY-MM-DD format)' });
  }

  try {
    const log = await ProgressLog.findOne({ userId: req.user.id, date });
    return res.status(200).json({ log: log || null });
  } catch (error) {
    console.error('Progress log fetch error:', error.message);
    return res.status(500).json({ message: 'Server error fetching progress log' });
  }
});

module.exports = router;
