import { Capacitor, registerPlugin } from '@capacitor/core';

type TorchPlugin = {
  isAvailable(): Promise<{ available: boolean }>;
  enable(): Promise<{ on: boolean }>;
  disable(): Promise<{ on: boolean }>;
  toggle(): Promise<{ on: boolean }>;
};

const Torch = registerPlugin<TorchPlugin>('Torch');

export function canUseNativeTorch() {
  return Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('Torch');
}

export async function isNativeTorchAvailable() {
  if (!canUseNativeTorch()) return false;
  try {
    const result = await Torch.isAvailable();
    return result.available;
  } catch {
    return false;
  }
}

export async function setNativeTorch(on: boolean) {
  if (!canUseNativeTorch()) return;
  if (on) {
    await Torch.enable();
  } else {
    await Torch.disable();
  }
}