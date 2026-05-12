const mongoose = require('mongoose');

const planSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    inputs: {
      age:              { type: Number, required: true },
      weight:           { type: Number, required: true },
      height:           { type: Number, required: true },
      goal:             { type: String, required: true },
      dietType:         { type: String, required: true },
      fitnessLevel:     { type: String, required: true },
      healthConditions: { type: String, default: 'None' },
    },
    plan: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
  },
  {
    timestamps: true, // adds createdAt + updatedAt automatically
  }
);

module.exports = mongoose.model('Plan', planSchema);
