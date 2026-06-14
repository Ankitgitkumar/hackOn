package com.pocketbuddy.ai;

import android.util.Log;

import java.io.IOException;
import java.net.HttpURLConnection;
import java.net.InetAddress;
import java.net.URL;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * NetworkScanner
 *
 * Scans the local Wi-Fi subnet (e.g. 192.168.1.x) for a running
 * PocketBuddy server. It hits /api/health on port 5001 for each IP
 * and returns the first that responds.
 *
 * Users never need to know or type an IP address.
 */
public class NetworkScanner {

    private static final String TAG = "NetworkScanner";
    private static final int SERVER_PORT = 5001;
    private static final String HEALTH_PATH = "/api/health";
    private static final int CONNECT_TIMEOUT_MS = 400;
    private static final int SCAN_THREADS = 30; // parallel scans

    public interface ScanCallback {
        void onFound(String serverUrl);
        void onNotFound();
        void onProgress(int scanned, int total);
    }

    /**
     * Discover the PocketBuddy server on the local network.
     * Runs asynchronously; callback is called on a background thread.
     */
    public static void discover(ScanCallback callback) {
        ExecutorService pool = Executors.newFixedThreadPool(SCAN_THREADS);
        AtomicBoolean found = new AtomicBoolean(false);

        new Thread(() -> {
            try {
                // Get this device's IP to determine the subnet
                InetAddress localAddr = getLocalIp();
                if (localAddr == null) {
                    callback.onNotFound();
                    return;
                }

                byte[] base = localAddr.getAddress();
                int total = 254;
                List<Runnable> tasks = new ArrayList<>();

                for (int i = 1; i <= 254; i++) {
                    final int octet = i;
                    tasks.add(() -> {
                        if (found.get()) return;
                        try {
                            base[3] = (byte) octet;
                            InetAddress addr = InetAddress.getByAddress(base);
                            String ip = addr.getHostAddress();
                            String testUrl = "http://" + ip + ":" + SERVER_PORT + HEALTH_PATH;

                            HttpURLConnection conn = (HttpURLConnection)
                                    new URL(testUrl).openConnection();
                            conn.setConnectTimeout(CONNECT_TIMEOUT_MS);
                            conn.setReadTimeout(CONNECT_TIMEOUT_MS);
                            conn.setRequestMethod("GET");

                            int code = conn.getResponseCode();
                            if (code == 200 && !found.getAndSet(true)) {
                                String serverUrl = "http://" + ip + ":" + SERVER_PORT;
                                Log.i(TAG, "✅ PocketBuddy server found at: " + serverUrl);
                                callback.onFound(serverUrl);
                            }
                            conn.disconnect();
                        } catch (IOException ignored) {
                            // Not this IP — continue scanning
                        }
                        // Progress reporting (approx)
                        callback.onProgress(octet, total);
                    });
                }

                // Submit all tasks
                for (Runnable task : tasks) pool.submit(task);
                pool.shutdown();
                pool.awaitTermination(15, TimeUnit.SECONDS);

                if (!found.get()) {
                    Log.w(TAG, "No PocketBuddy server found on subnet");
                    callback.onNotFound();
                }

            } catch (Exception e) {
                Log.e(TAG, "Scan error", e);
                callback.onNotFound();
            }
        }).start();
    }

    /**
     * Get the device's local Wi-Fi IP address.
     */
    private static InetAddress getLocalIp() {
        try {
            java.util.Enumeration<java.net.NetworkInterface> ifaces =
                    java.net.NetworkInterface.getNetworkInterfaces();
            while (ifaces.hasMoreElements()) {
                java.net.NetworkInterface iface = ifaces.nextElement();
                if (iface.isLoopback() || !iface.isUp()) continue;
                java.util.Enumeration<InetAddress> addrs = iface.getInetAddresses();
                while (addrs.hasMoreElements()) {
                    InetAddress addr = addrs.nextElement();
                    if (!addr.isLoopbackAddress() && addr instanceof java.net.Inet4Address) {
                        Log.i(TAG, "Local IP: " + addr.getHostAddress());
                        return addr;
                    }
                }
            }
        } catch (Exception e) {
            Log.e(TAG, "getLocalIp error", e);
        }
        return null;
    }

    /**
     * Quick check — is a specific URL reachable?
     */
    public static boolean isReachable(String baseUrl) {
        try {
            HttpURLConnection conn = (HttpURLConnection)
                    new URL(baseUrl + HEALTH_PATH).openConnection();
            conn.setConnectTimeout(2000);
            conn.setReadTimeout(2000);
            conn.setRequestMethod("GET");
            int code = conn.getResponseCode();
            conn.disconnect();
            return code == 200;
        } catch (Exception e) {
            return false;
        }
    }
}
