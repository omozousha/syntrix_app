package io.syntrixone.app;

import android.Manifest;
import android.graphics.Color;
import android.graphics.drawable.ColorDrawable;
import android.os.Build;
import android.util.Log;
import android.util.Size;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;

import androidx.annotation.NonNull;
import androidx.camera.core.Camera;
import androidx.camera.core.CameraControl;
import androidx.camera.core.CameraSelector;
import androidx.camera.core.ImageAnalysis;
import androidx.camera.core.ImageProxy;
import androidx.camera.core.Preview;
import androidx.camera.lifecycle.ProcessCameraProvider;
import androidx.camera.view.PreviewView;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import com.google.mlkit.vision.barcode.BarcodeScanner;
import com.google.mlkit.vision.barcode.BarcodeScannerOptions;
import com.google.mlkit.vision.barcode.BarcodeScanning;
import com.google.mlkit.vision.barcode.ZoomSuggestionOptions;
import com.google.mlkit.vision.barcode.common.Barcode;
import com.google.mlkit.vision.common.InputImage;

import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * In-house native QR / barcode scanner.
 *
 * <p>Exynos-class Android WebViews (Samsung Galaxy A55, etc.) silently
 * ignore {@code applyConstraints({ focusMode, zoom })} — the same failure
 * class the in-house {@link TorchPlugin} solved for the torch LED. The
 * JS-based ZXing engine (html5-qrcode) is also too slow / too fragile for
 * small or moving codes in the field.
 *
 * <p>This plugin opens the rear camera through CameraX, binds it to a native
 * {@link PreviewView} drawn <em>behind</em> the transparent WebView, and
 * runs Google's on-device {@link BarcodeScanner} (ML Kit) over every
 * frame. ML Kit is NN-based, hardware-accelerated, and tolerant of motion
 * blur / rotation / small codes.
 *
 * <p>Auto-zoom for codes that are too far to decode is handled by
 * {@link ZoomSuggestionOptions} — no JS-driven zoom sweep (the sweep was
 * one of the root causes of the "slight movement breaks the scan"
 * complaint, because it physically drove the lens every 1.5 s).
 *
 * <p>The torch LED is NOT driven by this plugin — {@link TorchPlugin}
 * already exposes {@code setTorchMode()} via the system CameraManager.
 * React code continues to call it independently.
 */
@CapacitorPlugin(
        name = "BarcodeScanner",
        permissions = {
            @Permission(
                    alias = "camera",
                    strings = {Manifest.permission.CAMERA})
        })
public class BarcodeScannerPlugin extends Plugin {

    private static final String TAG = "BarcodeScanner";
    private static final String EVENT_BARCODE_SCANNED = "barcodeScanned";
    private static final String PERMISSION_ALIAS_CAMERA = "camera";

    private ProcessCameraProvider cameraProvider;
    private Camera camera;
    private CameraControl cameraControl;
    private ImageAnalysis imageAnalysis;
    private PreviewView previewView;
    private BarcodeScanner barcodeScanner;
    private android.graphics.drawable.Drawable previousWindowBackground;

    private final ExecutorService executor =
            Executors.newSingleThreadExecutor();

    private boolean isScanning = false;

    private String lastPayload = null;
    private long lastEmitNanos = 0L;

    @Override
    protected void handleOnStart() {
        super.handleOnStart();
        barcodeScanner = buildScanner();
    }

    @Override
    protected void handleOnStop() {
        stopCamera(false);
        if (barcodeScanner != null) {
            try {
                barcodeScanner.close();
            } catch (Exception ignored) {
            }
            barcodeScanner = null;
        }
        executor.shutdownNow();
        super.handleOnStop();
    }

    @NonNull
    private BarcodeScanner buildScanner() {
        // ZoomSuggestionOptions wires ML Kit's auto-zoom into CameraControl.
        ZoomSuggestionOptions zoomOptions =
                new ZoomSuggestionOptions.Builder(
                                zoomRatio -> {
                                    try {
                                        if (cameraControl != null) {
                                            cameraControl.setZoomRatio(zoomRatio);
                                        }
                                        return true;
                                    } catch (Exception error) {
                                        Log.w(TAG, "ZoomSuggestion callback failed", error);
                                        return false;
                                    }
                                })
                        .setMaxSupportedZoomRatio(5.0f)
                        .build();

        BarcodeScannerOptions options =
                new BarcodeScannerOptions.Builder()
                        .setBarcodeFormats(
                                Barcode.FORMAT_QR_CODE,
                                Barcode.FORMAT_EAN_13,
                                Barcode.FORMAT_EAN_8,
                                Barcode.FORMAT_CODE_128,
                                Barcode.FORMAT_UPC_A,
                                Barcode.FORMAT_UPC_E)
                        .setZoomSuggestionOptions(zoomOptions)
                        .build();

        return BarcodeScanning.getClient(options);
    }

