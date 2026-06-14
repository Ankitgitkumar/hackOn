const Wellness = require('../models/Wellness');

const toNumber = (value, fallback = 0) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
};

const toDateOnly = (value) => {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) return null;
  date.setHours(0, 0, 0, 0);
  return date;
};

const normalizeSleepRecord = (record, { source = 'health_connect', deviceType, deviceInfo = {} } = {}) => {
  const startTime = record.startTime ? new Date(record.startTime) : null;
  const endTime = record.endTime ? new Date(record.endTime) : null;
  const durationMinutes = toNumber(
    record.durationMinutes,
    startTime && endTime ? Math.max(0, Math.round((endTime - startTime) / 60000)) : toNumber(record.sleepHours) * 60
  );
  const sleepHours = +(durationMinutes / 60).toFixed(2);
  const date = toDateOnly(record.date || startTime || new Date());

  if (!date || sleepHours <= 0) return null;

  return {
    date,
    sleepHours,
    sleepDurationMinutes: Math.round(durationMinutes),
    sleepScore: Math.max(0, Math.min(100, Math.round(toNumber(record.sleepScore, 70)))),
    sleepStages: {
      deepMinutes: Math.round(toNumber(record.deepSleepMinutes)),
      remMinutes: Math.round(toNumber(record.remSleepMinutes)),
      lightMinutes: Math.round(toNumber(record.lightSleepMinutes)),
      awakeMinutes: Math.round(toNumber(record.awakeMinutes)),
    },
    steps: Math.round(toNumber(record.steps)),
    activeMinutes: Math.round(toNumber(record.activeMinutes)),
    healthMetrics: {
      heartRateAvg: Math.round(toNumber(record.heartRateAvg)),
      heartRateMax: Math.round(toNumber(record.heartRateMax)),
      calories: Math.round(toNumber(record.calories)),
      distanceKm: +toNumber(record.distanceKm).toFixed(2),
    },
    source,
    healthConnect: {
      sessionId: record.sessionId || `${date.toISOString().slice(0, 10)}:${deviceType || 'HEALTH_CONNECT'}`,
      deviceType: deviceType || record.deviceType || 'HEALTH_CONNECT',
      deviceModel: record.deviceModel || deviceInfo.model || deviceInfo.name || null,
      importedAt: new Date(),
      isDemo: source === 'mock',
    },
    stressLevel: Math.max(1, Math.min(10, Math.round(toNumber(record.stressLevel, 5)))),
    mood: Math.max(1, Math.min(5, Math.round(toNumber(record.mood, 3)))),
    notes: `Sleep imported from ${record.deviceModel || deviceInfo.name || deviceType || 'Health Connect'}`,
  };
};

const saveSleepHistory = async (userId, rawRecords, options = {}) => {
  const normalized = rawRecords
    .map((record) => normalizeSleepRecord(record, options))
    .filter(Boolean);

  const saved = [];
  for (const record of normalized) {
    const dayEnd = new Date(record.date.getTime() + 86400000);
    const query = record.healthConnect.sessionId
      ? { userId, 'healthConnect.sessionId': record.healthConnect.sessionId }
      : { userId, date: { $gte: record.date, $lt: dayEnd }, source: { $in: ['health_connect', 'mock'] } };

    const doc = await Wellness.findOneAndUpdate(
      query,
      { userId, ...record },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    saved.push(doc);
  }

  return saved;
};

const buildSleepTrends = (logs) => {
  const ordered = [...logs].sort((a, b) => a.date - b.date);
  const totalMinutes = ordered.reduce((sum, log) => sum + toNumber(log.sleepDurationMinutes, log.sleepHours * 60), 0);
  const avgSleep = ordered.length ? +(totalMinutes / ordered.length / 60).toFixed(1) : 0;
  const avgSleepScore = ordered.length
    ? Math.round(ordered.reduce((sum, log) => sum + toNumber(log.sleepScore, 70), 0) / ordered.length)
    : 0;

  return {
    trends: ordered.map((log) => ({
      date: log.date.toISOString().split('T')[0],
      sleepHours: log.sleepHours,
      sleepDurationMinutes: toNumber(log.sleepDurationMinutes, log.sleepHours * 60),
      sleepScore: log.sleepScore || null,
      deepSleepMinutes: log.sleepStages?.deepMinutes || 0,
      remSleepMinutes: log.sleepStages?.remMinutes || 0,
      lightSleepMinutes: log.sleepStages?.lightMinutes || 0,
      awakeMinutes: log.sleepStages?.awakeMinutes || 0,
      source: log.source,
      deviceModel: log.healthConnect?.deviceModel || null,
    })),
    summary: {
      avgSleep,
      avgSleepScore,
      totalSleepHours: +(totalMinutes / 60).toFixed(1),
      daysTracked: ordered.length,
    },
  };
};

module.exports = {
  normalizeSleepRecord,
  saveSleepHistory,
  buildSleepTrends,
};
