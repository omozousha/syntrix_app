package io.syntrixone.app;

import android.content.Context;
import android.hardware.camera2.CameraCharacteristics;
import android.hardware.camera2.CameraManager;
import android.util.Log;

import androidx.camera.core.CameraControl;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Native torch control.
 *
 * <p>When the in-house {@link BarcodeScannerPlugin} session is active, CameraX
 * owns the rear camera. Calling {@link CameraManager#setTorchMode} from another
 * plugin at the same time causes a resource conflict on some HALs (Exynos,
 * Samsung Galaxy A55 class) — the LED never lights up or the camera crashes.
 *
 * <p>This plugin detects the active CameraX session and routes the torch
 * request through {@link CameraControl#enableTorch} instead, then falls back
 * to the system {@link CameraManager} path when no scanner is running.
 */
@CapacitorPlugin(name = "Torch")
public class TorchPlugin extends Plugin {

    private static final String TAG = "TorchPlugin";

    private CameraManager cameraManager;
    private String backCameraId;
    private boolean isTorchOn = false;

    @Override
    protected void handleOnStart() {
        super.handleOnStart();
        Context ctx = getContext();
        if (ctx != null) {
            cameraManager = (CameraManager) ctx.getSystemService(Context.CAMERA_SERVICE);
            backCameraId = findBackCameraId();
        }
    }

    private String findBackCameraId() {
        if (cameraManager == null) {
            return null;
        }
        try {
            for (String id : cameraManager.getCameraIdList()) {
                CameraCharacteristics chars = cameraManager.getCameraCharacteristics(id);
                Integer facing = chars.get(CameraCharacteristics.LENS_FACING);
                Boolean hasFlash = chars.get(CameraCharacteristics.FLASH_INFO_AVAILABLE);
                if (facing != null && facing == CameraCharacteristics.LENS_FACING_BACK
                        && Boolean.TRUE.equals(hasFlash)) {
                    return id;
                }
            }
        } catch (Exception ignored) {
        }
        return null;
    }

    @PluginMethod
    public void isAvailable(PluginCall call) {
        JSObject result = new JSObject();
        result.put("available", cameraManager != null && backCameraId != null);
        call.resolve(result);
    }

    @PluginMethod
    public void enable(PluginCall call) {
        setTorch(true);
        JSObject result = new JSObject();
        result.put("on", isTorchOn);
        call.resolve(result);
    }

    @PluginMethod
    public void disable(PluginCall call) {
        setTorch(false);
        JSObject result = new JSObject();
        result.put("on", isTorchOn);
        call.resolve(result);
    }

    @PluginMethod
    public void toggle(PluginCall call) {
        setTorch(!isTorchOn);
        JSObject result = new JSObject();
        result.put("on", isTorchOn);
        call.resolve(result);
    }

    /**
     * Try CameraX torch first (when BarcodeScannerPlugin holds the camera),
     * then fall back to CameraManager.setTorchMode for the standalone case.
     */
    private void setTorch(boolean on) {
        if (tryCameraXTorch(on)) {
            return;
        }
        tryCameraManagerTorch(on);
    }

    /**
     * Route torch through the active CameraX session so it doesn't conflict
     * with BarcodeScannerPlugin's camera lock. Returns true if handled.
     */
    private boolean tryCameraXTorch(boolean on) {
        try {
            CameraControl control = BarcodeScannerPlugin.getSharedCameraControl();
            if (control == null) {
                return false;
            }
            control.enableTorch(on);
            isTorchOn = on;
            return true;
        } catch (Exception error) {
            Log.w(TAG, "CameraX torch unavailable, falling back to CameraManager", error);
            return false;
        }
    }

    private void tryCameraManagerTorch(boolean on) {
        if (cameraManager == null || backCameraId == null) {
            isTorchOn = false;
            return;
        }
        try {
            cameraManager.setTorchMode(backCameraId, on);
            isTorchOn = on;
        } catch (Exception error) {
            Log.w(TAG, "CameraManager torch failed", error);
            isTorchOn = false;
        }
    }
}
