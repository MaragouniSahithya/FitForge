const express = require('express');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const protect = require('../middleware/auth');
const Plan = require('../models/Plan');

const router = express.Router();

// All plan routes are protected
router.use(protect);

// ─── Helper: Build the exact prompt ─────────────────────────────────────────
function buildPrompt({ age, weight, height, goal, dietType, fitnessLevel, healthConditions }) {
  return (
    `You are a certified nutritionist and fitness trainer. ` +
    `Generate a 7-day personalized diet and workout plan for: ` +
    `Age: ${age}, Weight: ${weight}kg, Height: ${height}cm, ` +
    `Goal: ${goal}, Diet: ${dietType}, Fitness Level: ${fitnessLevel}, ` +
    `Health Conditions: ${healthConditions}. ` +
    `Return ONLY a valid JSON object with this structure: ` +
    `{ dailyCalories: number, macros: { protein: number, carbs: number, fat: number }, ` +
    `days: { monday: { meals: { breakfast, lunch, dinner, snack }, workout: [array of strings] }, ` +
    `tuesday: {...}, wednesday: {...}, thursday: {...}, friday: {...}, saturday: {...}, sunday: {...} } }. ` +
    `Return JSON only, no explanation, no markdown.`
  );
}

// ─── Helper: Generate content with retry ─────────────────────────────────────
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

// ─── Helper: Safely extract JSON from AI response ───────────────────────────
function extractJSON(raw) {
  const fenceMatch = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const cleaned = fenceMatch ? fenceMatch[1].trim() : raw.trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const braceMatch = cleaned.match(/\{[\s\S]*\}/);
    if (braceMatch) return JSON.parse(braceMatch[0]);
    throw new Error('AI response could not be parsed as JSON');
  }
}

