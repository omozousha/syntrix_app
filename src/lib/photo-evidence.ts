import { Camera, CameraDirection, CameraResultType, CameraSource } from '@capacitor/camera';
import { Geolocation } from '@capacitor/geolocation';

export type EvidenceLocation = {
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
};

export type EvidencePhotoResult = {
  file: File;
  capturedAt: string;
  location: EvidenceLocation;
};

export type CaptureEvidencePhotoOptions = {
  label: string;
  deviceName: string;
  popName: string;
};

const MAX_IMAGE_WIDTH = 1600;
const JPEG_QUALITY = 0.85;

export async function captureEvidencePhoto({ label, deviceName, popName }: CaptureEvidencePhotoOptions): Promise<EvidencePhotoResult> {
  const capturedAt = new Date().toISOString();
  const [photo, location] = await Promise.all([
    Camera.getPhoto({
      allowEditing: false,
      correctOrientation: true,
      direction: CameraDirection.Rear,
      quality: 90,
      resultType: CameraResultType.DataUrl,
      saveToGallery: false,
      source: CameraSource.Camera,
    }),
    readCurrentLocation(),
  ]);

  if (!photo.dataUrl) {
    throw new Error('Foto tidak diterima dari kamera.');
  }

  const file = await stampEvidencePhoto(photo.dataUrl, {
    capturedAt,
    label,
    deviceName,
    popName,
    location,
  });

  return { file, capturedAt, location };
}

export async function readCurrentLocation(): Promise<EvidenceLocation> {
  try {
    const permission = await Geolocation.checkPermissions();
    if (permission.location !== 'granted') {
      const requested = await Geolocation.requestPermissions({ permissions: ['location'] });
      if (requested.location !== 'granted') return emptyLocation();
    }

    const position = await Geolocation.getCurrentPosition({
      enableHighAccuracy: true,
      maximumAge: 30_000,
      timeout: 12_000,
    });

    return {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
      accuracy: position.coords.accuracy,
    };
  } catch {
    return emptyLocation();
  }
}

function emptyLocation(): EvidenceLocation {
  return { latitude: null, longitude: null, accuracy: null };
}

export async function createEvidencePhotoFromDataUrl(
  dataUrl: string,
  {
    capturedAt,
    label,
    deviceName,
    popName,
    location,
  }: {
    capturedAt: string;
    label: string;
    deviceName: string;
    popName: string;
    location: EvidenceLocation;
  },
) {
  return stampEvidencePhoto(dataUrl, { capturedAt, label, deviceName, popName, location });
}

async function stampEvidencePhoto(
  dataUrl: string,
  {
    capturedAt,
    label,
    deviceName,
    popName,
    location,
  }: {
    capturedAt: string;
    label: string;
    deviceName: string;
    popName: string;
    location: EvidenceLocation;
  },
) {
  const image = await loadImage(dataUrl);
  const scale = image.width > MAX_IMAGE_WIDTH ? MAX_IMAGE_WIDTH / image.width : 1;
  const width = Math.round(image.width * scale);
  const height = Math.round(image.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas foto tidak tersedia.');

  context.drawImage(image, 0, 0, width, height);
  drawEvidenceStamp(context, {
    width,
    height,
    capturedAt,
    label,
    deviceName,
    popName,
    location,
  });

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY));
  if (!blob) throw new Error('Foto evidence gagal diproses.');

  return new File([blob], buildEvidenceFileName(label, capturedAt), { type: 'image/jpeg', lastModified: Date.now() });
}

function loadImage(dataUrl: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Foto evidence gagal dibaca.'));
    image.src = dataUrl;
  });
}

function drawEvidenceStamp(
  context: CanvasRenderingContext2D,
  {
    width,
    height,
    capturedAt,
    label,
    deviceName,
    popName,
    location,
  }: {
    width: number;
    height: number;
    capturedAt: string;
    label: string;
    deviceName: string;
    popName: string;
    location: EvidenceLocation;
  },
) {
  const padding = Math.max(18, Math.round(width * 0.018));
  const fontSize = Math.max(18, Math.round(width * 0.025));
  const lineHeight = Math.round(fontSize * 1.35);
  const lines = [
    'Syntrix-One Field Evidence',
    formatEvidenceTimestamp(capturedAt),
    formatCoordinateLine(location),
    `PERANGKAT: ${deviceName || '-'}`,
    `POP: ${popName || '-'}`,
    label,
  ];
  const boxHeight = padding * 2 + lines.length * lineHeight;

  context.save();
  context.fillStyle = 'rgba(15, 23, 42, 0.68)';
  context.fillRect(0, height - boxHeight, width, boxHeight);
  context.fillStyle = '#ffffff';
  context.strokeStyle = 'rgba(15, 23, 42, 0.9)';
  context.lineWidth = Math.max(3, Math.round(fontSize * 0.14));
  context.font = `700 ${fontSize}px Arial, sans-serif`;
  context.textBaseline = 'top';

  lines.forEach((line, index) => {
    const text = truncateCanvasText(context, line, width - padding * 2);
    const y = height - boxHeight + padding + index * lineHeight;
    context.strokeText(text, padding, y);
    context.fillText(text, padding, y);
  });

  context.restore();
}

function formatEvidenceTimestamp(value: string) {
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZoneName: 'short',
  }).format(new Date(value));
}

function formatCoordinateLine(location: EvidenceLocation) {
  if (location.latitude === null || location.longitude === null) return 'Lokasi tidak tersedia';
  const accuracy = typeof location.accuracy === 'number' ? ` | Akurasi +/- ${Math.round(location.accuracy)} m` : '';
  return `Lat ${location.latitude.toFixed(6)} | Long ${location.longitude.toFixed(6)}${accuracy}`;
}

function truncateCanvasText(context: CanvasRenderingContext2D, text: string, maxWidth: number) {
  if (context.measureText(text).width <= maxWidth) return text;
  let next = text;
  while (next.length > 12 && context.measureText(`${next}...`).width > maxWidth) {
    next = next.slice(0, -1);
  }
  return `${next}...`;
}

function buildEvidenceFileName(label: string, capturedAt: string) {
  const slug = label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'evidence';
  return `${slug}-${capturedAt.replace(/[:.]/g, '-')}.jpg`;
}