    /**
     * Start the scanner. Request the OS camera permission dialog on first
     * launch; subsequent calls proceed directly. The preview view is drawn
     * behind the (transparent) WebView so the React overlay can render its
     * own reticle / laser / torch / close buttons on top.
     */
    @PluginMethod
    public void startScan(PluginCall call) {
        if (!hasPermission(Manifest.permission.CAMERA)) {
            requestPermissionForAlias(
                    PERMISSION_ALIAS_CAMERA,
                    call,
                    "barcodeScannerPermissionCallback");
            return;
        }
        startScanAfterPermission(call);
    }

    @PermissionCallback
    public void barcodeScannerPermissionCallback(PluginCall call) {
        if (call == null) {
            return;
        }
        if (hasPermission(Manifest.permission.CAMERA)) {
            startScanAfterPermission(call);
        } else {
            call.reject(
                    "Camera permission denied. Izinkan akses kamera di "
                            + "Pengaturan Android, lalu coba lagi.");
        }
    }

    private void startScanAfterPermission(PluginCall call) {
        if (isScanning) {
            JSObject ok = new JSObject();
            ok.put("alreadyActive", true);
            call.resolve(ok);
            return;
        }
        // CameraX UI operations must run on the main/UI thread.
        getActivity().runOnUiThread(() -> {
            try {
                Log.i(TAG, "Starting scanner preview...");
                makeWindowTransparent();
                attachPreview();
                openCamera();
                isScanning = true;
                cacheCameraControl();
                Log.i(TAG, "Scanner preview active with CameraControl: " + cameraControl);
                JSObject ok = new JSObject();
                ok.put("active", true);
                call.resolve(ok);
            } catch (Exception error) {
                Log.e(TAG, "startScan failed", error);
                isScanning = false;
                call.reject("Camera could not be opened: " + error.getMessage());
            }
        });
    }

    /**
     * The Capacitor content frame carries an opaque window background. Clear
     * it (remembering the original) so the PreviewView behind the WebView is
     * actually visible; restoreWindowBackground() puts it back on stop.
     */
    private void makeWindowTransparent() {
        try {
            ViewGroup content = getActivity().findViewById(android.R.id.content);
            if (content != null) {
                previousWindowBackground = content.getBackground();
                content.setBackground(null);
            }
            if (previousWindowBackground == null) {
                previousWindowBackground =
                        new ColorDrawable(Color.parseColor("#F8FAFC"));
            }
            getActivity().getWindow().setBackgroundDrawable(null);
        } catch (Exception error) {
            Log.w(TAG, "makeWindowTransparent failed", error);
        }

        // Walk from the WebView up to (and including) android.R.id.content,
        // clearing any background on the path so the PreviewView inserted at
        // the WebView's own parent is not hidden by an intermediate view.
        ViewGroup root = getActivity().findViewById(android.R.id.content);
        clearBackgroundsUpTo(getBridge().getWebView(), root);
    }

    private void clearBackgroundsUpTo(View view, View stopAt) {
        View current = view;
        while (current != null) {
            current.setBackground(null);
            if (current == stopAt) {
                return;
            }
            View parent = current.getParent() instanceof View ? (View) current.getParent() : null;
            current = parent;
        }
    }

    private void restoreWindowBackground() {
        try {
            ViewGroup content = getActivity().findViewById(android.R.id.content);
            if (content != null) {
                content.setBackground(previousWindowBackground);
            }
        } catch (Exception error) {
            Log.w(TAG, "restoreWindowBackground failed", error);
        } finally {
            previousWindowBackground = null;
        }
    }

    private void attachPreview() {
        if (previewView != null) {
            return;
        }
        // Insert the PreviewView into the SAME parent as the Capacitor WebView,
        // at the WebView's own child index — so it sits directly behind the
        // WebView (not behind android.R.id.content, which carries an opaque
        // window background that would hide the camera feed).
        View webView = getBridge().getWebView();
        ViewGroup parent = (ViewGroup) webView.getParent();
        previewView = new PreviewView(getActivity());
        // PERFORMANCE mode (default) renders through SurfaceView, which is
        // composited in a separate layer BELOW the window — the WebView above
        // it then covers the feed completely. COMPATIBLE mode uses TextureView,
        // which draws inline in the view hierarchy, so it is visible through
        // the transparent WebView.
        previewView.setImplementationMode(PreviewView.ImplementationMode.COMPATIBLE);
        previewView.setScaleType(PreviewView.ScaleType.FILL_CENTER);
        FrameLayout.LayoutParams params =
                new FrameLayout.LayoutParams(
                        FrameLayout.LayoutParams.MATCH_PARENT,
                        FrameLayout.LayoutParams.MATCH_PARENT);
        previewView.setLayoutParams(params);
        int index = parent.indexOfChild(webView);
        parent.addView(previewView, index, params);
    }

    private void openCamera() throws InterruptedException, ExecutionException {
        cameraProvider = ProcessCameraProvider.getInstance(getContext()).get();
        CameraSelector selector = CameraSelector.DEFAULT_BACK_CAMERA;

        Preview preview = new Preview.Builder().build();
        if (previewView != null) {
            preview.setSurfaceProvider(previewView.getSurfaceProvider());
        }

        imageAnalysis =
                new ImageAnalysis.Builder()
                        .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)
                        .setOutputImageFormat(ImageAnalysis.OUTPUT_IMAGE_FORMAT_YUV_420_888)
                        .setTargetResolution(new Size(1280, 720))
                        .build();
        imageAnalysis.setAnalyzer(executor, this::analyzeFrame);

