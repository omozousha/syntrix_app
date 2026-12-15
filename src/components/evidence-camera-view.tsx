import { useEffect, useRef, useState } from 'react';
import { Camera, Loader2, MapPin, RefreshCw, X, Zap } from 'lucide-react';
import {
  captureEvidencePhoto,
  createEvidencePhotoFromDataUrl,
  readCurrentLocation,
  type CaptureEvidencePhotoOptions,
  type EvidenceLocation,
  type EvidencePhotoResult,
} from '../lib/photo-evidence';
import { useLocale } from '../lib/locale';
import { canUseNativeTorch, setNativeTorch } from '../lib/native-torch';

type EvidenceCameraViewProps = CaptureEvidencePhotoOptions & {
  onCancel: () => void;
  onCapture: (result: EvidencePhotoResult) => void;
  onError: (message: string) => void;
};

export function EvidenceCameraView({ label, deviceName, popName, onCancel, onCapture, onError }: EvidenceCameraViewProps) {
  const { t } = useLocale();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [isStarting, setIsStarting] = useState(true);
  const [isCapturing, setIsCapturing] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [clock, setClock] = useState(new Date());
  const [location, setLocation] = useState<EvidenceLocation>({ latitude: null, longitude: null, accuracy: null });
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let activeStream: MediaStream | null = null;

    async function openRearCamera(): Promise<MediaStream | null> {
      const constraints: Array<MediaTrackConstraints> = [
        { facingMode: { exact: 'environment' }, width: { ideal: 1080 }, height: { ideal: 1920 } },
        { facingMode: { ideal: 'environment' }, width: { ideal: 1080 }, height: { ideal: 1920 } },
      ];
      // DeviceId selection mirrors the QR scanner's findBackCameraId strategy.
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const backDevice = devices.find((device) => {
          if (device.kind !== 'videoinput') return false;
          const label = device.label || '';
          if (/front|user|selfie|face/i.test(label)) return false;
          return /back|rear|environment|rück|trasera/i.test(label) || label.length === 0;
        });
        if (backDevice?.deviceId) {
          constraints.splice(1, 0, { deviceId: backDevice.deviceId, width: { ideal: 1080 }, height: { ideal: 1920 } });
        }
      } catch {
        // Enumerate unavailable; fall back to facingMode candidates only.
      }

      for (const video of constraints) {
        if (cancelled) return null;
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: false, video });
          const track = stream.getVideoTracks()[0];
          // Post-start validation: reject front camera tracks.
          const settings = track ? await track.getSettings() : null;
          if (settings && settings.facingMode === 'user') {
            stream.getTracks().forEach((track) => track.stop());
            continue;
          }
          return stream;
        } catch (error) {
          const code = (error as { name?: string }).name;
          if (code === 'OverconstrainedError' || code === 'NotFoundError' || code === 'NotReadableError') {
            continue;
          }
          throw error;
        }
      }
      throw new Error(t('camera.directUnavailable'));
    }

    async function startCamera() {
      setIsStarting(true);
      setCameraError('');
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error(t('camera.directUnavailable'));
        }

        activeStream = await openRearCamera();
        if (cancelled || !activeStream) return;

        streamRef.current = activeStream;
        const videoTrack = activeStream.getVideoTracks()[0];
        // Keep the lens in continuous autofocus + pre-zoom to 2x so small
        // asset labels / QRs are legible without user action.
        if (videoTrack) {
          try {
            await videoTrack.applyConstraints({
              focusMode: 'continuous',
              zoom: 2,
            } as MediaTrackConstraints);
          } catch {
            // HAL may not expose continuous focus or zoom; degrade gracefully.
          }
        }
        // Exynos-class HALs frequently don't list `torch` in capabilities even
        // though they honour it; assume the rear track can drive the LED and
        // let toggleTorch learn the answer (reverts on rejection). The native
        // Torch plugin (CameraManager.setTorchMode) is preferred on Android
        // where the WebView constraint API is silently ignored.
        setTorchSupported(Boolean(videoTrack) || canUseNativeTorch());
        if (videoRef.current) {
          videoRef.current.srcObject = activeStream;
          await videoRef.current.play().catch(() => null);
        }
      } catch (error) {
        if (!cancelled) {
          setCameraError(
            (error as Error).message
              || t('camera.directUnavailable'),
          );
        }
      } finally {
        if (!cancelled) setIsStarting(false);
      }
    }

    void startCamera();

    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [t]);

  useEffect(() => {
    const clockTimer = window.setInterval(() => setClock(new Date()), 1000);
    return () => window.clearInterval(clockTimer);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function refreshLocation() {
      const nextLocation = await readCurrentLocation();
      if (!cancelled) setLocation(nextLocation);
    }

    void refreshLocation();
    const locationTimer = window.setInterval(() => {
      void refreshLocation();
    }, 5000);

    return () => {
      cancelled = true;
      window.clearInterval(locationTimer);
    };
  }, []);

  function stopCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }

  async function captureFrame() {
    if (!videoRef.current) return;
    setIsCapturing(true);
    try {
      const video = videoRef.current;
      const width = video.videoWidth || 1080;
      const height = video.videoHeight || 1920;
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Canvas camera is not available.');
      // Re-assert torch just before capture. The Android camera HAL can drop
      // a previously-set torch when the page grabs a video frame into a canvas;
      // re-applying keeps the LED on for the actual photo.
      const activeTrack = streamRef.current?.getVideoTracks()[0];
      if (torchOn && activeTrack) {
        try {
          await activeTrack.applyConstraints({ torch: true } as MediaTrackConstraints);
        } catch {
          // Best-effort; capture continues regardless.
        }
      }
      context.drawImage(video, 0, 0, width, height);

      const capturedAt = new Date().toISOString();
      // Torch may have been dropped by the HAL during the canvas draw; re-assert
      // now so the user knows the LED is back on while the JPEG encodes.
      if (torchOn && activeTrack) {
        try {
          await activeTrack.applyConstraints({ torch: true } as MediaTrackConstraints);
        } catch {
          // Non-fatal.
        }
      }
      const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
      const file = await createEvidencePhotoFromDataUrl(dataUrl, {
        capturedAt,
        label,
        deviceName,
        popName,
        location,
      });
      stopCamera();
      onCapture({ file, capturedAt, location });
      onCancel();
    } catch (error) {
      onError((error as Error).message || t('camera.processFailed'));
    } finally {
      setIsCapturing(false);
    }
  }

  async function useNativeCameraFallback() {
    setIsCapturing(true);
    try {
      const result = await captureEvidencePhoto({ label, deviceName, popName });
      stopCamera();
      onCapture(result);
      onCancel();
    } catch (error) {
      onError((error as Error).message || t('camera.fallbackError'));
    } finally {
      setIsCapturing(false);
    }
  }

  async function toggleTorch() {
    // Prefer the native Torch plugin: Android WebViews (Exynos HAL) silently
    // ignore applyConstraints({torch}) so the LED would never respond.
    if (canUseNativeTorch()) {
      const nextTorch = !torchOn;
      try {
        await setNativeTorch(nextTorch);
        setTorchOn(nextTorch);
        return;
      } catch {
        // Fall back to the WebView constraint path below.
      }
    }
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track || !torchSupported) return;
    const nextTorch = !torchOn;
    // Try the top-level constraint first: Android WebView honours `torch` directly,
    // while the `advanced` form is silently dropped on several devices.
    try {
      await track.applyConstraints({ torch: nextTorch } as MediaTrackConstraints);
      setTorchOn(nextTorch);
      return;
    } catch {
      // Fall through to the advanced form below.
    }
    try {
      await track.applyConstraints({
        advanced: [{ torch: nextTorch } as MediaTrackConstraintSet],
      } as MediaTrackConstraints);
      setTorchOn(nextTorch);
    } catch (error) {
      console.warn('Torch toggle failed:', error);
      setTorchOn(torchOn);
    }
  }

  function handleClose() {
    stopCamera();
    onCancel();
  }

  return (
    <div className="fixed inset-0 z-[190] bg-slate-950 text-white">
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950/70 via-transparent to-slate-950/80" />

      <div className="absolute inset-x-0 top-0 p-5 pt-[max(1.25rem,env(safe-area-inset-top))]">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-rose-200">{t('camera.evidence')}</p>
            <h3 className="mt-0.5 truncate text-lg font-bold">{label}</h3>
            <p className="mt-0.5 truncate font-mono text-[10px] text-white/70">{deviceName || '-'} • {popName || '-'}</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {torchSupported ? (
              <button
                type="button"
                onClick={() => void toggleTorch()}
                aria-label={t('camera.torch')}
                className={`flex h-11 w-11 items-center justify-center rounded-[var(--app-radius-control)] border backdrop-blur-md active:scale-[0.96] transition-[color,background-color,border-color,transform] ${
                  torchOn
                    ? 'border-amber-400 bg-amber-500 text-slate-950 shadow-[0_0_15px_rgba(245,158,11,0.6)]'
                    : 'border-white/15 bg-white/15 text-white'
                }`}
              >
                <Zap className="h-5 w-5" fill="currentColor" />
              </button>
            ) : null}
            <button
              type="button"
              onClick={handleClose}
              className="flex h-11 w-11 items-center justify-center rounded-[var(--app-radius-control)] border border-white/15 bg-white/15 backdrop-blur-md active:scale-[0.96] transition-[color,background-color,border-color,transform]"
              aria-label={t('about.close')}
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>

      <div className="absolute bottom-0 inset-x-0 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <div className="mb-4 rounded-[var(--app-radius-sheet)] border border-white/15 bg-slate-950/60 p-3.5 shadow-2xl backdrop-blur-md glass-inset">
          <p className="font-mono tabular-nums text-xs font-bold text-white">{formatClock(clock)}</p>
          <div className="mt-1.5 flex items-start gap-2">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
            <div className="min-w-0">
              <p className="font-mono tabular-nums text-[11px] font-semibold leading-relaxed text-white/90">{formatLocation(location, t('camera.locationUnavailable'))}</p>
              <p className="mt-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-white/40">{t('camera.watermark')}</p>
            </div>
          </div>
        </div>

        {cameraError ? (
          <div className="mb-4 rounded-[var(--app-radius-control)] border border-amber-300/30 bg-amber-500/15 p-3 font-mono text-xs font-semibold text-amber-50">
            {cameraError}
          </div>
        ) : null}

        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-4">
          <button
            type="button"
            onClick={() => void useNativeCameraFallback()}
            disabled={isCapturing}
            className="rounded-[var(--app-radius-control)] border border-white/15 bg-white/15 px-3 py-3 font-mono text-[10px] font-bold uppercase tracking-wider backdrop-blur-md enabled:active:scale-[0.96] disabled:opacity-60 transition-[color,background-color,border-color,transform]"
          >
            {t('camera.fallback')}
          </button>
          <button
            type="button"
            onClick={() => void captureFrame()}
            disabled={isStarting || isCapturing || Boolean(cameraError)}
            className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-white/40 bg-white text-primary shadow-2xl enabled:active:scale-[0.96] disabled:opacity-60 transition-[color,background-color,border-color,transform]"
            aria-label={t('camera.capture')}
          >
            {isStarting || isCapturing ? <Loader2 className="h-7 w-7 animate-spin" /> : <Camera className="h-7 w-7" />}
          </button>
          <button
            type="button"
            onClick={() => void readCurrentLocation().then(setLocation)}
            className="rounded-[var(--app-radius-control)] border border-white/15 bg-white/15 px-3 py-3 font-mono text-[10px] font-bold uppercase tracking-wider backdrop-blur-md active:scale-[0.96] transition-[color,background-color,border-color,transform]"
          >
            <RefreshCw className="mx-auto mb-1 h-3.5 w-3.5" />
            {t('camera.gps')}
          </button>
        </div>
      </div>
    </div>
  );
}

function formatClock(value: Date) {
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZoneName: 'short',
  }).format(value);
}

function formatLocation(location: EvidenceLocation, unavailableText: string) {
  if (location.latitude === null || location.longitude === null) return unavailableText;
  const accuracy = typeof location.accuracy === 'number' ? ` | Akurasi +/- ${Math.round(location.accuracy)} m` : '';
  return `Lat ${location.latitude.toFixed(6)} | Long ${location.longitude.toFixed(6)}${accuracy}`;
}
