const Wellness = require('../models/Wellness');
const { runAgentWorkflow } = require('../services/agentService');
const { syncHealthConnect, getWeeklySummary, getSupportedDevices } = require('../services/healthConnectService');
const { saveSleepHistory, buildSleepTrends } = require('../services/sleepDataService');

const saveHealthConnectEntries = async (userId, data, { source = 'health_connect', deviceName = 'Health Connect device' } = {}) => {
  return saveSleepHistory(userId, data, {
    source,
    deviceType: source === 'mock' ? 'DEMO' : 'HEALTH_CONNECT',
    deviceInfo: { name: deviceName },
  });
};

// @desc  Log wellness entry
// @route POST /api/wellness
const logWellness = async (req, res) => {
  try {
    const { sleepHours, stressLevel, mood, notes, date, steps, activeMinutes } = req.body;

    if (sleepHours === undefined || stressLevel === undefined || mood === undefined) {
      return res.status(400).json({ success: false, message: 'Sleep, stress, and mood are required' });
    }

    const wellness = await Wellness.create({
      userId: req.user._id,
      sleepHours,
      stressLevel,
      mood,
      notes: notes || '',
      date: date || new Date(),
      steps: steps || 0,
      activeMinutes: activeMinutes || 0,
      source: 'manual',
    });

    // Trigger agentic workflow asynchronously
    runAgentWorkflow(req.user._id, 'wellness_added').catch((err) =>
      console.error('Agent workflow failed:', err.message)
    );

    res.status(201).json({ success: true, wellness });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc  Get wellness history
// @route GET /api/wellness/history
const getWellnessHistory = async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const since = new Date();
    since.setDate(since.getDate() - parseInt(days));

    const logs = await Wellness.find({
      userId: req.user._id,
      date: { $gte: since },
    }).sort({ date: -1 });

    res.json({ success: true, logs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc  Get wellness trends (aggregated)
// @route GET /api/wellness/trends
const getWellnessTrends = async (req, res) => {
  try {
    const { days = 14 } = req.query;
    const since = new Date();
    since.setDate(since.getDate() - parseInt(days));

    const logs = await Wellness.find({
      userId: req.user._id,
      date: { $gte: since },
    }).sort({ date: 1 });

    const trends = logs.map((log) => ({
      date: log.date.toISOString().split('T')[0],
      sleepHours: log.sleepHours,
      sleepDurationMinutes: log.sleepDurationMinutes || Math.round(log.sleepHours * 60),
      sleepScore: log.sleepScore || null,
      stressLevel: log.stressLevel,
      mood: log.mood,
      steps: log.steps,
      activeMinutes: log.activeMinutes,
      source: log.source,
    }));

    // Averages
    const avgSleep = logs.length ? +(logs.reduce((a, l) => a + l.sleepHours, 0) / logs.length).toFixed(1) : 0;
    const avgStress = logs.length ? +(logs.reduce((a, l) => a + l.stressLevel, 0) / logs.length).toFixed(1) : 0;
    const avgMood = logs.length ? +(logs.reduce((a, l) => a + l.mood, 0) / logs.length).toFixed(1) : 0;
    const avgSleepScore = logs.length
      ? Math.round(logs.reduce((a, l) => a + (l.sleepScore || 70), 0) / logs.length)
      : 0;

    res.json({
      success: true,
      trends,
      averages: { avgSleep, avgStress, avgMood, avgSleepScore },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc  Sync Health Connect (supports device type selection)
// @route GET /api/wellness/health-connect/sync
const syncHealthConnectData = async (req, res) => {
  try {
    const { save = 'false', deviceType = 'MI_BAND', days = 7 } = req.query;

    const result = await syncHealthConnect(req.user._id, parseInt(days), deviceType);

    if (save === 'true' && result.data) {
      await saveHealthConnectEntries(req.user._id, result.data, {
        source: result.isLive ? 'health_connect' : 'mock',
        deviceName: result.deviceInfo?.name || deviceType,
      });

      runAgentWorkflow(req.user._id, 'wellness_added').catch(() => {});
    }

    // Weekly summary
    const summary = getWeeklySummary(result.data);

    res.json({
      success: true,
      ...result,
      summary,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc  Import live Health Connect data captured by the Android WebView bridge
// @route POST /api/wellness/health-connect/import
const importHealthConnectData = async (req, res) => {
  try {
    const { data = [], deviceType = 'HEALTH_CONNECT', deviceInfo = {} } = req.body;

    if (!Array.isArray(data) || data.length === 0) {
      return res.status(400).json({ success: false, message: 'Health Connect data is required' });
    }

    const validData = data.filter((d) => d?.date && d.sleepHours !== undefined);
    if (!validData.length) {
      return res.status(400).json({ success: false, message: 'No valid Health Connect records found' });
    }

    const deviceName = deviceInfo.name || deviceInfo.model || deviceType;
    await saveSleepHistory(req.user._id, validData, {
      source: 'health_connect',
      deviceType,
      deviceInfo: { ...deviceInfo, name: deviceName },
    });

    runAgentWorkflow(req.user._id, 'wellness_added').catch(() => {});

    res.status(201).json({
      success: true,
      mode: 'android_health_connect',
      modeLabel: 'Android Health Connect',
      message: `Imported ${validData.length} Health Connect records`,
      data: validData,
      summary: getWeeklySummary(validData),
      deviceType,
      deviceInfo,
      isLive: true,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc  Get sleep history imported from Health Connect or demo mode
// @route GET /api/wellness/sleep/history
const getSleepHistory = async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const since = new Date();
    since.setDate(since.getDate() - parseInt(days));

    const logs = await Wellness.find({
      userId: req.user._id,
      date: { $gte: since },
      source: { $in: ['health_connect', 'mock'] },
    }).sort({ date: -1 });

    res.json({ success: true, logs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc  Get sleep trends for dashboard charts
// @route GET /api/wellness/sleep/trends
const getSleepTrends = async (req, res) => {
  try {
    const { days = 14 } = req.query;
    const since = new Date();
    since.setDate(since.getDate() - parseInt(days));

    const logs = await Wellness.find({
      userId: req.user._id,
      date: { $gte: since },
      source: { $in: ['health_connect', 'mock'] },
    }).sort({ date: 1 });

    res.json({ success: true, ...buildSleepTrends(logs) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc  Get list of supported smartwatch devices
// @route GET /api/wellness/health-connect/devices
const getSupportedDevicesList = (req, res) => {
  try {
    const devices = getSupportedDevices();
    res.json({ success: true, devices });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc  Delete wellness entry
// @route DELETE /api/wellness/:id
const deleteWellness = async (req, res) => {
  try {
    const entry = await Wellness.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!entry) return res.status(404).json({ success: false, message: 'Entry not found' });
    res.json({ success: true, message: 'Entry deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { logWellness, getWellnessHistory, getWellnessTrends, syncHealthConnectData, importHealthConnectData, getSleepHistory, getSleepTrends, getSupportedDevicesList, deleteWellness };
