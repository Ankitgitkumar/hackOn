package com.pocketbuddy.ai;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;

import androidx.health.connect.client.HealthConnectClient;

/**
 * Transparent activity shown to user when they click "View permission usage"
 * from Health Connect privacy settings. Required for Play Store compliance.
 */
public class HealthPermissionActivity extends Activity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // Open Health Connect to show what data this app reads
        Intent intent = new Intent(Intent.ACTION_VIEW);
        intent.setData(android.net.Uri.parse("market://details?id=com.google.android.apps.healthdata"));
        startActivity(intent);
        finish();
    }
}
