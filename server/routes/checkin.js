const express = require('express');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const protect = require('../middleware/auth');
const ProgressLog = require('../models/ProgressLog');
const Plan = require('../models/Plan');

const router = express.Router();

async function generateWithRetry(model, prompt, retries = 3) {
  for (let i = 0; i < retries; i++) {
    try {
      return await model.generateContent(prompt);
    } catch (err) {
      if (err.message.includes('429') && i < retries - 1) {
        const delay = Math.pow(2, i) * 5000; // 5s, 10s, 20s
        console.log(`Rate limited, retrying in ${delay}ms...`);
        await new Promise(res => setTimeout(res, delay));
      } else {
        throw err;
      }
    }
  }
}

router.use(protect);

router.post('/', async (req, res) => {
  const { date, meals, workouts } = req.body;

  if (!date) {
    return res.status(400).json({ message: 'date is required (YYYY-MM-DD format)' });
  }

  const sanitisedMeals = {
    breakfast: Boolean(meals?.breakfast),
    lunch: Boolean(meals?.lunch),
    dinner: Boolean(meals?.dinner),
    snack: Boolean(meals?.snack),
  };

  const sanitisedWorkouts = Array.isArray(workouts) ? workouts.map(Boolean) : [];

  try {
    const log = await ProgressLog.findOneAndUpdate(
      { userId: req.user.id, date },
      { userId: req.user.id, date, meals: sanitisedMeals, workouts: sanitisedWorkouts },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    // Fetch latest plan to get goal and workout details
    const latestPlan = await Plan.findOne({ userId: req.user.id }).sort({ createdAt: -1 });
    const goal = latestPlan?.inputs?.goal || 'improve fitness';

    const completedMeals = Object.keys(sanitisedMeals).filter(k => sanitisedMeals[k]);
    const dayStr = new Date(date).toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();

    let completedWorkouts = [];
    if (latestPlan && latestPlan.plan && latestPlan.plan.days && latestPlan.plan.days[dayStr]) {
      const dayWorkouts = latestPlan.plan.days[dayStr].workout || [];
      completedWorkouts = dayWorkouts.filter((_, i) => sanitisedWorkouts[i]);
    } else {
      completedWorkouts = sanitisedWorkouts.map((w, i) => w ? `Workout ${i + 1}` : null).filter(Boolean);
    }

    const prompt = `The user completed the following today:
Meals: ${completedMeals.join(', ') || 'none'}
Workouts: ${completedWorkouts.join(', ') || 'none'}
Their goal is: ${goal}

Give a short, encouraging 2-3 sentence motivational message acknowledging what they did. If they missed things, be supportive and motivating, not critical. Be warm and personal.`;

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    const result = await generateWithRetry(model, prompt);
    const message = result.response.text();

    return res.status(200).json({ message, savedCheckin: log });
  } catch (error) {
    console.error('Checkin log save error:', error.message);
    if (error.message.includes('429')) {
      return res.status(503).json({ message: 'AI service is temporarily busy. Please try again in a minute.' });
    }
    return res.status(500).json({ message: 'Server error saving checkin' });
  }
});

module.exports = router;