// ─── Mock plan templates (diet-type aware) ───────────────────────────────────
function getMockPlan(dietType) {
  const diet = (dietType || '').toLowerCase();

  if (diet === 'vegan') {
    return {
      dailyCalories: 1800,
      macros: { protein: 90, carbs: 220, fat: 55 },
      days: {
        monday:    { meals: { breakfast: 'Oat porridge with chia seeds & berries', lunch: 'Lentil soup with whole-grain bread', dinner: 'Tofu stir-fry with brown rice & vegetables', snack: 'Apple with almond butter' }, workout: ['30 min brisk walk', '3x12 bodyweight squats', '3x10 push-ups', '2x15 glute bridges'] },
        tuesday:   { meals: { breakfast: 'Smoothie bowl (banana, spinach, flaxseed)', lunch: 'Chickpea salad with tahini dressing', dinner: 'Black bean tacos with avocado & salsa', snack: 'Mixed nuts (30g)' }, workout: ['20 min cycling', '3x12 lunges', '3x10 tricep dips', '2x30s plank'] },
        wednesday: { meals: { breakfast: 'Avocado toast on whole-grain bread', lunch: 'Quinoa & roasted veggie bowl', dinner: 'Lentil dahl with basmati rice', snack: 'Carrot sticks with hummus' }, workout: ['Rest / light yoga', '10 min stretching'] },
        thursday:  { meals: { breakfast: 'Chia pudding with mango', lunch: 'Tempeh wrap with spinach & mustard', dinner: 'Vegetable curry with naan', snack: 'Banana & peanut butter' }, workout: ['3x12 deadlifts (bodyweight)', '3x10 resistance band rows', '3x15 calf raises', '2x12 bicycle crunches'] },
        friday:    { meals: { breakfast: 'Overnight oats with berries', lunch: 'Edamame & brown rice bowl', dinner: 'Pasta primavera with marinara sauce', snack: 'Orange slices' }, workout: ['25 min jog', '3x10 jump squats', '3x12 push-ups', '2x20 mountain climbers'] },
        saturday:  { meals: { breakfast: 'Tofu scramble with peppers & mushrooms', lunch: 'Falafel wrap with tabbouleh', dinner: 'Baked sweet potato with black beans & guac', snack: 'Dates (4-5)' }, workout: ['40 min hike or outdoor walk', '3x15 squats', '2x10 burpees'] },
        sunday:    { meals: { breakfast: 'Oat-flour pancakes with maple syrup & fruit', lunch: 'Minestrone soup with crusty bread', dinner: 'Avocado & cucumber sushi rolls', snack: 'Trail mix (30g)' }, workout: ['Active rest — swim or leisure bike ride', '10 min full-body stretch'] },
      },
    };
  }

  if (diet === 'vegetarian') {
    return {
      dailyCalories: 1900,
      macros: { protein: 100, carbs: 230, fat: 60 },
      days: {
        monday:    { meals: { breakfast: 'Greek yogurt parfait with granola & berries', lunch: 'Paneer tikka wrap with mint chutney', dinner: 'Dal makhani with brown rice & salad', snack: 'Boiled egg & cucumber slices' }, workout: ['30 min brisk walk', '3x12 squats', '3x10 push-ups', '2x15 glute bridges'] },
        tuesday:   { meals: { breakfast: 'Masala omelette (2 eggs) with whole-grain toast', lunch: 'Caprese salad with quinoa', dinner: 'Paneer bhurji with roti', snack: 'Mixed nuts (30g)' }, workout: ['20 min cycling', '3x12 lunges', '3x10 tricep dips', '2x30s plank'] },
        wednesday: { meals: { breakfast: 'Banana peanut butter smoothie with oats', lunch: 'Veggie burger with sweet potato fries', dinner: 'Pasta arrabiata with parmesan', snack: 'Apple & peanut butter' }, workout: ['Rest / light yoga', '10 min stretching'] },
        thursday:  { meals: { breakfast: 'Upma with mixed vegetables', lunch: 'Chole salad with lemon dressing', dinner: 'Aloo palak with jeera rice', snack: 'Paneer cubes (50g)' }, workout: ['3x12 Romanian deadlifts (bodyweight)', '3x10 resistance band rows', '3x15 calf raises', '2x12 bicycle crunches'] },
        friday:    { meals: { breakfast: 'Overnight oats with honey & chia seeds', lunch: 'Egg fried rice with vegetables', dinner: 'Palak paneer with whole-wheat roti', snack: 'Orange & almonds' }, workout: ['25 min jog', '3x10 jump squats', '3x12 push-ups', '2x20 mountain climbers'] },
        saturday:  { meals: { breakfast: 'Poha with peanuts & lemon', lunch: 'Mediterranean hummus bowl with pita', dinner: 'Rajma with steamed rice', snack: 'Greek yogurt (150g)' }, workout: ['40 min outdoor walk', '3x15 squats', '2x10 burpees'] },
        sunday:    { meals: { breakfast: 'Masala dosa with coconut chutney & sambar', lunch: 'Paneer quesadilla with salsa', dinner: 'Mushroom biryani with raita', snack: 'Fresh fruit salad' }, workout: ['Active rest — swim or leisure walk', '10 min full-body stretch'] },
      },
    };
  }

  // Default: non-vegetarian
  return {
    dailyCalories: 2100,
    macros: { protein: 140, carbs: 210, fat: 65 },
    days: {
      monday:    { meals: { breakfast: 'Scrambled eggs (3) with whole-grain toast & avocado', lunch: 'Grilled chicken breast with quinoa & steamed broccoli', dinner: 'Baked salmon with sweet potato & green beans', snack: 'Greek yogurt with honey' }, workout: ['30 min brisk walk', '3x12 squats', '3x10 push-ups', '2x15 glute bridges'] },
      tuesday:   { meals: { breakfast: 'Oats with protein powder & banana', lunch: 'Turkey wrap with lettuce, tomato & mustard', dinner: 'Chicken stir-fry with brown rice', snack: 'Boiled eggs (2) & almonds' }, workout: ['20 min cycling', '3x12 lunges', '3x10 dips', '2x30s plank'] },
      wednesday: { meals: { breakfast: 'Spinach & feta omelette (3 eggs)', lunch: 'Tuna salad with whole-grain crackers', dinner: 'Lean beef meatballs with zucchini noodles', snack: 'Cottage cheese with berries' }, workout: ['Rest / light yoga', '10 min stretching'] },
      thursday:  { meals: { breakfast: 'Greek yogurt bowl with granola & walnuts', lunch: 'Grilled shrimp tacos with cabbage slaw', dinner: 'Baked chicken thighs with roasted vegetables', snack: 'Protein shake' }, workout: ['3x12 deadlifts', '3x10 bent-over rows', '3x15 calf raises', '2x12 bicycle crunches'] },
      friday:    { meals: { breakfast: 'Whole-grain waffles with eggs & turkey bacon', lunch: 'Chicken Caesar salad', dinner: 'Grilled tilapia with mashed sweet potato', snack: 'Apple & peanut butter' }, workout: ['25 min jog', '3x10 jump squats', '3x12 push-ups', '2x20 mountain climbers'] },
      saturday:  { meals: { breakfast: 'Smoked salmon & cream cheese bagel', lunch: 'Ground turkey bowl with rice & salsa', dinner: 'Pork tenderloin with roasted asparagus', snack: 'Mixed nuts (30g)' }, workout: ['40 min outdoor walk or hike', '3x15 squats', '2x10 burpees'] },
      sunday:    { meals: { breakfast: 'Breakfast burrito (eggs, chicken, peppers)', lunch: 'Beef & vegetable soup', dinner: 'Grilled steak with baked potato & salad', snack: 'Protein bar' }, workout: ['Active rest — swim or leisure walk', '10 min full-body stretch'] },
    },
  };
}

