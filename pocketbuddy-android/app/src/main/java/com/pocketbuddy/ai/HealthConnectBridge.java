package com.pocketbuddy.ai;

import android.content.Context;
import android.webkit.JavascriptInterface;

import androidx.annotation.NonNull;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;

import java.util.concurrent.CompletableFuture;

/**
 * HealthConnectBridge
 *
 * This class is injected into the WebView as "window.HealthConnectBridge".
 * JavaScript in PocketBuddy calls methods on this object to read real
 * health data from Android Health Connect (connected smartwatch / Wear OS).
 *
 * JavaScript usage (already written in healthConnectService.js):
 *   const sleep = JSON.parse(window.HealthConnectBridge.getSleepData(startDate, endDate));
 *   const steps = JSON.parse(window.HealthConnectBridge.getStepsData(startDate, endDate));
 *   const hr    = JSON.parse(window.HealthConnectBridge.getHeartRateData(startDate, endDate));
 *   const act   = JSON.parse(window.HealthConnectBridge.getActivityData(startDate, endDate));
 */
public class HealthConnectBridge {

    private final Context context;
    private final HealthConnectManager manager;
    private final Gson gson;

    public HealthConnectBridge(Context context, HealthConnectManager manager) {
        this.context = context;
        this.manager = manager;
        this.gson = new GsonBuilder().setPrettyPrinting().create();
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Sleep Data
    // Returns JSON: [{ date, startTime, endTime, durationMinutes, quality,
    //                  deepSleepMinutes, remSleepMinutes, lightSleepMinutes }]
    // ─────────────────────────────────────────────────────────────────────────
    @JavascriptInterface
    @NonNull
    public String getSleepData(String startDateIso, String endDateIso) {
        try {
            // Block on async call — JS interface must return synchronously
            CompletableFuture<String> future = new CompletableFuture<>();
            manager.readSleepData(startDateIso, endDateIso, future::complete);
            return future.get(); // blocks calling thread (JS thread, not UI thread)
        } catch (Exception e) {
            android.util.Log.e("HealthConnectBridge", "getSleepData error", e);
            return "[]";
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Steps Data
    // Returns JSON: [{ date, count }]
    // ─────────────────────────────────────────────────────────────────────────
    @JavascriptInterface
    @NonNull
    public String getStepsData(String startDateIso, String endDateIso) {
        try {
            CompletableFuture<String> future = new CompletableFuture<>();
            manager.readStepsData(startDateIso, endDateIso, future::complete);
            return future.get();
        } catch (Exception e) {
            android.util.Log.e("HealthConnectBridge", "getStepsData error", e);
            return "[]";
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Heart Rate Data
    // Returns JSON: [{ date, avgBpm, maxBpm, minBpm, samples }]
    // ─────────────────────────────────────────────────────────────────────────
    @JavascriptInterface
    @NonNull
    public String getHeartRateData(String startDateIso, String endDateIso) {
        try {
            CompletableFuture<String> future = new CompletableFuture<>();
            manager.readHeartRateData(startDateIso, endDateIso, future::complete);
            return future.get();
        } catch (Exception e) {
            android.util.Log.e("HealthConnectBridge", "getHeartRateData error", e);
            return "[]";
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Activity Data (calories + active minutes)
    // Returns JSON: [{ date, activeMinutes, calories, distanceKm }]
    // ─────────────────────────────────────────────────────────────────────────
    @JavascriptInterface
    @NonNull
    public String getActivityData(String startDateIso, String endDateIso) {
        try {
            CompletableFuture<String> future = new CompletableFuture<>();
            manager.readActivityData(startDateIso, endDateIso, future::complete);
            return future.get();
        } catch (Exception e) {
            android.util.Log.e("HealthConnectBridge", "getActivityData error", e);
            return "[]";
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Permission check — called by JS before reading data
    // Returns: "granted" | "denied" | "unavailable"
    // ─────────────────────────────────────────────────────────────────────────
    @JavascriptInterface
    @NonNull
    public String checkPermissions() {
        try {
            CompletableFuture<String> future = new CompletableFuture<>();
            manager.checkPermissions(future::complete);
            return future.get();
        } catch (Exception e) {
            return "unavailable";
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Device info — connected watch name from Health Connect metadata
    // Returns: "{ brand, model, lastSync }"
    // ─────────────────────────────────────────────────────────────────────────
    @JavascriptInterface
    @NonNull
    public String getConnectedDevices() {
        try {
            CompletableFuture<String> future = new CompletableFuture<>();
            manager.getConnectedDevices(future::complete);
            return future.get();
        } catch (Exception e) {
            return "[]";
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // SDK version check
    // ─────────────────────────────────────────────────────────────────────────
    @JavascriptInterface
    @NonNull
    public String getHealthConnectStatus() {
        try {
            int status = HealthConnectManager.getSdkStatus(context);
            return gson.toJson(new StatusResult(status,
                    status == 3 ? "available" : status == 2 ? "update_required" : "unavailable"));
        } catch (Exception e) {
            return "{\"status\": -1, \"label\": \"error\"}";
        }
    }

    private static class StatusResult {
        int code;
        String label;
        StatusResult(int code, String label) { this.code = code; this.label = label; }
    }
}
