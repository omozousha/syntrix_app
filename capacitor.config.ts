import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'io.syntrixone.app',
  appName: 'Syntrix-One',
  webDir: 'dist',
  plugins: {
    PushNotifications: {
      presentationOptions: ['banner', 'list', 'sound'],
    },
  },
  android: {
    allowMixedContent: false,
    backgroundColor: '#eef5ff',
    captureInput: true,
    webContentsDebuggingEnabled: false,
    zoomEnabled: false,
  },
};

export default config;
