import { Preferences } from '@capacitor/preferences';
import { Network } from '@capacitor/network';
import { api } from '../services/api';

const OFFLINE_QUEUE_KEY = 'syntrix_offline_validation_queue';

export type OfflinePhotoEntry = {
  key: string;
  label: string;
  base64: string;
  fileName: string;
  capturedAt: string | null;
  location: { latitude: number | null; longitude: number | null } | null;
};

export type OfflineValidationItem = {
  id: string;
  deviceId: string;
  deviceName: string;
  queuedAt: string;
  payload: any;
  photos: OfflinePhotoEntry[];
};

export async function getOfflineValidationItems(): Promise<OfflineValidationItem[]> {
  try {
    const { value } = await Preferences.get({ key: OFFLINE_QUEUE_KEY });
    if (!value) return [];
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveOfflineValidationItem(item: OfflineValidationItem): Promise<void> {
  const existing = await getOfflineValidationItems();
  const filtered = existing.filter((entry) => entry.id !== item.id);
  filtered.push(item);
  await Preferences.set({
    key: OFFLINE_QUEUE_KEY,
    value: JSON.stringify(filtered),
  });
}

export async function removeOfflineValidationItem(id: string): Promise<void> {
  const existing = await getOfflineValidationItems();
  const filtered = existing.filter((entry) => entry.id !== id);
  await Preferences.set({
    key: OFFLINE_QUEUE_KEY,
    value: JSON.stringify(filtered),
  });
}

export async function countOfflineValidationItems(): Promise<number> {
  const items = await getOfflineValidationItems();
  return items.length;
}

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}

function base64ToFile(base64Data: string, fileName: string): File {
  const parts = base64Data.split(',');
  const mimeMatch = parts[0]?.match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/webp';
  const bstr = atob(parts[1] || parts[0]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  return new File([u8arr], fileName, { type: mime });
}

export async function flushOfflineValidationQueue(
  accessToken: string,
  onProgress?: (message: string) => void
): Promise<{ success: number; failed: number }> {
  const items = await getOfflineValidationItems();
  if (!items.length) return { success: 0, failed: 0 };

  let successCount = 0;
  let failedCount = 0;

  for (const item of items) {
    try {
      onProgress?.(`Mengirim validasi offline untuk ${item.deviceName}...`);
      const uploadedAttachments: Array<{ id: string; attachment_id: string; name: string }> = [];

      for (const photo of item.photos) {
        if (!photo.base64) continue;
        const file = base64ToFile(photo.base64, photo.fileName);
        const upload = await api.uploadAttachment(accessToken, file, { entity_id: item.deviceId });
        uploadedAttachments.push({
          id: upload.data.id,
          attachment_id: upload.data.attachment_id,
          name: upload.data.original_name,
        });
      }

      const payload = { ...item.payload };
      if (uploadedAttachments.length) {
        payload.evidence_attachments = [
          ...(payload.evidence_attachments || []),
          ...uploadedAttachments,
        ];
      }

      await api.submitValidation(accessToken, payload);
      await removeOfflineValidationItem(item.id);
      successCount++;
    } catch (error) {
      console.warn(`Gagal flush offline item ${item.id}:`, error);
      failedCount++;
    }
  }

  return { success: successCount, failed: failedCount };
}

export async function isNetworkConnected(): Promise<boolean> {
  try {
    const status = await Network.getStatus();
    return status.connected;
  } catch {
    return true;
  }
}
