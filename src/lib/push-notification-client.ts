import { Capacitor } from '@capacitor/core';
import { Device } from '@capacitor/device';
import { LocalNotifications, type ActionPerformed as LocalNotificationActionPerformed } from '@capacitor/local-notifications';
import { PushNotifications, type ActionPerformed, type PushNotificationSchema, type Token } from '@capacitor/push-notifications';
import { api } from '../services/api';
import { ensureDndBypassNotificationChannel } from './notification-policy';

const PUSH_TOKEN_KEY = 'syntrix_fcm_token';
export const PUSH_CHANNEL_ID = 'syntrix_high_priority';
const VALIDATION_REMINDER_ACTION_TYPE = 'validation_reminder_actions';
const DISMISS_ACTION_ID = 'dismiss';

export type PushNotificationHandlers = {
  onForeground?: (notification: PushNotificationSchema) => void;
  onAction?: (action: ActionPerformed) => void;
  onRegistrationError?: (error: unknown) => void;
};

async function showForegroundStatusNotification(notification: PushNotificationSchema) {
  const title = notification.title || notification.data?.title || 'Syntrix-One';
  const body = notification.body || notification.data?.body || 'Ada pembaruan validasi baru.';
  const isPersistent = notification.data?.persistent === true || notification.data?.persistent === 'true';

  await LocalNotifications.schedule({
    notifications: [
      {
        id: Date.now() % 2147483647,
        title,
        body,
        channelId: PUSH_CHANNEL_ID,
        actionTypeId: isPersistent ? VALIDATION_REMINDER_ACTION_TYPE : undefined,
        ongoing: isPersistent,
        autoCancel: !isPersistent,
        extra: notification.data || {},
      },
    ],
  }).catch(() => undefined);
}

export async function presentLocalNotification(title: string, body: string, data: Record<string, string> = {}) {
  await showForegroundStatusNotification({ id: data.notification_id ?? 'local', title, body, data });
}

async function dismissLocalNotification(action: LocalNotificationActionPerformed) {
  if (action.actionId !== DISMISS_ACTION_ID) return;
  const id = action.notification?.id;
  if (!id) return;
  await LocalNotifications.cancel({ notifications: [{ id }] }).catch(() => undefined);
  await LocalNotifications.removeDeliveredNotifications({
    notifications: [
      {
        id,
        title: action.notification.title || '',
        body: action.notification.body || '',
      },
    ],
  }).catch(() => undefined);
}

export async function setupPushNotifications(accessToken: string, handlers: PushNotificationHandlers = {}) {
  if (!Capacitor.isNativePlatform()) {
    return async () => undefined;
  }

  await PushNotifications.createChannel({
    id: PUSH_CHANNEL_ID,
    name: 'Syntrix Alerts',
    description: 'Important Syntrix-One task and validation updates.',
    importance: 5,
    visibility: 1,
    lights: true,
    lightColor: '#2563eb',
    vibration: true,
  }).catch(() => undefined);

  await LocalNotifications.createChannel({
    id: PUSH_CHANNEL_ID,
    name: 'Syntrix Alerts',
    description: 'Important Syntrix-One task and validation updates.',
    importance: 5,
    visibility: 1,
    lights: true,
    lightColor: '#2563eb',
    vibration: true,
  }).catch(() => undefined);

  await ensureDndBypassNotificationChannel(PUSH_CHANNEL_ID).catch(() => undefined);
  await LocalNotifications.registerActionTypes({
    types: [
      {
        id: VALIDATION_REMINDER_ACTION_TYPE,
        actions: [
          {
            id: DISMISS_ACTION_ID,
            title: 'Dismiss',
            destructive: false,
            foreground: false,
          },
        ],
      },
    ],
  }).catch(() => undefined);

  const permission = await PushNotifications.requestPermissions();
  if (permission.receive !== 'granted') {
    handlers.onRegistrationError?.(new Error('Notification permission is not granted.'));
    return async () => undefined;
  }

  const listeners = await Promise.all([
    PushNotifications.addListener('registration', async (token: Token) => {
      const deviceId = await Device.getId().then((result) => result.identifier).catch(() => null);
      const appVersion = await Device.getInfo().then((result) => result.osVersion).catch(() => null);
      localStorage.setItem(PUSH_TOKEN_KEY, token.value);
      await api.registerPushToken(accessToken, {
        token: token.value,
        platform: Capacitor.getPlatform() === 'ios' ? 'ios' : 'android',
        device_id: deviceId,
        app_version: appVersion,
      }).catch((error) => {
        handlers.onRegistrationError?.(error);
      });
    }),
    PushNotifications.addListener('registrationError', (error) => {
      handlers.onRegistrationError?.(error);
    }),
    PushNotifications.addListener('pushNotificationReceived', (notification) => {
      if (Capacitor.getPlatform() !== 'ios') void showForegroundStatusNotification(notification);
      handlers.onForeground?.(notification);
    }),
    PushNotifications.addListener('pushNotificationActionPerformed', (action) => {
      handlers.onAction?.(action);
    }),
    LocalNotifications.addListener('localNotificationActionPerformed', (action) => {
      void dismissLocalNotification(action);
    }),
  ]);

  await PushNotifications.register();

  return async () => {
    listeners.forEach((listener) => listener.remove());
  };
}

export async function unregisterPushNotifications(accessToken: string | null) {
  if (!accessToken || !Capacitor.isNativePlatform()) return;
  const token = localStorage.getItem(PUSH_TOKEN_KEY);
  if (!token) return;
  await api.revokePushToken(accessToken, token).catch((error) => {
    console.warn('Failed to revoke push token:', error);
  });
  localStorage.removeItem(PUSH_TOKEN_KEY);
}