        cameraProvider.unbindAll();
        // Bind to the hosting activity/fragment lifecycle.
        camera =
                cameraProvider.bindToLifecycle(
                        getActivity(), selector, preview, imageAnalysis);
        cameraControl = camera.getCameraControl();
    }

    private void analyzeFrame(ImageProxy imageProxy) {
        if (barcodeScanner == null || imageProxy == null
                || imageProxy.getImage() == null) {
            if (imageProxy != null) {
                imageProxy.close();
            }
            return;
        }
        InputImage input =
                InputImage.fromMediaImage(
                        imageProxy.getImage(),
                        imageProxy.getImageInfo().getRotationDegrees());
        try {
            barcodeScanner
                    .process(input)
                    .addOnSuccessListener(
                            (result) -> {
                                for (Barcode code : result) {
                                    emitBarcode(code);
                                }
                            })
                    .addOnFailureListener(
                            (error) ->
                                    Log.w(TAG, "ML Kit scan failed", error))
                    .addOnCompleteListener(
                            (task) -> {
                                // Close the proxy AFTER ML Kit finishes,
                                // otherwise ImageAnalysis drops frames.
                                imageProxy.close();
                            });
        } catch (Exception error) {
            Log.w(TAG, "process() threw", error);
            imageProxy.close();
        }
    }

    private void emitBarcode(Barcode code) {
        String payload = code.getDisplayValue();
        if (payload == null || payload.isEmpty()) {
            payload = code.getRawValue();
        }
        if (payload == null || payload.isEmpty()) {
            return;
        }
        // Debounce: static QR in frame fires every ~16-33ms. Re-emit only
        // after 500 ms of no detection so the UI isn't spammed.
        long now = System.nanoTime();
        if (payload.equals(lastPayload)
                && (now - lastEmitNanos) < 500_000_000L) {
            return;
        }
        lastPayload = payload;
        lastEmitNanos = now;

        JSObject data = new JSObject();
        data.put("value", payload);
        data.put("format", code.getFormat());
        notifyListeners(EVENT_BARCODE_SCANNED, data);
    }

    @PluginMethod
    public void stopScan(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            stopScanInternal();
            call.resolve();
        });
    }

    private void stopScanInternal() {
        if (cameraControl != null) {
            try {
                cameraControl.enableTorch(false);
                cameraControl.setZoomRatio(1.0f);
            } catch (Exception ignored) {
            }
        }
        stopCamera(true);
        restoreWindowBackground();
        clearCachedCameraControl();
        isScanning = false;
    }

    private void stopCamera(boolean detachPreview) {
        if (imageAnalysis != null) {
            try {
                imageAnalysis.clearAnalyzer();
            } catch (Exception ignored) {
            }
            imageAnalysis = null;
        }
        if (cameraProvider != null) {
            try {
                cameraProvider.unbindAll();
            } catch (Exception ignored) {
            }
        }
        camera = null;
        cameraControl = null;
        if (detachPreview && previewView != null) {
            try {
                // Parent is a CoordinatorLayout (Capacitor's root layout),
                // not necessarily a FrameLayout — cast through the common
                // ViewGroup base class.
                ViewGroup parent = (ViewGroup) previewView.getParent();
                if (parent != null) {
                    parent.removeView(previewView);
                }
            } catch (Exception ignored) {
            }
            previewView = null;
        }
    }

    /**
     * Expose the live CameraX CameraControl so TorchPlugin can drive the LED
     * through the active camera session instead of opening a competing
     * CameraManager torch session. Returns null when no scan is running.
     */
    public CameraControl getCameraControl() {
        return isScanning ? cameraControl : null;
    }

    // Thread-safe static accessor for TorchPlugin (same app, no cross-package
    // boundary — TorchPlugin just needs the live CameraControl reference).
    private static volatile CameraControl sharedCameraControl;

    static CameraControl getSharedCameraControl() {
        return sharedCameraControl;
    }

    private void cacheCameraControl() {
        sharedCameraControl = cameraControl;
    }

    private void clearCachedCameraControl() {
        sharedCameraControl = null;
    }

    @PluginMethod
    public void setZoom(PluginCall call) {
        Float ratio = call.getFloat("ratio", 1.0f);
        if (cameraControl == null) {
            call.reject("Scanner is not active");
            return;
        }
        try {
            float clamped = Math.max(1.0f, Math.min(5.0f, ratio));
            cameraControl.setZoomRatio(clamped);
            JSObject ok = new JSObject();
            ok.put("zoom", clamped);
            call.resolve(ok);
        } catch (Exception error) {
            call.reject("Zoom rejected by camera: " + error.getMessage());
        }
    }

    @PluginMethod
    public void isAvailable(PluginCall call) {
        JSObject result = new JSObject();
        result.put(
                "available",
                Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP);
        call.resolve(result);
    }
}
