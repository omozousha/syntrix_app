package io.syntrixone.app;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.os.Build;

import androidx.core.app.NotificationCompat;

import com.capacitorjs.plugins.pushnotifications.MessagingService;
import com.google.firebase.messaging.RemoteMessage;

import java.util.Map;

public class SyntrixFirebaseMessagingService extends MessagingService {
    private static final String HIGH_PRIORITY_CHANNEL_ID = "syntrix_high_priority";

    @Override
    public void onMessageReceived(RemoteMessage remoteMessage) {
        Map<String, String> data = remoteMessage.getData();
        if (!isValidationReminder(data)) {
            super.onMessageReceived(remoteMessage);
            return;
        }

        ensureHighPriorityNotificationChannel();
        showValidationReminder(data);
    }

    private boolean isValidationReminder(Map<String, String> data) {
        if (data == null || data.isEmpty()) {
            return false;
        }
        String type = data.get("type");
        String notificationType = data.get("notification_type");
        String persistent = data.get("persistent");
        return "validation_reminder".equals(type)
            || "validation_reminder".equals(notificationType)
            || "true".equalsIgnoreCase(persistent);
    }

    private void showValidationReminder(Map<String, String> data) {
        String title = pick(data.get("title"), "Reminder validasi");
        String body = pick(data.get("body"), "Device menunggu validasi lapangan.");
        int notificationId = buildNotificationId(data);

        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        openIntent.putExtra("entity_id", data.get("entity_id"));
        openIntent.putExtra("notification_type", "validation_reminder");

        PendingIntent contentIntent = PendingIntent.getActivity(
            this,
            notificationId,
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        Intent dismissIntent = new Intent(this, DismissReminderReceiver.class);
        dismissIntent.setAction(DismissReminderReceiver.ACTION_DISMISS_REMINDER);
        dismissIntent.putExtra(DismissReminderReceiver.EXTRA_NOTIFICATION_ID, notificationId);

        PendingIntent dismissPendingIntent = PendingIntent.getBroadcast(
            this,
            notificationId,
            dismissIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        NotificationCompat.Builder builder = new NotificationCompat.Builder(this, HIGH_PRIORITY_CHANNEL_ID)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
            .setContentIntent(contentIntent)
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setCategory(NotificationCompat.CATEGORY_REMINDER)
            .setOngoing(true)
            .setAutoCancel(false)
            .setOnlyAlertOnce(true)
            .addAction(0, "Dismiss", dismissPendingIntent);

        NotificationManager manager = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager != null) {
            manager.notify(notificationId, builder.build());
        }
    }

    private int buildNotificationId(Map<String, String> data) {
        String seed = pick(data.get("entity_id"), data.get("request_id"), data.get("device_name"), String.valueOf(System.currentTimeMillis()));
        int hash = seed.hashCode();
        return hash == Integer.MIN_VALUE ? 1 : Math.abs(hash);
    }

    private String pick(String... values) {
        for (String value : values) {
            if (value != null && !value.trim().isEmpty()) {
                return value;
            }
        }
        return "";
    }

    private void ensureHighPriorityNotificationChannel() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
            return;
        }

        NotificationManager manager = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager == null) {
            return;
        }

        NotificationChannel current = manager.getNotificationChannel(HIGH_PRIORITY_CHANNEL_ID);
        if (current != null) {
            return;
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
        manager.createNotificationChannel(channel);
    }
}
