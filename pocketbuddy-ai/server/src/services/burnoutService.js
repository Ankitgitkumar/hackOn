/**
 * Burnout Detection Engine
 * Calculates burnout score (0-100) from sleep, stress, mood, and spending anomalies
 */

const calculateBurnoutScore = ({
  sleepLogs = [],
  sleepScores = [],
  stressLogs = [],
  moodLogs = [],
  budgetUtilization = 0,
  daysRemaining = 30,
}) => {
  // --- Sleep Score (0-100, higher = more burnout) ---
  let sleepScore = 50; // default moderate
  if (sleepLogs.length > 0) {
    const avgSleep = sleepLogs.reduce((a, b) => a + b, 0) / sleepLogs.length;
    // Ideal sleep: 7-9 hrs. <6 hrs = high burnout
    if (avgSleep >= 8) sleepScore = 10;
    else if (avgSleep >= 7) sleepScore = 20;
    else if (avgSleep >= 6) sleepScore = 40;
    else if (avgSleep >= 5) sleepScore = 70;
    else sleepScore = 90;
  }
  if (sleepScores.length > 0) {
    const avgSleepQuality = sleepScores.reduce((a, b) => a + b, 0) / sleepScores.length;
    const qualityRisk = 100 - avgSleepQuality;
    sleepScore = Math.round((sleepScore * 0.7) + (qualityRisk * 0.3));
  }

  // --- Stress Score (0-100) ---
  let stressScore = 50;
  if (stressLogs.length > 0) {
    const avgStress = stressLogs.reduce((a, b) => a + b, 0) / stressLogs.length;
    // Scale: 1-10 → 0-100
    stressScore = ((avgStress - 1) / 9) * 100;
  }

  // --- Mood Score (0-100, low mood = high burnout) ---
  let moodScore = 50;
  if (moodLogs.length > 0) {
    const avgMood = moodLogs.reduce((a, b) => a + b, 0) / moodLogs.length;
    // Scale 1-5 → reversed 0-100
    moodScore = ((5 - avgMood) / 4) * 100;
  }

  // --- Spending Anomaly Score (0-100) ---
  let spendingScore = 0;
  if (budgetUtilization > 90) {
    spendingScore = 90;
  } else if (budgetUtilization > 75) {
    spendingScore = 65;
  } else if (budgetUtilization > 60) {
    spendingScore = 40;
  } else if (budgetUtilization > 40) {
    spendingScore = 20;
  } else {
    spendingScore = 5;
  }

  // Weighted average
  const burnoutScore = Math.round(
    sleepScore * 0.35 +
    stressScore * 0.30 +
    moodScore * 0.20 +
    spendingScore * 0.15
  );

  // Risk level
  let riskLevel;
  if (burnoutScore <= 33) riskLevel = 'Low';
  else if (burnoutScore <= 66) riskLevel = 'Moderate';
  else riskLevel = 'High';

  // Component scores for transparency
  return {
    burnoutScore: Math.min(100, Math.max(0, burnoutScore)),
    riskLevel,
    components: {
      sleep: Math.round(sleepScore),
      stress: Math.round(stressScore),
      mood: Math.round(moodScore),
      spending: Math.round(spendingScore),
    },
  };
};

/**
 * Compute averages from wellness logs
 */
const computeWellnessAverages = (wellnessLogs) => {
  if (!wellnessLogs || wellnessLogs.length === 0) {
    return { avgSleep: 7, avgStress: 5, avgMood: 3 };
  }

  const avgSleep = +(wellnessLogs.reduce((a, w) => a + w.sleepHours, 0) / wellnessLogs.length).toFixed(1);
  const avgStress = +(wellnessLogs.reduce((a, w) => a + w.stressLevel, 0) / wellnessLogs.length).toFixed(1);
  const avgMood = +(wellnessLogs.reduce((a, w) => a + w.mood, 0) / wellnessLogs.length).toFixed(1);

  return { avgSleep, avgStress, avgMood };
};

module.exports = { calculateBurnoutScore, computeWellnessAverages };
