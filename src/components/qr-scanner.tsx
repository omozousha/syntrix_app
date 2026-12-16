import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, CameraDirection, CameraResultType, CameraSource } from '@capacitor/camera';
import { CameraIcon, Loader2, RefreshCw, X, Zap } from 'lucide-react';
import { motion } from 'motion/react';
import { AppButton } from './ui/app-ui';
import { useLocale } from '../lib/locale';
import type { Html5Qrcode } from 'html5-qrcode';
import { canUseNativeTorch, setNativeTorch } from '../lib/native-torch';
import {
  canUseNativeBarcodeScanner,
  setNativeBarcodeZoom,
  startNativeBarcodeScan,
  stopNativeBarcodeScan,
  waitForNativeBarcodeScanned,
} from '../lib/native-barcode-scanner';

type QRScannerProps = {
  onClose: () => void;
  onScan: (result: string) => void | Promise<void>;
};

export function QRScanner({ onClose, onScan }: QRScannerProps) {
  const { t } = useLocale();
  const onScanRef = useRef(onScan);
  const hasScannedRef = useRef(false);
  const isClosingRef = useRef(false);
  const webScannerRef = useRef<Html5Qrcode | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const webTrackRef = useRef<MediaStreamTrack | null>(null);
  const webZoomMaxRef = useRef(1);
  const [webTorchSupported, setWebTorchSupported] = useState(false);
  const [webZoomSupported, setWebZoomSupported] = useState(false);

  const [scannerStatus, setScannerStatus] = useState(t('qr.startingCamera'));
  const [scannerError, setScannerError] = useState('');
  const [isClosing, setIsClosing] = useState(false);
  const [scanSucceeded, setScanSucceeded] = useState(false);
  const [isPhotoScanning, setIsPhotoScanning] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [zoomValue, setZoomValue] = useState(1);

  useEffect(() => {
    onScanRef.current = onScan;
  }, [onScan]);

  // Make the WebView transparent so the native CameraX preview view
  // (drawn directly on the Android DecorView at index 0) shines through.
  useEffect(() => {
    document.body.classList.add('barcode-scanner-active');
    document.documentElement.classList.add('barcode-scanner-active');
    return () => {
      document.body.classList.remove('barcode-scanner-active');
      document.documentElement.classList.remove('barcode-scanner-active');
    };
  }, []);

  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const handleClose = useCallback(async () => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;
    setIsClosing(true);
    // Turn off torch on close so the LED doesn't stay on in background.
    if (torchOnRef.current) {
      void setNativeTorch(false);
      setTorchOn(false);
    }
    await Promise.allSettled([stopNativeBarcodeScan(), stopWebScanner()]);
    onCloseRef.current();
  }, []);

  // Accessibility: move focus into the dialog on open, restore it to the
  // trigger on close, and let Escape dismiss (WCAG 2.4.3, 2.1.2).
  useEffect(() => {
    const trigger = document.activeElement as HTMLElement | null;
    closeButtonRef.current?.focus({ preventScroll: true });
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') void handleClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      trigger?.focus({ preventScroll: true });
    };
  }, [handleClose]);

  const toggleTorch = useCallback(async () => {
    const nextTorch = !torchOn;
    try {
      if (canUseNativeTorch()) {
        await setNativeTorch(nextTorch);
      } else {
        const track = webTrackRef.current;
        if (!track) return;
        await track.applyConstraints({
          advanced: [{ torch: nextTorch } as unknown as MediaTrackConstraintSet],
        });
      }
      setTorchOn(nextTorch);
    } catch {
      // Non-fatal — torch constraint unsupported on this device/browser.
    }
  }, [torchOn]);

  const handleZoomChange = useCallback(async (value: number) => {
    setZoomValue(value);
    if (canUseNativeBarcodeScanner()) {
      await setNativeBarcodeZoom(value);
      return;
    }
    const track = webTrackRef.current;
    if (!track) return;
    try {
      await track.applyConstraints({
        advanced: [{ zoom: Math.min(value, webZoomMaxRef.current) } as unknown as MediaTrackConstraintSet],
      });
    } catch {
      // Zoom constraint unsupported — slider becomes a no-op.
    }
  }, []);

  // Ref mirrors: `onScan` (parent handler), `torchOn` (native torch state).
  // Keeps the mount effect stable at [startScanner] so React does not
  // re-run the cleanup + start chain on every `torchOn` change.
  const torchOnRef = useRef(false);
  useEffect(() => {
    torchOnRef.current = torchOn;
  }, [torchOn]);

  const stopWebScanner = useCallback(async () => {
    const scanner = webScannerRef.current;
    if (!scanner) return;
    webScannerRef.current = null;
    webTrackRef.current = null;
    webZoomMaxRef.current = 1;
    setWebTorchSupported(false);
    setWebZoomSupported(false);
    try {
      await scanner.stop();
    } catch {
      // Scanner may already be stopped.
    }
    try {
      scanner.clear();
    } catch {
      // Container may already be cleared.
    }
  }, []);

  const handleScanned = useCallback((value: string) => {
    if (hasScannedRef.current || isClosingRef.current) return;
    hasScannedRef.current = true;
    isClosingRef.current = true;
    setIsClosing(true);
    setScannerStatus(t('qr.scannedOpening'));
    setScanSucceeded(true);

    if (torchOnRef.current) {
      void setNativeTorch(false);
      setTorchOn(false);
    }

    // Notify the parent immediately so its loading dialog starts at
    // decode time instead of after the native stop completes; the
    // parent closes this scanner as part of handling the result.
    void onScanRef.current(value);

    void Promise.allSettled([stopNativeBarcodeScan(), stopWebScanner()]).finally(() => {
      onCloseRef.current();
    });
  }, [stopWebScanner, t]);

  // Web fallback (iOS/browser): html5-qrcode drives the rear camera
  // through getUserMedia inside the WebView.
  const startWebScanner = useCallback(async () => {
    try {
      const { Html5Qrcode } = await import('html5-qrcode');
      await stopWebScanner();
      const scanner = new Html5Qrcode('qr-web-scanner');
      webScannerRef.current = scanner;
      // No qrbox: decode the full frame. A fixed qrbox misaligns with
      // the CSS-cropped preview and shrinks the effective decode area.
      await scanner.start(
        { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } },
        { fps: 15 },
        (decodedText) => handleScanned(decodedText),
        () => {
          // Per-frame decode misses are expected; ignore.
        },
      );
      const video = document.querySelector<HTMLVideoElement>('#qr-web-scanner video');
      const stream = video?.srcObject as MediaStream | null;
      const track = stream?.getVideoTracks?.()[0] ?? null;
      webTrackRef.current = track;
      try {
        const caps = (track?.getCapabilities?.() ?? scanner.getRunningTrackCapabilities()) as MediaTrackCapabilities & {
          torch?: boolean;
          zoom?: number;
        };
        setWebTorchSupported(caps.torch === true);
        if (typeof caps.zoom === 'number' && caps.zoom > 1) {
          webZoomMaxRef.current = caps.zoom;
          setWebZoomSupported(true);
        } else {
          setWebZoomSupported(false);
        }
      } catch {
        setWebTorchSupported(false);
        setWebZoomSupported(false);
      }
      setScannerStatus(t('qr.cameraActive'));
    } catch (error) {
      console.error('Failed to start web barcode scanner:', error);
      setScannerStatus(t('qr.cameraNotReady'));
      setScannerError((error as Error).message || t('qr.cameraOpenFailed'));
    }
  }, [handleScanned, stopWebScanner, t]);

  const startScanner = useCallback(async () => {
    hasScannedRef.current = false;
    isClosingRef.current = false;
    setIsClosing(false);
    setScanSucceeded(false);
    setScannerError('');
    setScannerStatus(t('qr.openingCamera'));

    if (!canUseNativeBarcodeScanner()) {
      await startWebScanner();
      return;
    }

    try {
      await startNativeBarcodeScan();
      setScannerStatus(t('qr.cameraActive'));

      // Continuous native scan: ML Kit runs on every frame at ~30-60fps
      // with auto-zoom and continuous autofocus handled at the OS layer.
      void waitForNativeBarcodeScanned()
        .then((result) => {
          handleScanned(result.value);
        })
        .catch((error: unknown) => {
          if (isClosingRef.current) return;
          console.warn('Native barcode scan ended:', error);
        });
    } catch (error) {
      console.error('Failed to start native barcode scanner:', error);
      setScannerStatus(t('qr.cameraNotReady'));
      setScannerError((error as Error).message || t('qr.cameraOpenFailed'));
    }
  }, [handleScanned, startWebScanner, t]);

  // Static photo scan fallback: capture a photo, then decode the QR
  // from the image with html5-qrcode (works on iOS where the native
  // live scanner is Android-only).
  const scanFromPhoto = useCallback(async () => {
    if (isPhotoScanning || isClosingRef.current) return;

    setIsPhotoScanning(true);
    setScannerError('');
    setScannerStatus(t('qr.photoOpening'));

    try {
      await Promise.allSettled([stopNativeBarcodeScan(), stopWebScanner()]);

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

      const { Html5Qrcode } = await import('html5-qrcode');
      const blob = await (await fetch(photo.dataUrl)).blob();
      const file = new File([blob], 'qr-photo.jpg', { type: blob.type || 'image/jpeg' });
      const decoder = new Html5Qrcode('qr-web-scanner');
      try {
        const decodedText = await decoder.scanFile(file, false);
        handleScanned(decodedText);
        return;
      } finally {
        try {
          decoder.clear();
        } catch {
          // Container may already be cleared.
        }
      }
    } catch (error) {
      console.error('Photo QR scan error:', error);
      const message = (error as Error).message || '';
      if (!/cancel/i.test(message)) {
        setScannerStatus(t('qr.cameraNotReady'));
        setScannerError(message || t('qr.photoFailed'));
      }
      await startScanner();
    } finally {
      setIsPhotoScanning(false);
    }
  }, [handleScanned, isPhotoScanning, startScanner, stopWebScanner, t]);

  useEffect(() => {
    void startScanner();
    return () => {
      void stopNativeBarcodeScan();
      void stopWebScanner();
      void setNativeTorch(false);
    };
  }, [startScanner, stopWebScanner]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      role="dialog"
      aria-modal="true"
      aria-label={t('qr.scannerTitle')}
      className="fixed inset-0 z-[100] flex flex-col bg-transparent"
    >
      {/* Web-scanner host (iOS/browser fallback): full-screen video behind
          the overlay, mirroring the Android native preview. Empty on Android. */}
      <div
        id="qr-web-scanner"
        className="absolute inset-0 z-0 [&_video]:absolute [&_video]:inset-0 [&_video]:h-full [&_video]:w-full [&_video]:object-cover"
      />

      {/* Top Header bar with status, torch toggle, and close */}
      <div
        className="relative z-10 flex items-center justify-between px-5 py-6 bg-gradient-to-b from-slate-950/80 via-slate-950/40 to-transparent"
        style={{ paddingTop: 'max(1.5rem, env(safe-area-inset-top))' }}
      >
        <div className="flex flex-col">
          <h2 className="text-lg font-bold tracking-tight text-white">{t('qr.scannerTitle')}</h2>
          <p role="status" className="font-mono text-[10px] font-bold uppercase tracking-wider text-white/70">{scannerStatus}</p>
        </div>
        <div className="flex items-center gap-2">
          {canUseNativeTorch() || webTorchSupported ? (
            <button
              type="button"
              onClick={() => void toggleTorch()}
              aria-label={t('camera.torch')}
              aria-pressed={torchOn}
              className={`relative z-10 flex h-11 w-11 items-center justify-center rounded-[var(--app-radius-control)] border backdrop-blur-md transition-[color,background-color,border-color,transform] active:scale-[0.96] ${
                torchOn
                  ? 'border-amber-400 bg-amber-500 text-slate-950 shadow-[0_0_15px_rgba(245,158,11,0.6)]'
                  : 'border-white/15 bg-white/10 text-white'
              }`}
            >
              <Zap className="h-5 w-5 fill-current" />
            </button>
          ) : null}
          <button
            ref={closeButtonRef}
            type="button"
            onClick={() => void handleClose()}
            aria-label={t('qr.closeScanner')}
            className="relative z-10 flex h-11 w-11 items-center justify-center rounded-[var(--app-radius-control)] border border-white/15 bg-white/10 p-0 text-white backdrop-blur-md active:scale-[0.96] transition-[color,background-color,border-color,transform]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Main Reticle area — camera view is visible behind the transparent container.
          Landscape reserves the zoom panel's height so the decode window cannot
          grow underneath it; max-h-full then clamps the square to what is left. */}
      <div className="relative z-10 flex flex-1 items-center justify-center landscape:pb-24">
        {/* Transparent decode window */}
        <div
          id="scanner-region"
          className="relative aspect-square h-full max-h-[320px] w-auto max-w-full overflow-hidden rounded-[2.5rem] border-2 border-primary shadow-[0_0_60px_rgba(106,92,210,0.35)]"
        >
          {/* Framing marker tracks the decode window at every size (24px inset). */}
          <div className="pointer-events-none absolute inset-3 rounded-[2rem] border-2 border-dashed border-white/40" aria-hidden="true" />
          {/* Animated red laser scan line */}
          <motion.div
            animate={{ y: [-140, 140, -140] }}
            transition={{ duration: 2.5, repeat: Infinity, ease: 'linear' }}
            className="gpu-layer absolute inset-x-0 h-[2px] bg-primary shadow-[0_0_20px_rgba(106,92,210,0.9)]"
          />
        </div>

        {/* Error overlay (e.g. permission denied) */}
        {scannerError ? (
          <div role="alert" className="absolute inset-x-8 top-1/2 -translate-y-1/2 rounded-[2rem] border border-white/15 bg-slate-950/95 p-6 text-center text-white shadow-2xl backdrop-blur-md">
            <CameraIcon className="mx-auto mb-3 h-8 w-8 text-primary" />
            <p className="text-sm font-semibold">{t('qr.errorTitle')}</p>
            <p className="mt-2 text-xs font-medium leading-relaxed text-white/70">{scannerError}</p>
            <AppButton
              type="button"
              onClick={() => void startScanner()}
              className="mt-4 rounded-[var(--app-radius-control)] px-5 py-3 text-[10px]"
            >
              <RefreshCw className="h-4 w-4" />
              {t('qr.retry')}
            </AppButton>
          </div>
        ) : null}

        {/* Manual Zoom slider (ML Kit auto-zoom handles distant codes automatically;
            this slider provides fine-tuning if needed in the field). */}
        <div className="absolute inset-x-8 bottom-3 rounded-[1.5rem] border border-white/15 bg-slate-950/80 p-3.5 text-white shadow-2xl backdrop-blur-md">
          <div className="mb-2 flex items-center justify-between">
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-white/60">{t('qr.zoom')}</p>
            <p className="font-mono text-xs font-semibold tabular-nums">{zoomValue.toFixed(1)}x</p>
          </div>
          <input
            type="range"
            min={1}
            max={5}
            step={0.1}
            value={zoomValue}
            disabled={!canUseNativeBarcodeScanner() && !webZoomSupported}
            onChange={(event) => void handleZoomChange(Number(event.target.value))}
            aria-label={t('qr.zoom')}
            className="w-full accent-primary disabled:opacity-40"
          />
        </div>
      </div>

      {/* Bottom Footer bar */}
      <div
        className="relative z-10 bg-gradient-to-t from-slate-950/90 via-slate-950/50 to-transparent px-5 pt-6 pb-16 text-center"
        style={{ paddingBottom: 'max(4rem, calc(env(safe-area-inset-bottom) + 2.5rem))' }}
      >
        <button
          type="button"
          onClick={() => void scanFromPhoto()}
          disabled={isClosing || isPhotoScanning}
          className="mx-auto mb-4 inline-flex items-center justify-center gap-2 rounded-[var(--app-radius-control)] border border-white/15 bg-white/10 px-4 py-3 text-[10px] font-bold uppercase tracking-[0.18em] text-white backdrop-blur-md shadow-xl enabled:active:scale-[0.96] disabled:opacity-60 transition-[color,background-color,border-color,transform]"
        >
          {isPhotoScanning ? <RefreshCw className="h-4 w-4 animate-spin" /> : <CameraIcon className="h-4 w-4" />}
          {isPhotoScanning ? t('qr.photoScanning') : t('qr.photoScan')}
        </button>
        <p className="font-mono text-[10px] text-white/60">
          {t('qr.instruction')}
        </p>
      </div>

      {scanSucceeded ? (
        <div
          role="status"
          className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/45 px-6 backdrop-blur-sm"
        >
          <div className="flex w-full max-w-xs flex-col items-center gap-3 rounded-[var(--app-radius-sheet)] border border-border/60 bg-card p-6 text-center shadow-2xl">
            <Loader2 className="h-8 w-8 animate-spin text-primary" aria-hidden="true" />
            <p className="text-sm font-bold text-foreground">{t('qr.loadingData')}</p>
            <p className="text-xs leading-relaxed text-muted-foreground">{t('qr.loadingDataDescription')}</p>
          </div>
        </div>
      ) : null}
    </motion.div>
  );
}
