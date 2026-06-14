package com.pocketbuddy.ai;

import android.content.Context;
import android.content.SharedPreferences;

/**
 * SettingsManager — persists user's server URL in SharedPreferences.
 * All activities read/write via this singleton, so the IP is entered once
 * and remembered across app restarts.
 */
public class SettingsManager {

    private static final String PREFS_NAME  = "pocketbuddy_prefs";
    private static final String KEY_URL     = "server_url";
    private static final String KEY_MODE    = "server_mode";   // "cloud" | "local" | "custom"
    private static final String KEY_SETUP   = "setup_done";

    // ── Default production URL (change to your Vercel/Railway/Render URL) ──
    public static final String DEFAULT_CLOUD_URL = "https://pocketbuddy-ai.vercel.app";

    public enum ServerMode { CLOUD, LOCAL, CUSTOM }

    private static SettingsManager instance;
    private final SharedPreferences prefs;

    private SettingsManager(Context ctx) {
        prefs = ctx.getApplicationContext()
                   .getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
    }

    public static synchronized SettingsManager get(Context ctx) {
        if (instance == null) instance = new SettingsManager(ctx);
        return instance;
    }

    // ── Server URL ──────────────────────────────────────────────────────────

    public String getServerUrl() {
        return prefs.getString(KEY_URL, DEFAULT_CLOUD_URL);
    }

    public void setServerUrl(String url) {
        prefs.edit().putString(KEY_URL, url).apply();
    }

    // ── Mode ────────────────────────────────────────────────────────────────

    public ServerMode getServerMode() {
        String raw = prefs.getString(KEY_MODE, ServerMode.CLOUD.name());
        try { return ServerMode.valueOf(raw); }
        catch (Exception e) { return ServerMode.CLOUD; }
    }

    public void setServerMode(ServerMode mode) {
        prefs.edit().putString(KEY_MODE, mode.name()).apply();
    }

    // ── First-run flag ───────────────────────────────────────────────────────

    public boolean isSetupDone() {
        return prefs.getBoolean(KEY_SETUP, false);
    }

    public void markSetupDone() {
        prefs.edit().putBoolean(KEY_SETUP, true).apply();
    }

    public void resetSetup() {
        prefs.edit().remove(KEY_SETUP).apply();
    }
}
