package com.pocketbuddy.ai;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.util.Log;

import androidx.activity.result.ActivityResultLauncher;
import androidx.health.connect.client.HealthConnectClient;
import androidx.health.connect.client.PermissionController;
import androidx.health.connect.client.permission.HealthPermission;
import androidx.health.connect.client.records.ActiveCaloriesBurnedRecord;
import androidx.health.connect.client.records.DistanceRecord;
import androidx.health.connect.client.records.ExerciseSessionRecord;
import androidx.health.connect.client.records.HeartRateRecord;
import androidx.health.connect.client.records.SleepSessionRecord;
import androidx.health.connect.client.records.StepsRecord;
import androidx.health.connect.client.request.AggregateGroupByDurationRequest;
import androidx.health.connect.client.request.AggregateRequest;
import androidx.health.connect.client.request.ReadRecordsRequest;
import androidx.health.connect.client.time.TimeRangeFilter;

import com.google.gson.Gson;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

import kotlin.coroutines.Continuation;
import kotlinx.coroutines.BuildersKt;
import kotlinx.coroutines.CoroutineScope;
import kotlinx.coroutines.Dispatchers;
import kotlinx.coroutines.GlobalScope;

/**
 * HealthConnectManager
 *
 * Handles all Health Connect API calls:
 * - Sleep sessions (SleepSessionRecord)
 * - Daily steps (StepsRecord)
 * - Heart rate (HeartRateRecord)
 * - Active calories + distance (ActiveCaloriesBurnedRecord, DistanceRecord)
 * - Connected watch detection from record metadata
 */
public class HealthConnectManager {

    private static final String TAG = "HealthConnectManager";
    private final Context context;
    private HealthConnectClient client;
    private final ExecutorService executor;
    private final Gson gson;

    // All required Health Connect permissions
    private static final Set<String> REQUIRED_PERMISSIONS = new HashSet<String>() {{
        add(HealthPermission.getReadPermission(SleepSessionRecord.class));
        add(HealthPermission.getReadPermission(StepsRecord.class));
        add(HealthPermission.getReadPermission(HeartRateRecord.class));
        add(HealthPermission.getReadPermission(ActiveCaloriesBurnedRecord.class));
        add(HealthPermission.getReadPermission(DistanceRecord.class));
        add(HealthPermission.getReadPermission(ExerciseSessionRecord.class));
    }};

    public HealthConnectManager(Context context) {
        this.context = context.getApplicationContext();
        this.executor = Executors.newCachedThreadPool();
        this.gson = new Gson();
        initClient();
    }

    private void initClient() {
        int status = HealthConnectClient.getSdkStatus(context);
        if (status == HealthConnectClient.SDK_AVAILABLE) {
            client = HealthConnectClient.getOrCreate(context);
            Log.i(TAG, "Health Connect client initialized");
        } else if (status == HealthConnectClient.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED) {
            Log.w(TAG, "Health Connect provider update required");
        } else {
            Log.w(TAG, "Health Connect not available on this device (SDK_UNAVAILABLE)");
        }
    }

