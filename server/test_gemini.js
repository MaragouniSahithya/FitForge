/**
 * Standalone Gemini API test — no MongoDB needed
 * Run: node test_gemini.js
 */
require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

const SAMPLE_INPUTS = {
  age: 25,
  weight: 72,
  height: 175,
  goal: 'Weight Loss',
  dietType: 'Vegetarian',
  fitnessLevel: 'Intermediate',
  healthConditions: 'None',
};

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

function extractJSON(raw) {
  const fenceMatch = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const cleaned = fenceMatch ? fenceMatch[1].trim() : raw.trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const braceMatch = cleaned.match(/\{[\s\S]*\}/);
    if (braceMatch) return JSON.parse(braceMatch[0]);
    throw new Error('Could not parse JSON');
  }
}

async function main() {
  console.log('=== FitForge Gemini API Test ===\n');
  console.log('Inputs:', JSON.stringify(SAMPLE_INPUTS, null, 2));
  console.log('\nCalling Gemini 1.5 Flash...\n');

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

  const prompt = buildPrompt(SAMPLE_INPUTS);
  const result = await model.generateContent(prompt);
  const rawText = result.response.text();

  console.log('--- RAW AI RESPONSE ---');
  console.log(rawText);
  console.log('\n--- PARSED JSON ---');
  const parsed = extractJSON(rawText);
  console.log(JSON.stringify(parsed, null, 2));

  // Summary
  console.log('\n--- SUMMARY ---');
  console.log(`Daily Calories : ${parsed.dailyCalories}`);
  console.log(`Protein        : ${parsed.macros?.protein}g`);
  console.log(`Carbs          : ${parsed.macros?.carbs}g`);
  console.log(`Fat            : ${parsed.macros?.fat}g`);
  console.log(`Days in plan   : ${Object.keys(parsed.days || {}).length}`);
  console.log('\n✅ Gemini integration working correctly!');
}

main().catch((err) => {
  console.error('\n❌ Error:', err.message);
  process.exit(1);
});
