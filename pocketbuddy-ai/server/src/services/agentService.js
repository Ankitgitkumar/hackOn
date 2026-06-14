const User = require('../models/User');
const Expense = require('../models/Expense');
const Wellness = require('../models/Wellness');
const AIInsight = require('../models/AIInsight');
const { calculateBurnoutScore, computeWellnessAverages } = require('./burnoutService');
const { generateInsights } = require('./geminiService');

/**
 * AGENTIC WORKFLOW
 * Automatically triggered when expense or wellness data is added.
 *
 * Steps:
 * 1. Fetch user + recent expenses (30 days)
 * 2. Fetch wellness logs (7 days)
 * 3. Compute budget utilization
 * 4. Compute burnout score
 * 5. Call Gemini for personalized insights
 * 6. Save AIInsight to DB
 * 7. Return structured result
 */
const runAgentWorkflow = async (userId, triggerType = 'manual') => {
  try {
    console.log(`🤖 Agent triggered for user ${userId} — reason: ${triggerType}`);

    // Step 1: Fetch user
    const user = await User.findById(userId);
    if (!user) throw new Error('User not found');

    // Step 2: Fetch expenses (current month)
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    const expenses = await Expense.find({
      userId,
      date: { $gte: startOfMonth, $lte: endOfMonth },
    }).sort({ date: -1 });

    // Step 3: Fetch wellness logs (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const wellnessLogs = await Wellness.find({
      userId,
      date: { $gte: sevenDaysAgo },
    }).sort({ date: -1 });

    // Step 4: Compute financial metrics
    const totalSpent = expenses.reduce((sum, e) => sum + e.amount, 0);
    const monthlyBudget = user.monthlyBudget || 0;
    const budgetUtilization = monthlyBudget > 0 ? Math.round((totalSpent / monthlyBudget) * 100) : 0;
    const daysRemaining = endOfMonth.getDate() - now.getDate();
    const remainingBudget = Math.max(0, monthlyBudget - totalSpent);
    const dailyAllowance = daysRemaining > 0 ? Math.round(remainingBudget / daysRemaining) : 0;

    // Category breakdown
    const categoryBreakdown = expenses.reduce((acc, e) => {
      acc[e.category] = (acc[e.category] || 0) + e.amount;
      return acc;
    }, {});

    // Step 5: Compute wellness averages
    const { avgSleep, avgStress, avgMood } = computeWellnessAverages(wellnessLogs);

    // Step 6: Calculate burnout score
    const { burnoutScore, riskLevel, components } = calculateBurnoutScore({
      sleepLogs: wellnessLogs.map((w) => w.sleepHours),
      sleepScores: wellnessLogs.map((w) => w.sleepScore).filter((score) => typeof score === 'number'),
      stressLogs: wellnessLogs.map((w) => w.stressLevel),
      moodLogs: wellnessLogs.map((w) => w.mood),
      budgetUtilization,
      daysRemaining,
    });

    // Step 7: Generate Gemini insights
    let geminiResult;
    try {
      geminiResult = await generateInsights({
        user,
        totalSpent,
        monthlyBudget,
        budgetUtilization,
        daysRemaining,
        dailyAllowance,
        categoryBreakdown,
        burnoutScore,
        riskLevel,
        avgSleep,
        avgStress,
        avgMood,
        recentExpenses: expenses.slice(0, 5).map((e) => ({
          amount: e.amount,
          category: e.category,
          merchant: e.merchant,
          date: e.date,
        })),
      });
    } catch (aiErr) {
      console.error('Gemini insights failed, using fallback:', aiErr.message);
      geminiResult = getFallbackInsights({ burnoutScore, riskLevel, budgetUtilization, avgSleep, daysRemaining });
    }

    // Step 8: Save AIInsight to DB
    const insight = await AIInsight.create({
      userId,
      riskLevel,
      burnoutScore,
      recommendation: geminiResult.mainRecommendation || 'Keep tracking your finances and wellness!',
      insights: geminiResult.insights || [],
      financialSummary: {
        totalSpent,
        budgetUtilization,
        daysRemaining,
        dailyAllowance,
      },
      wellnessSummary: {
        avgSleep,
        avgStress,
        avgMood,
      },
      triggerType,
    });

    console.log(`✅ Agent completed — Risk: ${riskLevel}, Burnout Score: ${burnoutScore}`);

    return {
      success: true,
      insight,
      burnoutComponents: components,
      quickTips: geminiResult.quickTips || [],
    };
  } catch (error) {
    console.error('Agent workflow error:', error.message);
    throw error;
  }
};

/**
 * Fallback insights when Gemini API is unavailable
 */
const getFallbackInsights = ({ burnoutScore, riskLevel, budgetUtilization, avgSleep, daysRemaining }) => {
  const insights = [];

  if (budgetUtilization > 80) {
    insights.push({
      type: 'financial',
      title: '⚠️ Budget Alert',
      message: `You've used ${budgetUtilization}% of your budget with ${daysRemaining} days remaining. Consider reducing non-essential spending.`,
      severity: budgetUtilization > 90 ? 'danger' : 'warning',
    });
  }

  if (avgSleep < 6) {
    insights.push({
      type: 'wellness',
      title: '😴 Sleep Deficit',
      message: `Your average sleep is ${avgSleep} hrs/night. Aim for 7-8 hours to improve focus and reduce burnout.`,
      severity: 'warning',
    });
  }

  if (riskLevel === 'High') {
    insights.push({
      type: 'burnout',
      title: '🔴 High Burnout Risk',
      message: 'Multiple stress indicators detected. Take breaks, prioritize sleep, and talk to someone you trust.',
      severity: 'danger',
    });
  }

  return {
    mainRecommendation: riskLevel === 'High'
      ? `⚠️ High Burnout Risk detected. Budget at ${budgetUtilization}%, sleep at ${avgSleep}hrs. Focus on rest and reduce spending.`
      : `You're doing okay! Keep monitoring your budget and wellness patterns.`,
    insights,
    quickTips: [
      'Track every expense, no matter how small',
      'Aim for 7-8 hours of sleep tonight',
      'Take a 10-minute walk to reset your mind',
    ],
  };
};

module.exports = { runAgentWorkflow };
