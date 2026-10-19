import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, CameraDirection, CameraResultType, CameraSource } from '@capacitor/camera';
import { Capacitor } from '@capacitor/core';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { CameraIcon, Flashlight, RefreshCw, X, Zap } from 'lucide-react';
import { motion } from 'motion/react';
import { AppButton } from './ui/app-ui';
import { useLocale } from '../lib/locale';

type QRScannerProps = {
  onClose: () => void;
  onScan: (result: string) => void | Promise<void>;
};

type ZoomCapability = {
  min: number;
  max: number;
  step: number;
};

type CameraStartCandidate = {
  cameraIdOrConfig: string | MediaTrackConstraints;
  config: {
    fps: number;
    qrbox: { width: number; height: number };
    aspectRatio?: number;
    disableFlip?: boolean;
  };
};

const FRONT_CAMERA_LABEL_PATTERN = /front|user|selfie|face/i;
const BACK_CAMERA_LABEL_PATTERN = /back|rear|environment|rück|trasera/i;

type TorchState = {
  supported: boolean;
  on: boolean;
};

function getTorchState(scanner: Html5Qrcode): TorchState {
  try {
    // Primary: html5-qrcode's wrapped capabilities (works on desktop Chrome).
    try {
      const capabilities = scanner.getRunningTrackCapabilities() as MediaTrackCapabilities & { torch?: boolean };
      if (capabilities.torch) {
        const settings = scanner.getRunningTrackSettings() as MediaTrackSettings & { torch?: boolean };
        return { supported: true, on: Boolean(settings.torch) };
      }
    } catch {
      // Fall through to the raw-track probe below.
    }
    const videoEl = document.querySelector('#scanner-region video');
    const track = videoEl instanceof HTMLVideoElement && videoEl.srcObject
      ? (videoEl.srcObject as MediaStream).getVideoTracks()[0]
      : null;
    if (track) {
      const caps = track.getCapabilities() as MediaTrackCapabilities & { torch?: boolean };
      if (caps.torch) {
        const settings = track.getSettings() as MediaTrackSettings & { torch?: boolean };
        return { supported: true, on: Boolean(settings.torch) };
      }
      // Some HALs (e.g. Exynos) never report `torch` in getCapabilities() but
      // still honour a top-level applyConstraints({ torch }) request. Assume
      // supported for rear-facing tracks and let toggleTorch learn the answer
      // empirically; it reverts the UI state if the constraint is rejected.
      const settings = track.getSettings() as MediaTrackSettings;
      if (settings.facingMode !== 'user') return { supported: true, on: false };
    }
    return { supported: false, on: false };
  } catch {
    return { supported: false, on: false };
  }
}

