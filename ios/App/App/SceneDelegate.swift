import UIKit
import Capacitor

class SceneDelegate: UIResponder, UIWindowSceneDelegate {

    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }

        window = UIWindow(windowScene: windowScene)
        let bridgeViewController = CAPBridgeViewController()
        // Force loadView so the bridge exists, then register the in-house
        // native scanner/torch plugins before the page loads (their JS
        // headers are injected at document start). Instance registration
        // works even with autoRegisterPlugins enabled, unlike
        // registerPluginType. cap sync does not discover App-target
        // plugins into packageClassList, so this is the reliable path.
        bridgeViewController.loadViewIfNeeded()
        bridgeViewController.bridge?.registerPluginInstance(BarcodeScannerPlugin())
        bridgeViewController.bridge?.registerPluginInstance(TorchPlugin())
        window?.rootViewController = bridgeViewController
        window?.makeKeyAndVisible()

        if let urlContext = connectionOptions.urlContexts.first {
            _ = ApplicationDelegateProxy.shared.application(UIApplication.shared, open: urlContext.url, options: [:])
        }

        if let userActivity = connectionOptions.userActivities.first {
            _ = ApplicationDelegateProxy.shared.application(UIApplication.shared, continue: userActivity, restorationHandler: { _ in })
        }
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        guard let url = URLContexts.first?.url else { return }
        _ = ApplicationDelegateProxy.shared.application(UIApplication.shared, open: url, options: [:])
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        _ = ApplicationDelegateProxy.shared.application(UIApplication.shared, continue: userActivity, restorationHandler: { _ in })
    }

}
