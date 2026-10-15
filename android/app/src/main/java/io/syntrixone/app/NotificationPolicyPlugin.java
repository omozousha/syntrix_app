package io.syntrixone.app;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.os.Build;
import android.provider.Settings;

import androidx.core.app.NotificationCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "NotificationPolicy")
public class NotificationPolicyPlugin extends Plugin {
    @PluginMethod
    public void getStatus(PluginCall call) {
        String channelId = call.getString("channelId", "syntrix_high_priority");
        NotificationManager manager = getNotificationManager();
        JSObject result = new JSObject();

        boolean hasPolicyAccess = Build.VERSION.SDK_INT < Build.VERSION_CODES.M || manager.isNotificationPolicyAccessGranted();
        result.put("hasPolicyAccess", hasPolicyAccess);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = manager.getNotificationChannel(channelId);
            result.put("channelExists", channel != null);
            result.put("channelBypassDnd", channel != null && channel.canBypassDnd());
            result.put("channelImportance", channel != null ? channel.getImportance() : 0);
        } else {
            result.put("channelExists", true);
            result.put("channelBypassDnd", hasPolicyAccess);
            result.put("channelImportance", NotificationManager.IMPORTANCE_MAX);
        }

        call.resolve(result);
    }

    @PluginMethod
    public void openPolicySettings(PluginCall call) {
        Intent intent = new Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(intent);
        call.resolve();
    }

    @PluginMethod
    public void ensureCriticalChannel(PluginCall call) {
        String channelId = call.getString("channelId", "syntrix_high_priority");
        String channelName = call.getString("name", "Syntrix Alerts");
        String description = call.getString("description", "Important Syntrix-One task and validation updates.");
        NotificationManager manager = getNotificationManager();
        boolean hasPolicyAccess = Build.VERSION.SDK_INT < Build.VERSION_CODES.M || manager.isNotificationPolicyAccessGranted();

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel current = manager.getNotificationChannel(channelId);
            if (current != null && hasPolicyAccess && !current.canBypassDnd()) {
                manager.deleteNotificationChannel(channelId);
            }

            NotificationChannel channel = new NotificationChannel(
                channelId,
                channelName,
                NotificationManager.IMPORTANCE_MAX
            );
            channel.setDescription(description);
            channel.setLockscreenVisibility(NotificationCompat.VISIBILITY_PUBLIC);
            channel.enableLights(true);
            channel.setLightColor(Color.parseColor("#2563EB"));
            channel.enableVibration(true);

            if (hasPolicyAccess) {
                try {
                    channel.setBypassDnd(true);
                } catch (SecurityException ignored) {
                    hasPolicyAccess = false;
                }
            }

            manager.createNotificationChannel(channel);
        }

        JSObject result = new JSObject();
        result.put("hasPolicyAccess", hasPolicyAccess);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = manager.getNotificationChannel(channelId);
            result.put("channelBypassDnd", channel != null && channel.canBypassDnd());
            result.put("channelImportance", channel != null ? channel.getImportance() : 0);
        } else {
            result.put("channelBypassDnd", hasPolicyAccess);
            result.put("channelImportance", NotificationManager.IMPORTANCE_MAX);
        }
        call.resolve(result);
    }

    private NotificationManager getNotificationManager() {
        return (NotificationManager) getContext().getSystemService(Context.NOTIFICATION_SERVICE);
    }
}
