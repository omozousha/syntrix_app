import { Capacitor, registerPlugin } from '@capacitor/core';

export type NotificationPolicyStatus = {
  hasPolicyAccess: boolean;
  channelExists: boolean;
  channelBypassDnd: boolean;
  channelImportance: number;
};

type NotificationPolicyPlugin = {
  getStatus(options: { channelId: string }): Promise<NotificationPolicyStatus>;
  openPolicySettings(): Promise<void>;
  ensureCriticalChannel(options: {
    channelId: string;
    name: string;
    description: string;
  }): Promise<NotificationPolicyStatus>;
};

const NotificationPolicy = registerPlugin<NotificationPolicyPlugin>('NotificationPolicy');

export function canUseNotificationPolicy() {
  return Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('NotificationPolicy');
}

export async function getNotificationPolicyStatus(channelId: string): Promise<NotificationPolicyStatus> {
  if (!canUseNotificationPolicy()) {
    return {
      hasPolicyAccess: true,
      channelExists: true,
      channelBypassDnd: true,
      channelImportance: 5,
    };
  }

  return NotificationPolicy.getStatus({ channelId });
}

export async function openNotificationPolicySettings() {
  if (!canUseNotificationPolicy()) return;
  await NotificationPolicy.openPolicySettings();
}

export async function ensureDndBypassNotificationChannel(channelId: string) {
  if (!canUseNotificationPolicy()) {
    return getNotificationPolicyStatus(channelId);
  }

  return NotificationPolicy.ensureCriticalChannel({
    channelId,
    name: 'Syntrix Alerts',
    description: 'Important Syntrix-One task and validation updates.',
  });
}
