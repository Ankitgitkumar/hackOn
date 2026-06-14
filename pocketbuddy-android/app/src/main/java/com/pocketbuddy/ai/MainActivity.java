package com.pocketbuddy.ai;

import android.annotation.SuppressLint;
import android.Manifest;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.Menu;
import android.view.MenuItem;
import android.webkit.ConsoleMessage;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import androidx.health.connect.client.HealthConnectClient;
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout;

import com.pocketbuddy.ai.databinding.ActivityMainBinding;

/**
 * MainActivity — loads PocketBuddy using URL from SettingsManager.
 * No hardcoded IP. Users configure the URL once via SetupActivity.
 */
public class MainActivity extends AppCompatActivity {

    private static final int REQ_RECORD_AUDIO = 42;

    private ActivityMainBinding binding;
    private WebView webView;
    private HealthConnectManager healthConnectManager;
    private HealthConnectBridge healthConnectBridge;
    private VoiceRecognitionBridge voiceRecognitionBridge;
    private SettingsManager settings;

    private ActivityResultLauncher<Intent> permissionLauncher;

    @SuppressLint({"SetJavaScriptEnabled", "JavascriptInterface"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        settings = SettingsManager.get(this);

        // If setup not done, show wizard first
        if (!settings.isSetupDone()) {
            startActivity(new Intent(this, SetupActivity.class));
            finish();
            return;
        }

        binding = ActivityMainBinding.inflate(getLayoutInflater());
        setContentView(binding.getRoot());

        webView = binding.webView;
        SwipeRefreshLayout swipeRefresh = binding.swipeRefresh;

        healthConnectManager = new HealthConnectManager(this);
        healthConnectBridge = new HealthConnectBridge(this, healthConnectManager);
        voiceRecognitionBridge = new VoiceRecognitionBridge(this, webView);

        permissionLauncher = registerForActivityResult(
                new ActivityResultContracts.StartActivityForResult(),
                result -> healthConnectManager.checkPermissionsAndRun(() ->
                        webView.post(() -> webView.evaluateJavascript(
                                "window.dispatchEvent(new Event('healthConnectReady'))", null))
                )
        );

        setupWebView();
        requestAudioPermissionIfNeeded();

        // Load URL saved by the user — no hardcoded IP!
        webView.loadUrl(settings.getServerUrl());

        swipeRefresh.setColorSchemeColors(0xFF7C3AED, 0xFF06B6D4);
        swipeRefresh.setOnRefreshListener(() -> {
            webView.reload();
            swipeRefresh.setRefreshing(false);
        });

        healthConnectManager.requestPermissionsIfNeeded(permissionLauncher);
    }

    @SuppressLint({"SetJavaScriptEnabled", "JavascriptInterface"})
    private void setupWebView() {
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.KITKAT) {
            WebView.setWebContentsDebuggingEnabled(true);
        }

        webView.addJavascriptInterface(healthConnectBridge, "HealthConnectBridge");
        webView.addJavascriptInterface(voiceRecognitionBridge, "VoiceRecognitionBridge");

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                String url = request.getUrl().toString();
                String serverBase = SettingsManager.get(MainActivity.this).getServerUrl();
                if (!url.startsWith(serverBase)) {
                    startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
                    return true;
                }
                return false;
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                view.evaluateJavascript(
                    "window.__POCKETBUDDY_NATIVE__ = true;" +
                    "window.__DEVICE_BRAND__ = '" + Build.BRAND + "';" +
                    "window.__DEVICE_MODEL__ = '" + Build.MODEL + "';" +
                    "window.__ANDROID_VERSION__ = " + Build.VERSION.SDK_INT + ";" +
                    "window.dispatchEvent(new Event('pocketbuddyNativeReady'));",
                    null
                );
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onConsoleMessage(ConsoleMessage consoleMessage) {
                android.util.Log.d("PocketBuddy-JS",
                        consoleMessage.message() + " [line " + consoleMessage.lineNumber() + "]");
                return true;
            }

            @Override
            public void onPermissionRequest(PermissionRequest request) {
                if (Build.VERSION.SDK_INT < Build.VERSION_CODES.LOLLIPOP) return;

                for (String resource : request.getResources()) {
                    if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(resource)) {
                        if (ContextCompat.checkSelfPermission(
                                MainActivity.this,
                                Manifest.permission.RECORD_AUDIO
                        ) == PackageManager.PERMISSION_GRANTED) {
                            request.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
                        } else {
                            request.deny();
                            requestAudioPermissionIfNeeded();
                        }
                        return;
                    }
                }

                request.deny();
            }
        });
    }

    // ── Options menu — Settings gear icon ───────────────────────────────────
    private void requestAudioPermissionIfNeeded() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M &&
                ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO)
                        != PackageManager.PERMISSION_GRANTED) {
            ActivityCompat.requestPermissions(
                    this,
                    new String[]{Manifest.permission.RECORD_AUDIO},
                    REQ_RECORD_AUDIO
            );
        }
    }

    @Override
    public boolean onCreateOptionsMenu(Menu menu) {
        menu.add(Menu.NONE, 1, Menu.NONE, "Change Server")
            .setIcon(android.R.drawable.ic_menu_preferences)
            .setShowAsAction(MenuItem.SHOW_AS_ACTION_ALWAYS);
        return true;
    }

    @Override
    public boolean onOptionsItemSelected(MenuItem item) {
        if (item.getItemId() == 1) {
            // Reset setup and go to wizard
            settings.resetSetup();
            startActivity(new Intent(this, SetupActivity.class));
            finish();
            return true;
        }
        return super.onOptionsItemSelected(item);
    }

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        if (keyCode == KeyEvent.KEYCODE_BACK && webView.canGoBack()) {
            webView.goBack();
            return true;
        }
        return super.onKeyDown(keyCode, event);
    }

    @Override protected void onResume()  { super.onResume();  webView.onResume(); }
    @Override protected void onPause()   { super.onPause();   webView.onPause(); }
    @Override protected void onDestroy() {
        super.onDestroy();
        if (voiceRecognitionBridge != null) voiceRecognitionBridge.destroy();
        webView.destroy();
    }
}