// ─── POST /api/plan/generate ─────────────────────────────────────────────────
router.post('/generate', async (req, res) => {
  const { age, weight, height, goal, dietType, fitnessLevel, healthConditions = 'None' } = req.body;

  // Validate required inputs
  const missing = [];
  if (!age)          missing.push('age');
  if (!weight)       missing.push('weight');
  if (!height)       missing.push('height');
  if (!goal)         missing.push('goal');
  if (!dietType)     missing.push('dietType');
  if (!fitnessLevel) missing.push('fitnessLevel');

  if (missing.length) {
    return res.status(400).json({ message: `Missing required fields: ${missing.join(', ')}` });
  }

  // Validate numeric fields
  if (isNaN(Number(age)) || isNaN(Number(weight)) || isNaN(Number(height))) {
    return res.status(400).json({ message: 'age, weight, and height must be valid numbers' });
  }

  const inputs = { age, weight, height, goal, dietType, fitnessLevel, healthConditions };

  try {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
    const prompt = buildPrompt(inputs);
    const result = await generateWithRetry(model, prompt);
    const rawText = result.response.text();
    const planData = extractJSON(rawText);

    // Save to MongoDB
    const savedPlan = await Plan.create({
      userId: req.user.id,
      inputs,
      plan: planData,
    });

    return res.status(201).json({
      message: 'Plan generated successfully',
      planId: savedPlan._id,
      inputs: savedPlan.inputs,
      plan: savedPlan.plan,
      createdAt: savedPlan.createdAt,
    });
  } catch (error) {
    console.error('Plan generation error:', error.message);
    if (error.message.includes('429')) {
      return res.status(503).json({ message: 'AI service is temporarily busy. Please try again in a minute.' });
    }
    return res.status(500).json({ message: 'Server error during plan generation' });
  }
});

// ─── GET /api/plan/history ────────────────────────────────────────────────────
router.get('/history', async (req, res) => {
  try {
    const plans = await Plan.find({ userId: req.user.id })
      .sort({ createdAt: -1 })
      .select('inputs plan createdAt');

    return res.status(200).json({ count: plans.length, plans });
  } catch (error) {
    console.error('History fetch error:', error.message);
    return res.status(500).json({ message: 'Server error fetching plan history' });
  }
});

module.exports = router;
