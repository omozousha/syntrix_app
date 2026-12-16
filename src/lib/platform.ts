import { Capacitor } from '@capacitor/core';

export type AppPlatform = 'ios' | 'android' | 'web';

/** Runtime platform of the running app, evaluated once at startup. */
export function getAppPlatform(): AppPlatform {
  const platform = Capacitor.getPlatform();
  return platform === 'ios' ? 'ios' : platform === 'android' ? 'android' : 'web';
}

export const appPlatform: AppPlatform = getAppPlatform();
export const isIOS = appPlatform === 'ios';
export const isAndroid = appPlatform === 'android';
export const isNativeApp = appPlatform !== 'web';
