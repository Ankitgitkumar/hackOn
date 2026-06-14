const mongoose = require('mongoose');

const wellnessSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    sleepHours: {
      type: Number,
      required: [true, 'Sleep hours required'],
      min: 0,
      max: 24,
    },
    stressLevel: {
      type: Number,
      required: [true, 'Stress level required'],
      min: 1,
      max: 10,
    },
    mood: {
      type: Number,
      required: [true, 'Mood required'],
      min: 1,
      max: 5,
      // 1=Very Bad, 2=Bad, 3=Neutral, 4=Good, 5=Excellent
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    date: {
      type: Date,
      default: Date.now,
    },
    // Health Connect data (mock/imported)
    steps: {
      type: Number,
      default: 0,
    },
    activeMinutes: {
      type: Number,
      default: 0,
    },
    sleepDurationMinutes: {
      type: Number,
      default: 0,
      min: 0,
    },
    sleepScore: {
      type: Number,
      min: 0,
      max: 100,
    },
    sleepStages: {
      deepMinutes: { type: Number, default: 0 },
      remMinutes: { type: Number, default: 0 },
      lightMinutes: { type: Number, default: 0 },
      awakeMinutes: { type: Number, default: 0 },
    },
    healthMetrics: {
      heartRateAvg: { type: Number, default: 0 },
      heartRateMax: { type: Number, default: 0 },
      calories: { type: Number, default: 0 },
      distanceKm: { type: Number, default: 0 },
    },
    healthConnect: {
      sessionId: { type: String, default: null },
      deviceType: { type: String, default: null },
      deviceModel: { type: String, default: null },
      importedAt: { type: Date },
      isDemo: { type: Boolean, default: false },
    },
    source: {
      type: String,
      enum: ['manual', 'health_connect', 'mock'],
      default: 'manual',
    },
  },
  { timestamps: true }
);

wellnessSchema.index({ userId: 1, date: -1 });
wellnessSchema.index({ userId: 1, 'healthConnect.sessionId': 1 });

module.exports = mongoose.model('Wellness', wellnessSchema);
