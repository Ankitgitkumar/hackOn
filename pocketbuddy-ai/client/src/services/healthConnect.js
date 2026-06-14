const parseBridgeJson = (value, fallback = []) => {
  try {
    return JSON.parse(value || JSON.stringify(fallback));
  } catch {
    return fallback;
  }
};

export const isHealthConnectBridgeAvailable = () =>
  typeof window !== 'undefined' &&
  window.HealthConnectBridge &&
  typeof window.HealthConnectBridge.getSleepData === 'function';

const indexByDate = (items) =>
  Object.fromEntries((items || []).filter((item) => item?.date).map((item) => [item.date, item]));

export const getWeeklySummary = (data) => {
  if (!data?.length) return null;

  const avgSleep = +(data.reduce((sum, day) => sum + Number(day.sleepHours || 0), 0) / data.length).toFixed(1);
  const avgSteps = Math.floor(data.reduce((sum, day) => sum + Number(day.steps || 0), 0) / data.length);
  const avgHeartRate = Math.floor(data.reduce((sum, day) => sum + Number(day.heartRateAvg || 72), 0) / data.length);
  const totalCalories = data.reduce((sum, day) => sum + Number(day.calories || 0), 0);
  const avgSleepScore = Math.floor(data.reduce((sum, day) => sum + Number(day.sleepScore || 70), 0) / data.length);
  const bestSleepDay = data.reduce((best, day) => Number(day.sleepHours || 0) > Number(best.sleepHours || 0) ? day : best, data[0]);
  const worstSleepDay = data.reduce((worst, day) => Number(day.sleepHours || 0) < Number(worst.sleepHours || 0) ? day : worst, data[0]);

  return {
    avgSleep,
    avgSteps,
    avgHeartRate,
    totalCalories,
    avgSleepScore,
    bestSleepDay,
    worstSleepDay,
    daysTracked: data.length,
  };
};

export const readHealthConnectFromBridge = async ({ days = 7, deviceType = 'MI_BAND', deviceInfo } = {}) => {
  if (!isHealthConnectBridgeAvailable()) {
    throw new Error('Android Health Connect bridge is not available');
  }

  const bridge = window.HealthConnectBridge;
  const permissionStatus = typeof bridge.checkPermissions === 'function' ? bridge.checkPermissions() : 'granted';
  if (permissionStatus !== 'granted') {
    throw new Error(`Health Connect permission status: ${permissionStatus}`);
  }

  const endDate = new Date().toISOString();
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  const startDateIso = startDate.toISOString();

  const [sleepRaw, stepsRaw, heartRateRaw, activityRaw, connectedDevicesRaw] = await Promise.all([
    Promise.resolve(bridge.getSleepData(startDateIso, endDate)),
    Promise.resolve(bridge.getStepsData(startDateIso, endDate)),
    Promise.resolve(bridge.getHeartRateData(startDateIso, endDate)),
    Promise.resolve(bridge.getActivityData(startDateIso, endDate)),
    Promise.resolve(typeof bridge.getConnectedDevices === 'function' ? bridge.getConnectedDevices() : '[]'),
  ]);

  const sleep = parseBridgeJson(sleepRaw);
  const stepsByDate = indexByDate(parseBridgeJson(stepsRaw));
  const heartRateByDate = indexByDate(parseBridgeJson(heartRateRaw));
  const activityByDate = indexByDate(parseBridgeJson(activityRaw));
  const connectedDevices = parseBridgeJson(connectedDevicesRaw);

  const data = sleep
    .filter((session) => session?.date)
    .map((session) => {
      const steps = stepsByDate[session.date] || {};
      const heartRate = heartRateByDate[session.date] || {};
      const activity = activityByDate[session.date] || {};

      return {
        date: session.date,
        sleepHours: Number(session.sleepHours || session.durationMinutes / 60 || 0),
        durationMinutes: Number(session.durationMinutes || session.sleepHours * 60 || 0),
        sleepScore: Number(session.sleepScore || 70),
        deepSleepMinutes: Number(session.deepSleepMinutes || 0),
        remSleepMinutes: Number(session.remSleepMinutes || 0),
        lightSleepMinutes: Number(session.lightSleepMinutes || 0),
        steps: Number(steps.count || 0),
        activeMinutes: Number(activity.activeMinutes || 0),
        heartRateAvg: Number(heartRate.avgBpm || 72),
        heartRateMax: Number(heartRate.maxBpm || 0),
        calories: Number(activity.calories || 0),
        distanceKm: Number(activity.distanceKm || 0),
        deviceModel: session.deviceModel || connectedDevices?.[0] || null,
        source: 'health_connect',
        deviceType,
      };
    });

  return {
    success: true,
    mode: 'android_health_connect',
    modeLabel: 'Android Health Connect',
    message: data.length
      ? 'Live data from Android Health Connect'
      : 'Health Connect is connected, but no sleep records were found for this period.',
    data,
    summary: getWeeklySummary(data),
    deviceType,
    deviceInfo: {
      ...deviceInfo,
      name: connectedDevices?.[0] || deviceInfo?.name || 'Health Connect device',
    },
    isLive: true,
  };
};
