const mongoose = require('mongoose');

const aiInsightSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    riskLevel: {
      type: String,
      enum: ['Low', 'Moderate', 'High'],
      required: true,
    },
    burnoutScore: {
      type: Number,
      min: 0,
      max: 100,
      required: true,
    },
    recommendation: {
      type: String,
      required: true,
    },
    insights: [
      {
        type: {
          type: String,
          enum: ['financial', 'wellness', 'burnout', 'general'],
        },
        title: String,
        message: String,
        severity: {
          type: String,
          enum: ['info', 'warning', 'danger', 'success'],
          default: 'info',
        },
      },
    ],
    financialSummary: {
      totalSpent: Number,
      budgetUtilization: Number,
      daysRemaining: Number,
      dailyAllowance: Number,
    },
    wellnessSummary: {
      avgSleep: Number,
      avgStress: Number,
      avgMood: Number,
    },
    generatedAt: {
      type: Date,
      default: Date.now,
    },
    // Trigger context
    triggerType: {
      type: String,
      enum: ['expense_added', 'wellness_added', 'manual', 'scheduled'],
      default: 'manual',
    },
  },
  { timestamps: true }
);

aiInsightSchema.index({ userId: 1, generatedAt: -1 });

module.exports = mongoose.model('AIInsight', aiInsightSchema);
