import AVFoundation
import Capacitor
import Foundation
import UIKit
import Vision

/// Native QR/barcode scanner for iOS, mirroring the Android
/// `BarcodeScannerPlugin` (CameraX + ML Kit) contract used by
/// `src/lib/native-barcode-scanner.ts`:
/// - rear camera via AVFoundation, preview drawn behind the transparent
///   WebView (React overlay renders reticle / torch / close on top)
/// - Vision `VNDetectBarcodesRequest` on every video frame
/// - `barcodeScanned` event with `{ value, format }`, 500 ms debounce
/// - torch is NOT driven here; `TorchPlugin` below drives it through the
///   shared active capture device.
@objc(BarcodeScannerPlugin)
public class BarcodeScannerPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "BarcodeScannerPlugin"
    public let jsName = "BarcodeScanner"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "startScan", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stopScan", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setZoom", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "focusPoint", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "isAvailable", returnType: CAPPluginReturnPromise),
    ]

    /// Device owned by the running scan session, shared with TorchPlugin.
    static weak var activeDevice: AVCaptureDevice?

    /// Serial queue for every session lifecycle operation (start, stop,
    /// zoom, focus, reset). AVCaptureSession aborts when start/stop race
    /// from concurrent queues — e.g. a double stopScan from the explicit
    /// close path plus the unmount cleanup.
    static let sessionQueue = DispatchQueue(label: "io.syntrixone.barcode.session", qos: .userInitiated)

    private let session = AVCaptureSession()
    private let videoQueue = DispatchQueue(label: "io.syntrixone.barcode.video")
    private let videoOutput = AVCaptureVideoDataOutput()
    private var previewLayer: AVCaptureVideoPreviewLayer?
    private var boundsObservation: NSKeyValueObservation?
    private var currentDevice: AVCaptureDevice?
    private var isScanning = false
    private var isDetecting = false
    private var lastPayload: String?
    private var lastEmitDate = Date.distantPast
    private var previousWebViewOpaque = true
    private var previousWebViewBackground: UIColor?

    @objc public func isAvailable(_ call: CAPPluginCall) {
        call.resolve(["available": AVCaptureDevice.default(for: .video) != nil])
    }

    @objc public func startScan(_ call: CAPPluginCall) {
        switch AVCaptureDevice.authorizationStatus(for: .video) {
        case .authorized:
            startSession(call)
        case .notDetermined:
            AVCaptureDevice.requestAccess(for: .video) { [weak self] granted in
                guard let strongSelf = self else { return }
                DispatchQueue.main.async {
                    if granted {
                        strongSelf.startSession(call)
                    } else {
                        call.reject("Camera permission denied. Izinkan akses kamera di Pengaturan iPhone, lalu coba lagi.")
                    }
                }
            }
        default:
            call.reject("Camera permission denied. Izinkan akses kamera di Pengaturan iPhone, lalu coba lagi.")
        }
    }

    private func startSession(_ call: CAPPluginCall) {
        if isScanning {
            call.resolve(["alreadyActive": true])
            return
        }
        DispatchQueue.main.async { [weak self] in
            guard let strongSelf = self else { return }
            do {
                try strongSelf.configureSession()
                strongSelf.attachPreview()
                BarcodeScannerPlugin.activeDevice = strongSelf.currentDevice
                strongSelf.isScanning = true
                BarcodeScannerPlugin.sessionQueue.async {
                    strongSelf.session.startRunning()
                    let running = strongSelf.session.isRunning
                    if !running {
                        strongSelf.session.stopRunning()
                    }
                    DispatchQueue.main.async {
                        if running && strongSelf.previewLayer != nil {
                            call.resolve(["active": true])
                        } else {
                            strongSelf.isScanning = false
                            BarcodeScannerPlugin.activeDevice = nil
                            strongSelf.detachPreview()
                            call.reject("Camera could not be opened: capture session did not start")
                        }
                    }
                }
            } catch {
                strongSelf.isScanning = false
                call.reject("Camera could not be opened: \(error.localizedDescription)")
            }
        }
    }

    private func configureSession() throws {
        session.beginConfiguration()
        defer { session.commitConfiguration() }

        if session.canSetSessionPreset(.hd1280x720) {
            session.sessionPreset = .hd1280x720
        } else {
            session.sessionPreset = .high
        }

        for input in session.inputs {
            session.removeInput(input)
        }
        for output in session.outputs {
            session.removeOutput(output)
        }

        guard let device = AVCaptureDevice.default(.builtInWideAngleCamera, for: .video, position: .back) else {
            throw NSError(domain: "BarcodeScannerPlugin", code: 1, userInfo: [NSLocalizedDescriptionKey: "No back camera available"])
        }
        let input = try AVCaptureDeviceInput(device: device)
        guard session.canAddInput(input) else {
            throw NSError(domain: "BarcodeScannerPlugin", code: 2, userInfo: [NSLocalizedDescriptionKey: "Could not add camera input"])
        }
        session.addInput(input)
        currentDevice = device

        videoOutput.videoSettings = [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA]
        videoOutput.alwaysDiscardsLateVideoFrames = true
        videoOutput.setSampleBufferDelegate(self, queue: videoQueue)
        guard session.canAddOutput(videoOutput) else {
            throw NSError(domain: "BarcodeScannerPlugin", code: 3, userInfo: [NSLocalizedDescriptionKey: "Could not add video output"])
        }
        session.addOutput(videoOutput)
    }

    private func attachPreview() {
        // Insert the preview as the bottom sublayer of the WebView's own
        // layer: the transparent page content draws above it, and layers
        // never participate in hit testing, so overlay buttons stay
        // tappable. (Inserting a container view into the window hierarchy
        // proved unreliable under the scene-based hosting hierarchy.)
        guard previewLayer == nil, let webView = self.webView else { return }
        previousWebViewOpaque = webView.isOpaque
        previousWebViewBackground = webView.backgroundColor
        webView.isOpaque = false
        webView.backgroundColor = .clear
        webView.scrollView.backgroundColor = .clear

        let layer = AVCaptureVideoPreviewLayer(session: session)
        layer.videoGravity = .resizeAspectFill
        layer.frame = webView.bounds
        webView.layer.insertSublayer(layer, at: 0)
        previewLayer = layer
        boundsObservation = webView.observe(\.bounds, options: [.new]) { [weak self] observed, _ in
            guard let strongSelf = self else { return }
            strongSelf.previewLayer?.frame = observed.bounds
        }
    }

    private func detachPreview() {
        boundsObservation?.invalidate()
        boundsObservation = nil
        previewLayer?.removeFromSuperlayer()
        previewLayer = nil
        if let webView = self.webView {
            webView.isOpaque = previousWebViewOpaque
            webView.backgroundColor = previousWebViewBackground
            webView.scrollView.backgroundColor = previousWebViewBackground
        }
    }

    @objc public func stopScan(_ call: CAPPluginCall) {
        DispatchQueue.main.async { [weak self] in
            guard let strongSelf = self else {
                call.resolve()
                return
            }
            guard strongSelf.isScanning else {
                call.resolve()
                return
            }
            let device = strongSelf.currentDevice
            strongSelf.isScanning = false
            if BarcodeScannerPlugin.activeDevice === device {
                BarcodeScannerPlugin.activeDevice = nil
            }
            strongSelf.currentDevice = nil
            strongSelf.detachPreview()
            // Device reconfiguration and session stop stay off the main
            // thread so the close button never hangs on lockForConfiguration.
            BarcodeScannerPlugin.sessionQueue.async {
                if let device = device {
                    strongSelf.resetZoomAndTorch(device: device)
                }
                strongSelf.session.stopRunning()
            }
            call.resolve()
        }
    }

    private func resetZoomAndTorch(device: AVCaptureDevice) {
        do {
            try device.lockForConfiguration()
            defer { device.unlockForConfiguration() }
            if device.hasTorch {
                device.torchMode = .off
            }
            device.videoZoomFactor = device.minAvailableVideoZoomFactor
        } catch {
            // Device may be busy; scanner restart resets state anyway.
        }
    }

    @objc public func setZoom(_ call: CAPPluginCall) {
        let ratio = call.getFloat("ratio", 1.0)
        guard let device = currentDevice else {
            call.reject("Scanner is not active")
            return
        }
        let clamped = max(1.0, min(5.0, ratio))
        BarcodeScannerPlugin.sessionQueue.async {
            do {
                try device.lockForConfiguration()
                defer { device.unlockForConfiguration() }
                let minZoom = device.minAvailableVideoZoomFactor
                let maxZoom = min(device.maxAvailableVideoZoomFactor, 5.0)
                let target = min(max(CGFloat(clamped), minZoom), max(maxZoom, minZoom))
                device.videoZoomFactor = target
                DispatchQueue.main.async {
                    call.resolve(["zoom": Double(clamped)])
                }
            } catch {
                DispatchQueue.main.async {
                    call.reject("Zoom rejected by camera: \(error.localizedDescription)")
                }
            }
        }
    }

    @objc public func focusPoint(_ call: CAPPluginCall) {
        guard let device = currentDevice, let x = call.getDouble("x"), let y = call.getDouble("y") else {
            call.reject("Scanner is not active or focus point missing")
            return
        }
        let point = CGPoint(x: CGFloat(min(max(x, 0.0), 1.0)), y: CGFloat(min(max(y, 0.0), 1.0)))
        BarcodeScannerPlugin.sessionQueue.async {
            do {
                try device.lockForConfiguration()
                defer { device.unlockForConfiguration() }
                if device.isFocusPointOfInterestSupported {
                    device.focusPointOfInterest = point
                    device.focusMode = .autoFocus
                }
                if device.isExposurePointOfInterestSupported {
                    device.exposurePointOfInterest = point
                    device.exposureMode = .autoExpose
                }
            } catch {
                // Tap-to-focus is best-effort; continuous autofocus covers it.
            }
            DispatchQueue.main.async {
                call.resolve()
            }
        }
    }

    private func emit(payload: String, symbology: VNBarcodeSymbology) {
        let now = Date()
        if payload == lastPayload && now.timeIntervalSince(lastEmitDate) < 0.5 {
            return
        }
        lastPayload = payload
        lastEmitDate = now
        notifyListeners("barcodeScanned", data: [
            "value": payload,
            "format": formatCode(for: symbology),
        ])
    }

    private func formatCode(for symbology: VNBarcodeSymbology) -> Int {
        // ML Kit numeric format codes, matching the Android plugin payloads.
        if symbology == .qr { return 256 }
        if symbology == .ean13 { return 32 }
        if symbology == .ean8 { return 64 }
        if symbology == .code128 { return 2048 }
        // iOS 27 Vision removed .upca; UPC-A codes report as .ean13.
        if symbology == .upce { return 1024 }
        return 0
    }

    private func imageOrientation() -> CGImagePropertyOrientation {
        switch UIDevice.current.orientation {
        case .landscapeLeft: return .right
        case .landscapeRight: return .left
        case .portraitUpsideDown: return .down
        default: return .up
        }
    }
}

