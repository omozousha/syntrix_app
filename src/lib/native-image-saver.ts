import { Capacitor, registerPlugin } from '@capacitor/core';

type ImageSaverPlugin = {
  saveImage(options: { base64Data: string; fileName: string; mimeType: string }): Promise<{ uri?: string; fileName?: string }>;
};

const ImageSaver = registerPlugin<ImageSaverPlugin>('ImageSaver');

export function canUseNativeImageSaver() {
  return Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('ImageSaver');
}

export async function saveImageToDevice(blob: Blob, fileName: string) {
  if (!canUseNativeImageSaver()) {
    return null;
  }

  const base64Data = await blobToDataUrl(blob);
  return ImageSaver.saveImage({
    base64Data,
    fileName,
    mimeType: blob.type || 'image/jpeg',
  });
}

function blobToDataUrl(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error || new Error('Gagal membaca gambar.'));
    reader.readAsDataURL(blob);
  });
}