    public static int getSdkStatus(Context context) {
        return HealthConnectClient.getSdkStatus(context);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Request permissions
    // ─────────────────────────────────────────────────────────────────────────
    public void requestPermissionsIfNeeded(ActivityResultLauncher<Intent> launcher) {
        if (client == null) return;
        executor.execute(() -> {
            try {
                Intent intent = PermissionController.createRequestPermissionResultContract()
                        .createIntent(context, REQUIRED_PERMISSIONS);
                launcher.launch(intent);
            } catch (Exception e) {
                Log.e(TAG, "Failed to request permissions", e);
            }
        });
    }

    public void checkPermissionsAndRun(Runnable onGranted) {
        if (client == null) return;
        executor.execute(() -> {
            BuildersKt.runBlocking(Dispatchers.getDefault(), (scope, continuation) -> {
                try {
                    Set<String> granted = (Set<String>) client.getGrantedPermissions(
                            (Continuation<? super Set<String>>) continuation);
                    if (granted.containsAll(REQUIRED_PERMISSIONS)) {
                        onGranted.run();
                    }
                } catch (Exception e) {
                    Log.e(TAG, "checkPermissionsAndRun error", e);
                }
                return null;
            });
        });
    }

    public void checkPermissions(Callback<String> callback) {
        if (client == null) { callback.onResult("unavailable"); return; }
        executor.execute(() -> {
            BuildersKt.runBlocking(Dispatchers.getDefault(), (scope, continuation) -> {
                try {
                    Set<String> granted = (Set<String>) client.getGrantedPermissions(
                            (Continuation<? super Set<String>>) continuation);
                    callback.onResult(granted.containsAll(REQUIRED_PERMISSIONS) ? "granted" : "denied");
                } catch (Exception e) {
                    callback.onResult("error: " + e.getMessage());
                }
                return null;
            });
        });
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Read Sleep Data
    // ─────────────────────────────────────────────────────────────────────────
    public void readSleepData(String startIso, String endIso, Callback<String> callback) {
        if (client == null) { callback.onResult("[]"); return; }

        executor.execute(() -> {
            BuildersKt.runBlocking(Dispatchers.getDefault(), (scope, continuation) -> {
                try {
                    Instant start = Instant.parse(startIso);
                    Instant end = Instant.parse(endIso);

                    ReadRecordsRequest<SleepSessionRecord> request = new ReadRecordsRequest<>(
                            SleepSessionRecord.class,
                            new TimeRangeFilter.Builder().setStartTime(start).setEndTime(end).build()
                    );

                    List<SleepSessionRecord> records = (List<SleepSessionRecord>)
                            client.readRecords(request, (Continuation<? super androidx.health.connect.client.response.ReadRecordsResponse<SleepSessionRecord>>) continuation);

                    List<Map<String, Object>> results = new ArrayList<>();
                    for (SleepSessionRecord record : records) {
                        long durationMs = record.getEndTime().toEpochMilli() - record.getStartTime().toEpochMilli();
                        long durationMins = durationMs / 60000;

                        // Break down sleep stages
                        long deepMins = 0, remMins = 0, lightMins = 0, awakeMins = 0;
                        if (record.getStages() != null) {
                            for (SleepSessionRecord.Stage stage : record.getStages()) {
                                long stageDurationMins = (stage.getEndTime().toEpochMilli()
                                        - stage.getStartTime().toEpochMilli()) / 60000;
                                switch (stage.getStage()) {
                                    case SleepSessionRecord.STAGE_TYPE_DEEP:
                                        deepMins += stageDurationMins; break;
                                    case SleepSessionRecord.STAGE_TYPE_REM:
                                        remMins += stageDurationMins; break;
                                    case SleepSessionRecord.STAGE_TYPE_LIGHT:
                                        lightMins += stageDurationMins; break;
                                    case SleepSessionRecord.STAGE_TYPE_AWAKE:
                                        awakeMins += stageDurationMins; break;
                                }
                            }
                        }

                        // Compute sleep score (0–100)
                        double hours = durationMins / 60.0;
                        int score = computeSleepScore(hours, deepMins, remMins, awakeMins);

                        String dateStr = LocalDate.ofInstant(record.getStartTime(), ZoneId.systemDefault())
                                .format(DateTimeFormatter.ISO_LOCAL_DATE);

                        Map<String, Object> item = new HashMap<>();
                        item.put("date", dateStr);
                        item.put("sessionId", record.getMetadata() != null ? record.getMetadata().getId() : null);
                        item.put("startTime", record.getStartTime().toString());
                        item.put("endTime", record.getEndTime().toString());
                        item.put("durationMinutes", durationMins);
                        item.put("sleepHours", Math.round(hours * 10.0) / 10.0);
                        item.put("sleepScore", score);
                        item.put("deepSleepMinutes", deepMins);
                        item.put("remSleepMinutes", remMins);
                        item.put("lightSleepMinutes", lightMins);
                        item.put("awakeMinutes", awakeMins);
                        item.put("deviceModel", getDeviceModel(record.getMetadata()));

                        results.add(item);
                    }

                    callback.onResult(gson.toJson(results));
                } catch (Exception e) {
                    Log.e(TAG, "readSleepData error", e);
                    callback.onResult("[]");
                }
                return null;
            });
        });
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Read Steps Data (aggregated per day)
    // ─────────────────────────────────────────────────────────────────────────
    public void readStepsData(String startIso, String endIso, Callback<String> callback) {
        if (client == null) { callback.onResult("[]"); return; }

        executor.execute(() -> {
            BuildersKt.runBlocking(Dispatchers.getDefault(), (scope, continuation) -> {
                try {
                    Instant start = Instant.parse(startIso);
                    Instant end = Instant.parse(endIso);

                    AggregateGroupByDurationRequest request = new AggregateGroupByDurationRequest(
                            new HashSet<>(java.util.Arrays.asList(StepsRecord.COUNT_TOTAL)),
                            new TimeRangeFilter.Builder().setStartTime(start).setEndTime(end).build(),
                            Duration.ofDays(1)
                    );

                    List<?> buckets = (List<?>) client.aggregateGroupByDuration(
                            request, (Continuation) continuation);

                    List<Map<String, Object>> results = new ArrayList<>();
                    for (Object bucket : buckets) {
                        androidx.health.connect.client.aggregate.AggregationResultGroupedByDuration b =
                                (androidx.health.connect.client.aggregate.AggregationResultGroupedByDuration) bucket;

                        Long count = (Long) b.getResult().get(StepsRecord.COUNT_TOTAL);
                        String dateStr = LocalDate.ofInstant(b.getStartTime(), ZoneId.systemDefault())
                                .format(DateTimeFormatter.ISO_LOCAL_DATE);

                        Map<String, Object> item = new HashMap<>();
                        item.put("date", dateStr);
                        item.put("count", count != null ? count : 0L);
                        results.add(item);
                    }

                    callback.onResult(gson.toJson(results));
                } catch (Exception e) {
                    Log.e(TAG, "readStepsData error", e);
                    callback.onResult("[]");
                }
                return null;
            });
        });
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Read Heart Rate Data
    // ─────────────────────────────────────────────────────────────────────────
    public void readHeartRateData(String startIso, String endIso, Callback<String> callback) {
        if (client == null) { callback.onResult("[]"); return; }

        executor.execute(() -> {
            BuildersKt.runBlocking(Dispatchers.getDefault(), (scope, continuation) -> {
                try {
                    Instant start = Instant.parse(startIso);
                    Instant end = Instant.parse(endIso);

                    ReadRecordsRequest<HeartRateRecord> request = new ReadRecordsRequest<>(
                            HeartRateRecord.class,
                            new TimeRangeFilter.Builder().setStartTime(start).setEndTime(end).build()
                    );

                    List<HeartRateRecord> records = (List<HeartRateRecord>)
                            client.readRecords(request, (Continuation) continuation);

                    // Group by day
                    Map<String, List<Long>> byDay = new HashMap<>();
                    for (HeartRateRecord record : records) {
                        String dateStr = LocalDate.ofInstant(record.getStartTime(), ZoneId.systemDefault())
                                .format(DateTimeFormatter.ISO_LOCAL_DATE);
                        byDay.putIfAbsent(dateStr, new ArrayList<>());
                        for (HeartRateRecord.Sample sample : record.getSamples()) {
                            byDay.get(dateStr).add(sample.getBeatsPerMinute());
                        }
                    }

                    List<Map<String, Object>> results = new ArrayList<>();
                    for (Map.Entry<String, List<Long>> entry : byDay.entrySet()) {
                        List<Long> bpms = entry.getValue();
                        long sum = 0, max = Long.MIN_VALUE, min = Long.MAX_VALUE;
                        for (long bpm : bpms) {
                            sum += bpm;
                            if (bpm > max) max = bpm;
                            if (bpm < min) min = bpm;
                        }
                        Map<String, Object> item = new HashMap<>();
                        item.put("date", entry.getKey());
                        item.put("avgBpm", bpms.isEmpty() ? 0 : sum / bpms.size());
                        item.put("maxBpm", bpms.isEmpty() ? 0 : max);
                        item.put("minBpm", bpms.isEmpty() ? 0 : min);
                        item.put("samples", bpms.size());
                        results.add(item);
                    }

                    callback.onResult(gson.toJson(results));
                } catch (Exception e) {
                    Log.e(TAG, "readHeartRateData error", e);
                    callback.onResult("[]");
                }
                return null;
            });
        });
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Read Activity Data (calories + distance per day)
    // ─────────────────────────────────────────────────────────────────────────
    public void readActivityData(String startIso, String endIso, Callback<String> callback) {
        if (client == null) { callback.onResult("[]"); return; }

        executor.execute(() -> {
            BuildersKt.runBlocking(Dispatchers.getDefault(), (scope, continuation) -> {
                try {
                    Instant start = Instant.parse(startIso);
                    Instant end = Instant.parse(endIso);

                    // Aggregate calories per day
                    AggregateGroupByDurationRequest calRequest = new AggregateGroupByDurationRequest(
                            new HashSet<>(java.util.Arrays.asList(
                                    ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL,
                                    DistanceRecord.DISTANCE_TOTAL
                            )),
                            new TimeRangeFilter.Builder().setStartTime(start).setEndTime(end).build(),
                            Duration.ofDays(1)
                    );

                    List<?> buckets = (List<?>) client.aggregateGroupByDuration(
                            calRequest, (Continuation) continuation);

                    List<Map<String, Object>> results = new ArrayList<>();
                    for (Object bucket : buckets) {
                        androidx.health.connect.client.aggregate.AggregationResultGroupedByDuration b =
                                (androidx.health.connect.client.aggregate.AggregationResultGroupedByDuration) bucket;

                        String dateStr = LocalDate.ofInstant(b.getStartTime(), ZoneId.systemDefault())
                                .format(DateTimeFormatter.ISO_LOCAL_DATE);

                        Double calories = null;
                        Object calValue = b.getResult().get(ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL);
                        if (calValue instanceof androidx.health.connect.client.units.Energy) {
                            calories = ((androidx.health.connect.client.units.Energy) calValue).inKilocalories();
                        }

                        Double distanceMeters = null;
                        Object distValue = b.getResult().get(DistanceRecord.DISTANCE_TOTAL);
                        if (distValue instanceof androidx.health.connect.client.units.Length) {
                            distanceMeters = ((androidx.health.connect.client.units.Length) distValue).inMeters();
                        }

                        Map<String, Object> item = new HashMap<>();
                        item.put("date", dateStr);
                        item.put("calories", calories != null ? (int) Math.round(calories) : 0);
                        item.put("distanceKm", distanceMeters != null ? Math.round(distanceMeters / 100.0) / 10.0 : 0);
                        item.put("activeMinutes", calories != null ? (int)(calories / 8.0) : 0); // rough estimate
                        results.add(item);
                    }

                    callback.onResult(gson.toJson(results));
                } catch (Exception e) {
                    Log.e(TAG, "readActivityData error", e);
                    callback.onResult("[]");
                }
                return null;
            });
        });
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Get connected device models from record metadata
    // ─────────────────────────────────────────────────────────────────────────
    public void getConnectedDevices(Callback<String> callback) {
        if (client == null) { callback.onResult("[]"); return; }
        executor.execute(() -> {
            BuildersKt.runBlocking(Dispatchers.getDefault(), (scope, continuation) -> {
                try {
                    Instant end = Instant.now();
                    Instant start = end.minus(Duration.ofDays(7));

                    ReadRecordsRequest<SleepSessionRecord> request = new ReadRecordsRequest<>(
                            SleepSessionRecord.class,
                            new TimeRangeFilter.Builder().setStartTime(start).setEndTime(end).build()
                    );
                    List<SleepSessionRecord> records = (List<SleepSessionRecord>)
                            client.readRecords(request, (Continuation) continuation);

                    Set<String> devices = new HashSet<>();
                    for (SleepSessionRecord r : records) {
                        String model = getDeviceModel(r.getMetadata());
                        if (model != null) devices.add(model);
                    }
                    callback.onResult(gson.toJson(new ArrayList<>(devices)));
                } catch (Exception e) {
                    callback.onResult("[]");
                }
                return null;
            });
        });
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Helpers
    // ─────────────────────────────────────────────────────────────────────────
    private String getDeviceModel(androidx.health.connect.client.records.metadata.Metadata metadata) {
        if (metadata == null || metadata.getDevice() == null) return null;
        return metadata.getDevice().getManufacturer() + " " + metadata.getDevice().getModel();
    }

    private int computeSleepScore(double hours, long deepMins, long remMins, long awakeMins) {
        int score = 0;
        // Duration component (max 50 pts)
        if (hours >= 8) score += 50;
        else if (hours >= 7) score += 42;
        else if (hours >= 6) score += 30;
        else if (hours >= 5) score += 18;
        else score += 5;
        // Deep sleep component (max 25 pts)
        double deepPct = hours > 0 ? (deepMins / 60.0) / hours : 0;
        score += Math.min(25, (int)(deepPct * 125)); // ideal ~20%
        // REM component (max 15 pts)
        double remPct = hours > 0 ? (remMins / 60.0) / hours : 0;
        score += (int)(remPct * 60);  // ideal ~25%
        // Awake penalty
        score -= (int)(awakeMins / 5.0);
        return Math.max(0, Math.min(100, score));
    }

    public interface Callback<T> {
        void onResult(T result);
    }
}