extension BarcodeScannerPlugin: AVCaptureVideoDataOutputSampleBufferDelegate {
    public func captureOutput(_ output: AVCaptureOutput, didOutput sampleBuffer: CMSampleBuffer, from connection: AVCaptureConnection) {
        guard isScanning, !isDetecting, let pixelBuffer = CMSampleBufferGetImageBuffer(sampleBuffer) else { return }
        isDetecting = true
        defer { isDetecting = false }

        let request = VNDetectBarcodesRequest { [weak self] request, _ in
            guard let strongSelf = self else { return }
            guard let results = request.results as? [VNBarcodeObservation] else { return }
            for observation in results {
                if let payload = observation.payloadStringValue, !payload.isEmpty {
                    strongSelf.emit(payload: payload, symbology: observation.symbology)
                    break
                }
            }
        }
        request.symbologies = [.qr, .ean13, .ean8, .code128, .upce]

        let handler = VNImageRequestHandler(cvPixelBuffer: pixelBuffer, orientation: imageOrientation(), options: [:])
        try? handler.perform([request])
    }
}

/// Native torch control for iOS, mirroring the Android `TorchPlugin`
/// contract (`enable` / `disable` / `toggle` / `isAvailable`).
/// When the barcode scanner session is active it drives the torch through
/// that session's device; otherwise it configures the back device directly.
@objc(TorchPlugin)
public class TorchPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "TorchPlugin"
    public let jsName = "Torch"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "isAvailable", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "enable", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "disable", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "toggle", returnType: CAPPluginReturnPromise),
    ]

    private var isTorchOn = false

    private func backDevice() -> AVCaptureDevice? {
        BarcodeScannerPlugin.activeDevice ?? AVCaptureDevice.default(.builtInWideAngleCamera, for: .video, position: .back)
    }

    private func setTorch(_ on: Bool) -> Bool {
        guard let device = backDevice(), device.hasTorch else {
            isTorchOn = false
            return false
        }
        do {
            try device.lockForConfiguration()
            defer { device.unlockForConfiguration() }
            device.torchMode = on ? .on : .off
            isTorchOn = on
            return on
        } catch {
            isTorchOn = false
            return false
        }
    }

    @objc public func isAvailable(_ call: CAPPluginCall) {
        call.resolve(["available": backDevice()?.hasTorch ?? false])
    }

    // Device reconfiguration stays off the main thread: locking the
    // capture device while a session is starting can block the caller.
    @objc public func enable(_ call: CAPPluginCall) {
        BarcodeScannerPlugin.sessionQueue.async { [weak self] in
            guard let strongSelf = self else { return }
            let on = strongSelf.setTorch(true)
            DispatchQueue.main.async { call.resolve(["on": on]) }
        }
    }

    @objc public func disable(_ call: CAPPluginCall) {
        BarcodeScannerPlugin.sessionQueue.async { [weak self] in
            guard let strongSelf = self else { return }
            let on = strongSelf.setTorch(false)
            DispatchQueue.main.async { call.resolve(["on": on]) }
        }
    }

    @objc public func toggle(_ call: CAPPluginCall) {
        BarcodeScannerPlugin.sessionQueue.async { [weak self] in
            guard let strongSelf = self else { return }
            let on = strongSelf.setTorch(!strongSelf.isTorchOn)
            DispatchQueue.main.async { call.resolve(["on": on]) }
        }
    }
}
