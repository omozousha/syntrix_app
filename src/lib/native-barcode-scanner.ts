import { Capacitor, registerPlugin } from '@capacitor/core';

/**
 * Native barcode scanner wrapper.
 *
 * Mirrors the in-house Torch plugin pattern (native-torch.ts). The plugin
 * itself lives in android/app/src/main/java/io/syntrixone/app/BarcodeScannerPlugin.java
 * and is registered in MainActivity.onCreate() — no new npm dependency.
 *
 * Android: CameraX + ML Kit Barcode Scanning (NN on-device, motion-tolerant).
 * iOS: AVFoundation + Vision (VNDetectBarcodesRequest), implemented in
 * ios/App/App/NativePlugins.swift and registered manually in SceneDelegate
 * (cap sync does not discover App-target plugins into packageClassList).
 *
 * Web (no native plugin): returns canUseNativeBarcodeScanner() === false,
 * so the React caller falls back to the html5-qrcode web scanner.
 */
type BarcodeScannerPlugin = {
  startScan(): Promise<{ active?: boolean; alreadyActive?: boolean }>;
  stopScan(): Promise<void>;
  setZoom(options: { ratio: number }): Promise<{ zoom: number }>;
  focusPoint(options: { x: number; y: number }): Promise<void>;
  isAvailable(): Promise<{ available: boolean }>;
};

type BarcodeScannedResult = {
  value: string;
  format?: number;
};

const BarcodeScanner = registerPlugin<BarcodeScannerPlugin>('BarcodeScanner');

export function canUseNativeBarcodeScanner() {
  return Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('BarcodeScanner');
}

export async function isNativeBarcodeScannerAvailable() {
  if (!canUseNativeBarcodeScanner()) return false;
  try {
    const result = await BarcodeScanner.isAvailable();
    return result.available;
  } catch {
    return false;
  }
}

/**
 * Start the native scanner. Requests the OS camera permission dialog on
 * first launch (Android); resolves once the camera is open and decoding.
 * Rejects with a readable message if the user denies the dialog.
 */
export async function startNativeBarcodeScan() {
  if (!canUseNativeBarcodeScanner()) return;
  await BarcodeScanner.startScan();
}

let stopScanInFlight: Promise<void> | null = null;

/** Stop the native scanner and release the camera. Idempotent. */
export async function stopNativeBarcodeScan() {
  if (!canUseNativeBarcodeScanner()) return;
  // Close paths race (explicit close + unmount cleanup) and concurrent
  // iOS stopRunning calls abort the capture session, so share one call.
  if (stopScanInFlight) return stopScanInFlight;
  stopScanInFlight = (async () => {
    try {
      await BarcodeScanner.stopScan();
    } catch {
      // Scanner may already be released; ignore.
    }
  })();
  try {
    await stopScanInFlight;
  } finally {
    stopScanInFlight = null;
  }
}

/**
 * Set the camera zoom ratio (manual override of the auto-zoom suggestion).
 * The auto-zoom suggestion (ZoomSuggestionOptions) handles the common
 * "QR is too small" case; this is for the UI slider.
 */
export async function setNativeBarcodeZoom(ratio: number) {
  if (!canUseNativeBarcodeScanner()) return;
  try {
    await BarcodeScanner.setZoom({ ratio });
  } catch {
    // Not fatal — the auto-zoom path is still active.
  }
}

/**
 * Subscribe to scanned barcodes. Returns a Promise that resolves when the
 * first barcode is decoded. Callers that want to keep listening after the
 * first hit should use a flag + manual stop.
 */
export function waitForNativeBarcodeScanned(): Promise<BarcodeScannedResult> {
  return new Promise<BarcodeScannedResult>((resolve, reject) => {
    if (!canUseNativeBarcodeScanner()) {
      reject(new Error('Native barcode scanner unavailable on this platform'));
      return;
    }
    const listener = (BarcodeScanner as unknown as {
      addListener: (event: string, handler: (data: BarcodeScannedResult) => void) => { remove: () => void };
    }).addListener('barcodeScanned', (result: BarcodeScannedResult) => {
      void listener.remove();
      resolve(result);
    });
  });
}
