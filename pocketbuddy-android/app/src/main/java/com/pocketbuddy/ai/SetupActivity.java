package com.pocketbuddy.ai;

import android.animation.ObjectAnimator;
import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.text.TextUtils;
import android.view.View;
import android.widget.Button;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

import androidx.appcompat.app.AppCompatActivity;
import androidx.cardview.widget.CardView;

/**
 * SetupActivity — First-launch wizard.
 *
 * 3 options shown as cards:
 *  ☁️  Cloud   — uses the production URL (recommended, zero config)
 *  📡  Local   — auto-scans Wi-Fi to find the server automatically
 *  🔧  Custom  — user types any URL manually
 *
 * After selection, saves the URL to SettingsManager and goes to MainActivity.
 */
public class SetupActivity extends AppCompatActivity {

    private Handler uiHandler;
    private LinearLayout cardCloud, cardLocal, cardCustom;
    private LinearLayout panelScanning, panelCustomInput;
    private ProgressBar scanProgress;
    private TextView tvScanStatus, tvScanSubtitle;
    private EditText etCustomUrl;
    private Button btnConfirmCustom;
    private SettingsManager settings;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_setup);
        uiHandler = new Handler(Looper.getMainLooper());
        settings = SettingsManager.get(this);

        // If already set up, go straight to main
        if (settings.isSetupDone()) {
            goToMain();
            return;
        }

        bindViews();
        setupClickListeners();
    }

    private void bindViews() {
        cardCloud       = findViewById(R.id.cardCloud);
        cardLocal       = findViewById(R.id.cardLocal);
        cardCustom      = findViewById(R.id.cardCustom);
        panelScanning   = findViewById(R.id.panelScanning);
        panelCustomInput= findViewById(R.id.panelCustomInput);
        scanProgress    = findViewById(R.id.scanProgress);
        tvScanStatus    = findViewById(R.id.tvScanStatus);
        tvScanSubtitle  = findViewById(R.id.tvScanSubtitle);
        etCustomUrl     = findViewById(R.id.etCustomUrl);
        btnConfirmCustom= findViewById(R.id.btnConfirmCustom);
    }

    private void setupClickListeners() {
        // ── ☁️ Cloud Mode ────────────────────────────────────────────────────
        cardCloud.setOnClickListener(v -> {
            settings.setServerUrl(SettingsManager.DEFAULT_CLOUD_URL);
            settings.setServerMode(SettingsManager.ServerMode.CLOUD);
            settings.markSetupDone();
            showSuccess("Using cloud server ☁️");
            goToMainDelayed(800);
        });

        // ── 📡 Auto-Discover ─────────────────────────────────────────────────
        cardLocal.setOnClickListener(v -> {
            panelScanning.setVisibility(View.VISIBLE);
            panelCustomInput.setVisibility(View.GONE);
            setCardsEnabled(false);
            tvScanStatus.setText("Scanning your Wi-Fi network...");
            tvScanSubtitle.setText("Searching for PocketBuddy server on local network");
            animateProgress();
            startAutoDiscover();
        });

        // ── 🔧 Custom URL ────────────────────────────────────────────────────
        cardCustom.setOnClickListener(v -> {
            panelCustomInput.setVisibility(View.VISIBLE);
            panelScanning.setVisibility(View.GONE);
            etCustomUrl.setText("http://");
            etCustomUrl.requestFocus();
        });

        btnConfirmCustom.setOnClickListener(v -> {
            String url = etCustomUrl.getText().toString().trim();
            if (TextUtils.isEmpty(url) || !url.startsWith("http")) {
                etCustomUrl.setError("Enter a valid URL starting with http://");
                return;
            }
            // Remove trailing slash
            if (url.endsWith("/")) url = url.substring(0, url.length() - 1);

            final String finalUrl = url;
            tvScanStatus.setText("Checking connection...");
            panelScanning.setVisibility(View.VISIBLE);
            new Thread(() -> {
                boolean ok = NetworkScanner.isReachable(finalUrl);
                uiHandler.post(() -> {
                    if (ok) {
                        settings.setServerUrl(finalUrl);
                        settings.setServerMode(SettingsManager.ServerMode.CUSTOM);
                        settings.markSetupDone();
                        showSuccess("Connected! ✅");
                        goToMainDelayed(800);
                    } else {
                        // Save anyway — user may be offline during setup
                        settings.setServerUrl(finalUrl);
                        settings.setServerMode(SettingsManager.ServerMode.CUSTOM);
                        settings.markSetupDone();
                        showSuccess("URL saved (server unreachable right now)");
                        goToMainDelayed(1200);
                    }
                });
            }).start();
        });
    }

    // ── Auto-Discover logic ──────────────────────────────────────────────────
    private void startAutoDiscover() {
        NetworkScanner.discover(new NetworkScanner.ScanCallback() {
            @Override
            public void onFound(String serverUrl) {
                uiHandler.post(() -> {
                    scanProgress.setProgress(100);
                    tvScanStatus.setText("✅ Server found!");
                    tvScanSubtitle.setText(serverUrl);
                    settings.setServerUrl(serverUrl);
                    settings.setServerMode(SettingsManager.ServerMode.LOCAL);
                    settings.markSetupDone();
                    goToMainDelayed(1000);
                });
            }

            @Override
            public void onNotFound() {
                uiHandler.post(() -> {
                    panelScanning.setVisibility(View.GONE);
                    setCardsEnabled(true);
                    Toast.makeText(SetupActivity.this,
                            "No server found on this network. Try Cloud mode or enter URL manually.",
                            Toast.LENGTH_LONG).show();
                });
            }

            @Override
            public void onProgress(int scanned, int total) {
                uiHandler.post(() -> {
                    int pct = (scanned * 100) / total;
                    scanProgress.setProgress(pct);
                    tvScanStatus.setText("Scanning... " + pct + "%");
                });
            }
        });
    }

    // ── Helpers ──────────────────────────────────────────────────────────────
    private void animateProgress() {
        scanProgress.setProgress(0);
    }

    private void showSuccess(String message) {
        tvScanStatus.setText(message);
        panelScanning.setVisibility(View.VISIBLE);
    }

    private void setCardsEnabled(boolean enabled) {
        cardCloud.setEnabled(enabled);
        cardLocal.setEnabled(enabled);
        cardCustom.setEnabled(enabled);
        float alpha = enabled ? 1.0f : 0.5f;
        cardCloud.setAlpha(alpha);
        cardLocal.setAlpha(alpha);
        cardCustom.setAlpha(alpha);
    }

    private void goToMain() {
        startActivity(new Intent(this, MainActivity.class));
        finish();
    }

    private void goToMainDelayed(long delayMs) {
        uiHandler.postDelayed(this::goToMain, delayMs);
    }
}
