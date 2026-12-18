package io.syntrixone.app;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.Context;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.webkit.WebSettings;
import android.webkit.WebView;

import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.core.app.NotificationCompat;

import com.getcapacitor.BridgeActivity;

@SuppressWarnings("deprecation")
public class MainActivity extends BridgeActivity {
    private static final String HIGH_PRIORITY_CHANNEL_ID = "syntrix_high_priority";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(ImageSaverPlugin.class);
        registerPlugin(NotificationPolicyPlugin.class);
        registerPlugin(TorchPlugin.class);
        registerPlugin(BarcodeScannerPlugin.class);
        super.onCreate(savedInstanceState);
        ensureHighPriorityNotificationChannel();
        configureSystemBars();
        optimizeWebView();
    }

    private void ensureHighPriorityNotificationChannel() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
            return;
        }

        NotificationManager manager = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager == null) {
            return;
        }

        boolean hasPolicyAccess = Build.VERSION.SDK_INT < Build.VERSION_CODES.M
            || manager.isNotificationPolicyAccessGranted();
        NotificationChannel current = manager.getNotificationChannel(HIGH_PRIORITY_CHANNEL_ID);

        if (current != null && hasPolicyAccess && !current.canBypassDnd()) {
            manager.deleteNotificationChannel(HIGH_PRIORITY_CHANNEL_ID);
        }

        NotificationChannel channel = new NotificationChannel(
            HIGH_PRIORITY_CHANNEL_ID,
            "Syntrix Alerts",
            NotificationManager.IMPORTANCE_MAX
        );
        channel.setDescription("Important Syntrix-One task and validation updates.");
        channel.setLockscreenVisibility(NotificationCompat.VISIBILITY_PUBLIC);
        channel.enableLights(true);
        channel.setLightColor(Color.parseColor("#2563EB"));
        channel.enableVibration(true);

        if (hasPolicyAccess) {
            try {
                channel.setBypassDnd(true);
            } catch (SecurityException ignored) {
                // Android requires user-granted notification policy access.
            }
        }

        manager.createNotificationChannel(channel);
    }

    private void configureSystemBars() {
        Window window = getWindow();
        // Capacitor's native inset fallback starts at Android 15.
        boolean edgeToEdge = Build.VERSION.SDK_INT >= Build.VERSION_CODES.VANILLA_ICE_CREAM;
        WindowCompat.setDecorFitsSystemWindows(window, !edgeToEdge);
        window.setStatusBarColor(edgeToEdge ? Color.TRANSPARENT : Color.WHITE);
        window.setNavigationBarColor(edgeToEdge ? Color.TRANSPARENT : Color.BLACK);
        // The root <body> element carries the app background color (CSS
        // --background token). Making the window background transparent lets
        // native views (PreviewView for QR scanner) show through the
        // transparent WebView when barcode-scanner-active is set.
        window.setBackgroundDrawable(null);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            window.setNavigationBarContrastEnforced(false);
            window.setStatusBarContrastEnforced(false);
        }

        WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(window, window.getDecorView());
        controller.setAppearanceLightStatusBars(true);
        controller.setAppearanceLightNavigationBars(edgeToEdge);
    }

    @SuppressWarnings("deprecation")
    private void optimizeWebView() {
        WebView webView = getBridge().getWebView();
        if (webView == null) {
            return;
        }

        WebSettings settings = webView.getSettings();
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        settings.setMediaPlaybackRequiresUserGesture(false);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            settings.setSafeBrowsingEnabled(true);
        }

        webView.setLayerType(View.LAYER_TYPE_HARDWARE, null);
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        // BarcodeScannerPlugin draws a CameraX PreviewView behind this WebView;
        // an opaque WebView would hide it. `barcode-scanner-active` on <body>
        // restores the transparent look only while the scanner is open.
        webView.setBackgroundColor(Color.TRANSPARENT);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            webView.setScrollContainer(false);
        }
    }
}
