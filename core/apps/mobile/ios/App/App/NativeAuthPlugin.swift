import AuthenticationServices
import Capacitor
import UIKit

@objc(NativeAuthPlugin)
final class NativeAuthPlugin: CAPPlugin, CAPBridgedPlugin, ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding {
    let identifier = "NativeAuthPlugin"
    let jsName = "NativeAuth"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "signInWithApple", returnType: CAPPluginReturnPromise),
    ]

    private var pendingCall: CAPPluginCall?
    private var activeController: ASAuthorizationController?

    @objc func signInWithApple(_ call: CAPPluginCall) {
        let nonce = call.getString("nonce")?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
        guard nonce.count >= 32 else {
            call.reject("Invalid nonce", "INVALID_ARGUMENT")
            return
        }
        DispatchQueue.main.async {
            if self.pendingCall != nil {
                call.reject("Sign-in already in progress", "BUSY")
                return
            }
            let provider = ASAuthorizationAppleIDProvider()
            let request = provider.createRequest()
            request.requestedScopes = [.email]
            request.nonce = nonce

            let controller = ASAuthorizationController(authorizationRequests: [request])
            controller.delegate = self
            controller.presentationContextProvider = self
            self.pendingCall = call
            self.activeController = controller
            controller.performRequests()
        }
    }

    func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
        if let window = bridge?.viewController?.view.window {
            return window
        }
        for scene in UIApplication.shared.connectedScenes {
            if let windowScene = scene as? UIWindowScene,
               let keyWindow = windowScene.windows.first(where: { $0.isKeyWindow }) ?? windowScene.windows.first {
                return keyWindow
            }
        }
        return UIWindow()
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization authorization: ASAuthorization) {
        let call = pendingCall
        pendingCall = nil
        activeController = nil
        guard let call else { return }
        guard let credential = authorization.credential as? ASAuthorizationAppleIDCredential,
              let tokenData = credential.identityToken,
              let identityToken = String(data: tokenData, encoding: .utf8),
              let codeData = credential.authorizationCode,
              let authorizationCode = String(data: codeData, encoding: .utf8),
              !identityToken.isEmpty,
              !authorizationCode.isEmpty else {
            call.reject("Missing Apple credential", "UNAVAILABLE")
            return
        }
        call.resolve([
            "identityToken": identityToken,
            "authorizationCode": authorizationCode,
        ])
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
        let call = pendingCall
        pendingCall = nil
        activeController = nil
        guard let call else { return }
        if let authError = error as? ASAuthorizationError, authError.code == .canceled {
            call.resolve(["cancelled": true])
            return
        }
        call.reject(error.localizedDescription, "UNAVAILABLE")
    }
}