function getZoomCapability(scanner: Html5Qrcode): ZoomCapability | null {
  try {
    const capabilities = scanner.getRunningTrackCapabilities() as MediaTrackCapabilities & {
      zoom?: { min?: number; max?: number; step?: number } | number[];
    };
    const zoom = capabilities.zoom;
    if (!zoom) return null;
    if (Array.isArray(zoom)) {
      const values = zoom.filter((value) => Number.isFinite(value));
      if (!values.length) return null;
      return { min: Math.min(...values), max: Math.max(...values), step: 0.1 };
    }
    const min = Number(zoom.min ?? 1);
    const max = Number(zoom.max ?? min);
    const step = Number(zoom.step ?? 0.1);
    return max > min ? { min, max, step } : null;
  } catch {
    return null;
  }
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

// Reports whether the live track can do continuous autofocus, and what its
// focus range looks like. Manual-focus-capable-but-single-shot HALs get a
// periodic re-assert instead (see the autofocus effect).
function getFocusCapability(scanner: Html5Qrcode): boolean {
  try {
    const raw = (scanner.getRunningTrackCapabilities() ?? {}) as { focusMode?: string[] };
    if (raw.focusMode?.includes('continuous')) return true;
  } catch {
    // Fall through to the raw-track probe below.
  }
  try {
    const videoEl = document.querySelector('#scanner-region video');
    const track = videoEl instanceof HTMLVideoElement && videoEl.srcObject
      ? (videoEl.srcObject as MediaStream).getVideoTracks()[0]
      : null;
    const modes = (track?.getCapabilities() as { focusMode?: string[] } | undefined)?.focusMode;
    return Boolean(modes?.includes('continuous'));
  } catch {
    return false;
  }
}

// Zoom levels the scanner cycles through while hunting for a code. A monotonic
// ramp only helps far/small codes and overshoots close ones; sweeping the range
// in a loop passes through the correct magnification for any distance.
function buildZoomSweep(capability: ZoomCapability): number[] {
  const start = clamp(2, capability.min, capability.max);
  const span = capability.max - start;
  const points = [start];

  if (span > 0) {
    const steps = Math.max(2, Math.min(5, Math.round(span)));
    for (let index = 1; index <= steps; index += 1) {
      points.push(clamp(start + (span * index) / steps, capability.min, capability.max));
    }
  }

  // Return to the start so the next cycle begins where the last one did.
  if (points.length > 1) points.push(start);
  return points;
}

async function ignoreScannerError(operation: Promise<unknown> | void) {
  try {
    await operation;
  } catch {
    // Scanner cleanup and constraint fallbacks should not block the UI.
  }
}

async function dataUrlToFile(dataUrl: string, fileName: string) {
  const response = await fetch(dataUrl);
  const blob = await response.blob();
  return new File([blob], fileName, { type: blob.type || 'image/jpeg' });
}

async function findBackCameraId(): Promise<string | null> {
  try {
    const cameras = await Html5Qrcode.getCameras();
    if (!cameras.length) return null;

    const backByLabel = cameras.find((camera) => BACK_CAMERA_LABEL_PATTERN.test(camera.label || ''));
    if (backByLabel) return backByLabel.id;

    // Labels can be empty before permission grant; try enumerateDevices metadata.
    if (navigator.mediaDevices?.enumerateDevices) {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const backByFacing = devices.find((device) => {
        if (device.kind !== 'videoinput') return false;
        if (FRONT_CAMERA_LABEL_PATTERN.test(device.label || '')) return false;
        return BACK_CAMERA_LABEL_PATTERN.test(device.label || '');
      });
      if (backByFacing) return backByFacing.deviceId;
    }

    // Last resort: pick first camera that is not clearly a front camera by label.
    const notFront = cameras.find((camera) => !FRONT_CAMERA_LABEL_PATTERN.test(camera.label || ''));
    return notFront ? notFront.id : null;
  } catch {
    return null;
  }
}

function buildStartCandidates(backCameraId: string | null): CameraStartCandidate[] {
  const config = { fps: 8, qrbox: { width: 260, height: 260 }, disableFlip: true };
  const candidates: CameraStartCandidate[] = [];

  // Candidate 1: exact environment facing — rejects front camera explicitly.
  candidates.push({
    cameraIdOrConfig: { facingMode: { exact: 'environment' } },
    config,
  });

  // Candidate 2: explicit back camera deviceId.
  if (backCameraId) {
    candidates.push({ cameraIdOrConfig: backCameraId, config });
    candidates.push({
      cameraIdOrConfig: { deviceId: backCameraId, width: { ideal: 1280 }, height: { ideal: 720 } },
      config: { ...config, fps: 10, qrbox: { width: 280, height: 280 } },
    });
    candidates.push({ cameraIdOrConfig: { deviceId: backCameraId }, config });
  }

  // Candidate 3: last resort ideal environment (may pick front on some devices — validated post-start).
  candidates.push({ cameraIdOrConfig: { facingMode: { ideal: 'environment' } }, config });

  return candidates;
}

export function QRScanner({ onClose, onScan }: QRScannerProps) {
  const { t } = useLocale();
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const regionRef = useRef<HTMLDivElement>(null);
  const onScanRef = useRef(onScan);
  const hasScannedRef = useRef(false);
  const isClosingRef = useRef(false);
  const [scannerStatus, setScannerStatus] = useState(t('qr.startingCamera'));
  const [scannerError, setScannerError] = useState('');
  const [isClosing, setIsClosing] = useState(false);
  const [isPhotoScanning, setIsPhotoScanning] = useState(false);
  const [zoomCapability, setZoomCapability] = useState<ZoomCapability | null>(null);
  const [zoomValue, setZoomValue] = useState(1);
  const [torchOn, setTorchOn] = useState(false);
  const torchRef = useRef({ supported: false, on: false });
  const [autoZoom, setAutoZoom] = useState(false);
  const autoZoomRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [focusCapability, setFocusCapability] = useState(false);

  useEffect(() => {
    onScanRef.current = onScan;
  }, [onScan]);

  // Reads the live MediaStreamTrack out of the rendered <video>. html5-qrcode's
  // capability wrappers silently fail on some Android WebViews, so the raw track
  // is the reliable source for both torch detection and application.
  const getLiveTrack = useCallback((): MediaStreamTrack | null => {
    const videoEl = document.querySelector('#scanner-region video');
    if (!(videoEl instanceof HTMLVideoElement) || !videoEl.srcObject) return null;
    return (videoEl.srcObject as MediaStream).getVideoTracks()[0] ?? null;
  }, []);

  const toggleTorch = useCallback(async () => {
    if (!scannerRef.current || !torchRef.current.supported) return;
    const nextTorch = !torchRef.current.on;

    // Try the raw track first: applyConstraints({torch}) is honoured on more
    // Android WebViews than html5-qrcode's advanced:[{torch}] wrapper.
    const track = getLiveTrack();
    if (track) {
      try {
        await track.applyConstraints({ torch: nextTorch } as MediaTrackConstraints);
        torchRef.current = { ...torchRef.current, on: nextTorch };
        setTorchOn(nextTorch);
        return;
      } catch {
        // Fall through to the html5-qrcode path below.
      }
    }

    try {
      await scannerRef.current.applyVideoConstraints({
        advanced: [{ torch: nextTorch } as MediaTrackConstraintSet],
      } as MediaTrackConstraints);
      torchRef.current = { ...torchRef.current, on: nextTorch };
      setTorchOn(nextTorch);
    } catch (error) {
      console.warn('Torch toggle failed:', error);
      // Some HALs reject torch entirely even when getCapabilities() lies
      // (or the track never exposed it and we assumed). Stop pretending:
      // mark unsupported so the next click is a no-op instead of a silent
      // state revert that looks broken.
      torchRef.current = { supported: false, on: false };
      setTorchOn(false);
    }
  }, [getLiveTrack]);

  const stopScanner = useCallback(async () => {
    // Capture raw tracks from the rendered <video> BEFORE teardown. html5-qrcode
    // exposes none of them directly, and stop()/clear() alone can leave a track
    // alive — a leaked busy rear camera is what makes the next session pick the
    // front camera instead. Grab srcObject first, then force-stop after cleanup.
    const videoEl = document.querySelector('#scanner-region video');
    const leakedTracks = videoEl instanceof HTMLVideoElement && videoEl.srcObject
      ? [...(videoEl.srcObject as MediaStream).getTracks()]
      : [];

    if (scannerRef.current?.isScanning) {
      await ignoreScannerError(scannerRef.current.stop());
    }
    try {
      scannerRef.current?.clear();
    } catch (error) {
      console.error('Clear scanner error:', error);
    }
    // Force-close anything stop()/clear() missed (spec: stop() on an ended track is a no-op).
    for (const track of leakedTracks) {
      try {
        track.stop();
      } catch {
        // Track already detached; nothing to close.
      }
    }
    if (videoEl instanceof HTMLVideoElement) {
      try {
        videoEl.srcObject = null;
      } catch {
        // Element already detached from the document.
      }
    }

    scannerRef.current = null;
    torchRef.current = { supported: false, on: false };
    setTorchOn(false);
    setZoomCapability(null);
  }, []);

  const closeScanner = useCallback(async () => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;
    setIsClosing(true);
    onClose();
    await stopScanner();
  }, [onClose, stopScanner]);

  const requestCameraPermission = useCallback(async () => {
    if (!Capacitor.isNativePlatform()) return true;

    const current = await Camera.checkPermissions();
    if (current.camera === 'granted') return true;

    const requested = await Camera.requestPermissions({ permissions: ['camera'] });
    return requested.camera === 'granted';
  }, []);

  const startScanner = useCallback(async () => {
    if (!regionRef.current) return;

    await stopScanner();
    hasScannedRef.current = false;
    isClosingRef.current = false;
    setIsClosing(false);
    setScannerError('');
    setScannerStatus(t('qr.permissionRequest'));

    try {
      const hasPermission = await requestCameraPermission();
      if (!hasPermission) {
        setScannerStatus(t('qr.cameraPermissionMissing'));
        setScannerError(t('qr.permissionDenied'));
        return;
      }

      setScannerStatus(t('qr.openingCamera'));
      const backCameraId = await findBackCameraId();

      if (!backCameraId) {
        setScannerStatus(t('qr.cameraMissing'));
        setScannerError(t('qr.cameraMissingDescription'));
        return;
      }

      const handleDecoded = (decodedText: string) => {
        if (hasScannedRef.current) return;
        hasScannedRef.current = true;
        isClosingRef.current = true;
        setIsClosing(true);
        setScannerStatus(t('qr.scannedOpening'));
        onClose();
        // Reset auto zoom when we successfully decode
        if (autoZoomRef.current) {
          window.clearTimeout(autoZoomRef.current);
          autoZoomRef.current = null;
        }
        setAutoZoom(false);
        void applyZoom(1);
        void stopScanner().finally(() => {
          requestAnimationFrame(() => {
            void onScanRef.current(decodedText);
          });
        });
      };

      let startError: unknown = null;
      for (const [index, candidate] of buildStartCandidates(backCameraId).entries()) {
        const html5QrCode = new Html5Qrcode('scanner-region', {
          // Only the codecs Syntrix uses — skips every other codec per frame.
          formatsToSupport: [
            Html5QrcodeSupportedFormats.QR_CODE,
            Html5QrcodeSupportedFormats.EAN_13,
            Html5QrcodeSupportedFormats.CODE_128,
          ],
          // Use the browser's native BarcodeDetector when present (much faster).
          useBarCodeDetectorIfSupported: true,
          verbose: false,
        });
        scannerRef.current = html5QrCode;
        try {
          await html5QrCode.start(
            candidate.cameraIdOrConfig,
            candidate.config,
            handleDecoded,
            () => {
              // Ignore scan miss frames.
            }
          );
          startError = null;
          // Post-start facingMode validation
          const track = html5QrCode.getRunningTrackCapabilities() ? html5QrCode.getRunningTrackSettings() : null;
          if (track) {
            const settings = track as MediaTrackSettings;
            if (settings.facingMode === 'user') {
              throw new Error('Front camera detected after start');
            }
          }
          break;
        } catch (error) {
          startError = error;
          console.warn(`QR scanner camera start candidate ${index + 1} failed:`, error);
          if (html5QrCode.isScanning) {
            await ignoreScannerError(html5QrCode.stop());
          }
          try {
            html5QrCode.clear();
          } catch {
            // Ignore cleanup failures between fallback attempts.
          }
          if (scannerRef.current === html5QrCode) {
            scannerRef.current = null;
          }
        }
      }

      const activeScanner = scannerRef.current;
      if (startError || !activeScanner) {
        throw startError;
      }

      const zoom = getZoomCapability(activeScanner);
      setZoomCapability(zoom);
      if (zoom) {
        const initialZoom = clamp(Math.min(2, zoom.max), zoom.min, zoom.max);
        setZoomValue(initialZoom);
        // Raw track path first: Android WebView honours top-level `zoom`/`focusMode`
        // far more reliably than the `advanced` wrapper form used by html5-qrcode.
        const track = getLiveTrack();
        if (track) {
          try {
            await track.applyConstraints({
              advanced: [{
                zoom: initialZoom,
                focusMode: 'continuous',
              } as unknown as MediaTrackConstraintSet] } as MediaTrackConstraints);
          } catch {
            // Fall through to library path below.
          }
        }
        await ignoreScannerError(activeScanner.applyVideoConstraints({ advanced: [{ zoom: initialZoom } as MediaTrackConstraintSet] } as MediaTrackConstraints));
      }
      // Update torch state after successful start
      try {
        torchRef.current = getTorchState(activeScanner);
        setTorchOn(torchRef.current.on);
      } catch {
        torchRef.current = { supported: false, on: false };
        setTorchOn(false);
      }
      setFocusCapability(getFocusCapability(activeScanner));
      setScannerStatus(t('qr.cameraActive'));
    } catch (error) {
      console.error('Scanner error:', error);
      setScannerStatus(t('qr.cameraNotReady'));
      setScannerError((error as Error).message || t('qr.cameraOpenFailed'));
    }
  }, [requestCameraPermission, stopScanner, t]);

  const applyZoom = useCallback(async (nextValue: number) => {
    if (!scannerRef.current || !zoomCapability) return;
    const nextZoom = clamp(nextValue, zoomCapability.min, zoomCapability.max);
    setZoomValue(nextZoom);
    // Raw track path first: Android WebView honours top-level `zoom`/`focusMode`
    // far more reliably than the `advanced` wrapper form used by html5-qrcode.
    const track = getLiveTrack();
    if (track) {
      try {
        await track.applyConstraints({
          advanced: [{
            zoom: nextZoom,
            focusMode: 'continuous',
          } as unknown as MediaTrackConstraintSet] } as MediaTrackConstraints);
        return;
      } catch {
        // Fall through to html5-qrcode path below.
      }
    }
    await ignoreScannerError(scannerRef.current.applyVideoConstraints({
      advanced: [{
        zoom: nextZoom,
        focusMode: 'continuous',
      } as unknown as MediaTrackConstraintSet] } as MediaTrackConstraints));
  }, [zoomCapability, getLiveTrack]);

  // Periodic zoom nudge to keep autofocus hunting. Android's camera HAL
  // reverts to single-shot AF after ~2s of stillness; nudging zoom +0.3/−0.3
  // breaks that lock and triggers a fresh autofocus pass.
  const triggerAutofocus = useCallback(() => {
    if (!focusCapability || !zoomCapability) return;
    const track = getLiveTrack();
    if (!track) return;

    const nudge = 0.3;
    const current = zoomValue;
    const lower = Math.max(zoomCapability.min, current - nudge);

    void track
      .applyConstraints({
        advanced: [
          { focusMode: 'continuous', zoom: lower } as unknown as MediaTrackConstraintSet,
        ],
      } as MediaTrackConstraints)
      .then(() => {
        void track.applyConstraints({
          advanced: [
            { focusMode: 'continuous', zoom: current } as unknown as MediaTrackConstraintSet,
          ],
        } as MediaTrackConstraints);
      })
      .catch(() => {
        void track.applyConstraints({
          advanced: [
            { focusMode: 'continuous' } as unknown as MediaTrackConstraintSet,
          ],
        } as MediaTrackConstraints);
      });
  }, [focusCapability, getLiveTrack, zoomCapability, zoomValue]);

  // Continuous-scan auto zoom + focus: while nothing decodes, periodically
  // step through a zoom sweep and re-trigger autofocus. A monotonic ramp only
  // helps distant/small codes; sweeping min→max→start passes through the
  // correct magnification for ANY distance, and the focus re-trigger keeps
  // single-shot HALs hunting.
  useEffect(() => {
    if (!zoomCapability || scannerStatus !== t('qr.cameraActive')) return;

    // Reset the sweep when zoom is restored (after a successful scan) or the
    // user moves the slider manually.
    const sweep = buildZoomSweep(zoomCapability);
    if (sweep.length < 2) return;
    const sweepIndex = sweep.indexOf(zoomValue);
    const nextValue = sweepIndex === -1 || sweepIndex >= sweep.length - 1 ? sweep[1] : sweep[sweepIndex + 1];

    autoZoomRef.current = window.setTimeout(() => {
      if (hasScannedRef.current || isClosingRef.current) return;
      setAutoZoom(true);
      void applyZoom(nextValue);
      triggerAutofocus();
    }, 1500);

    return () => {
      if (autoZoomRef.current) {
        window.clearTimeout(autoZoomRef.current);
        autoZoomRef.current = null;
      }
    };
  }, [applyZoom, scannerStatus, t, zoomCapability, triggerAutofocus, zoomValue]);

  useEffect(() => {
    return () => {
      if (autoZoomRef.current) window.clearTimeout(autoZoomRef.current);
    };
  }, []);

  // Auto-focus: keep the back camera in continuous autofocus. Android's
  // camera HAL often reverts to single-shot focus when the user stops panning,
  // which makes small QRs unfocusable. Enforce it on every zoom value change
  // and poll periodically to keep the lens re-locking.
  useEffect(() => {
    if (!focusCapability) return;
    const track = getLiveTrack();
    if (!track) return;
    void track.applyConstraints({ advanced: [{ focusMode: 'continuous' } as unknown as MediaTrackConstraintSet] } as MediaTrackConstraints);
  }, [zoomValue, getLiveTrack, focusCapability]);

  // Periodically re-trigger autofocus so the lens keeps re-locking.
  // Android single-shot AF kicks back in after ~2-3s of no scene change.
  useEffect(() => {
    if (!focusCapability) return;
    const interval = window.setInterval(() => {
      const track = getLiveTrack();
      if (!track) return;
      if (hasScannedRef.current || isClosingRef.current) return;
      void track.applyConstraints({ advanced: [{ focusMode: 'continuous' } as unknown as MediaTrackConstraintSet] } as MediaTrackConstraints);
    }, 3000);
    return () => window.clearInterval(interval);
  }, [getLiveTrack, focusCapability]);

  const scanFromPhoto = useCallback(async () => {
    if (isPhotoScanning || isClosingRef.current) return;

    setIsPhotoScanning(true);
    setScannerError('');
    setScannerStatus(t('qr.photoOpening'));

    try {
      const hasPermission = await requestCameraPermission();
      if (!hasPermission) {
        setScannerStatus(t('qr.cameraPermissionMissing'));
        setScannerError(t('qr.permissionDenied'));
        return;
      }

      await stopScanner();

      const photo = await Camera.getPhoto({
        allowEditing: false,
        correctOrientation: true,
        direction: CameraDirection.Rear,
        quality: 100,
        resultType: CameraResultType.DataUrl,
        source: CameraSource.Camera,
      });

      if (!photo.dataUrl) {
        throw new Error(t('qr.photoFailed'));
      }

      setScannerStatus(t('qr.photoScanning'));
      const file = await dataUrlToFile(photo.dataUrl, `syntrix-qr-${Date.now()}.jpg`);
      const photoScanner = new Html5Qrcode('scanner-region', false);
      const decodedText = await photoScanner.scanFile(file, false);
      try {
        photoScanner.clear();
      } catch {
        // Ignore cleanup failures after static image decode.
      }

      if (!decodedText) {
        throw new Error(t('qr.photoFailed'));
      }

      hasScannedRef.current = true;
      isClosingRef.current = true;
      setIsClosing(true);
      setScannerStatus(t('qr.scannedOpening'));
      onClose();
      requestAnimationFrame(() => {
        void onScanRef.current(decodedText);
      });
    } catch (error) {
      console.error('Photo QR scan error:', error);
      setScannerStatus(t('qr.cameraNotReady'));
      setScannerError((error as Error).message || t('qr.photoFailed'));
    } finally {
      setIsPhotoScanning(false);
    }
  }, [isPhotoScanning, onClose, requestCameraPermission, stopScanner, t]);

  useEffect(() => {
    void startScanner();

    return () => {
      void stopScanner();
    };
  }, [startScanner, stopScanner]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] bg-black/90 flex flex-col"
    >
      <div className="p-8 flex items-center justify-between">
        <div className="flex flex-col">
          <h2 className="text-white text-lg font-bold tracking-tight">{t('qr.scannerTitle')}</h2>
          <p className="text-white/60 font-mono text-[9px] font-bold uppercase tracking-wider">{scannerStatus}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void toggleTorch()}
            aria-label="Senter"
            className={`relative z-10 flex h-11 w-11 items-center justify-center rounded-xl border transition-all active:scale-95 ${
              torchOn
                ? 'border-amber-400 bg-amber-500 text-slate-950 shadow-[0_0_15px_rgba(245,158,11,0.6)]'
                : 'border-white/15 bg-white/10 text-white'
            }`}
          >
            <Zap className="w-5 h-5 fill-current" />
          </button>
          <button
            type="button"
            onClick={() => void closeScanner()}
            onPointerUp={() => void closeScanner()}
            aria-label={t('qr.closeScanner')}
            className="relative z-10 flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-white/10 p-0 text-white active:scale-95 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center relative">
        <div id="scanner-region" ref={regionRef} className="w-full max-w-[360px] aspect-square rounded-[3rem] overflow-hidden border-2 border-rose-500 shadow-[0_0_60px_rgba(225,29,72,0.3)]" />
        {scannerError ? (
          <div className="absolute inset-x-8 top-1/2 -translate-y-1/2 rounded-[2rem] border border-white/10 bg-slate-950/90 p-5 text-center text-white shadow-2xl">
            <CameraIcon className="mx-auto mb-3 h-8 w-8 text-rose-300" />
            <p className="text-sm font-black">{t('qr.errorTitle')}</p>
            <p className="mt-2 text-xs font-medium leading-relaxed text-white/60">{scannerError}</p>
            <AppButton
              type="button"
              onClick={() => void startScanner()}
              className="mt-4 rounded-2xl px-4 py-3 text-[10px]"
            >
              <RefreshCw className="h-4 w-4" />
              {t('qr.retry')}
            </AppButton>
          </div>
        ) : null}
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
          <div className="w-[300px] h-[300px] border-2 border-dashed border-white/30 rounded-3xl" />
          <motion.div
            animate={{ y: [-150, 150, -150] }}
            transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
            className="gpu-layer absolute h-[2px] w-[300px] bg-rose-500 shadow-[0_0_20px_rgba(225,29,72,1)]"
          />
        </div>
        {zoomCapability ? (
          <div className="absolute inset-x-8 bottom-2 rounded-[1.5rem] border border-white/10 bg-slate-950/80 p-3 text-white shadow-2xl">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-[10px] font-black uppercase tracking-widest text-white/60">{t('qr.zoom')}</p>
              <p className="text-xs font-black">{zoomValue.toFixed(1)}x</p>
            </div>
            <input
              type="range"
              min={zoomCapability.min}
              max={zoomCapability.max}
              step={zoomCapability.step}
              value={zoomValue}
              onChange={(event) => void applyZoom(Number(event.target.value))}
              className="w-full accent-rose-500"
            />
          </div>
        ) : null}
      </div>

      <div className="p-12 pb-24 text-center">
        <button
          type="button"
          onClick={() => void scanFromPhoto()}
          disabled={isClosing || isPhotoScanning}
          className="mx-auto mb-5 inline-flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-[10px] font-black uppercase tracking-[0.18em] text-white shadow-xl active:scale-95 disabled:opacity-60"
        >
          {isPhotoScanning ? <RefreshCw className="h-4 w-4 animate-spin" /> : <CameraIcon className="h-4 w-4" />}
          {isPhotoScanning ? t('qr.photoScanning') : t('qr.photoScan')}
        </button>
        <p className="text-white/60 text-xs font-medium tracking-tight">
          {t('qr.instruction')}
        </p>
      </div>
    </motion.div>
  );
}
