import AuthenticationServices
import Capacitor
import UIKit
import GoogleSignIn

@objc(NativeAuthPlugin)
final class NativeAuthPlugin: CAPPlugin, CAPBridgedPlugin, ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding, ASWebAuthenticationPresentationContextProviding {
    let identifier = "NativeAuthPlugin"
    let jsName = "NativeAuth"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "openAuthSession", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "signInWithGoogle", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "signInWithSocial", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "signInWithApple", returnType: CAPPluginReturnPromise),
    ]

    private var browser: ASWebAuthenticationSession?

    private func anchorWindow() -> UIWindow {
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

    func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
        anchorWindow()
    }

    @objc func openAuthSession(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let text = call.getString("url"), let url = URL(string: text),
                  url.scheme == "https", url.host == "cuberoot.me", url.path == "/auth/mobile",
                  url.port == nil, url.user == nil, url.password == nil else {
                call.reject("Invalid authorization URL"); return
            }
            guard self.browser == nil else { call.reject("BUSY"); return }
            let browser = ASWebAuthenticationSession(url: url, callbackURLScheme: Bundle.main.bundleIdentifier) { url, error in
                // The completion handler is not guaranteed to run on the main queue.
                DispatchQueue.main.async {
                    self.browser = nil
                    if let url, url.host == "auth", url.path == "/callback" {
                        call.resolve(["url": url.absoluteString])
                    } else if (error as? ASWebAuthenticationSessionError)?.code == .canceledLogin {
                        call.resolve(["cancelled": true])
                    } else {
                        call.reject("Authorization failed")
                    }
                }
            }
            browser.presentationContextProvider = self
            self.browser = browser
            if !browser.start() {
                self.browser = nil
                call.reject("UNAVAILABLE", "UNAVAILABLE")
            }
        }
    }

    @objc func signInWithGoogle(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let client = Bundle.main.object(forInfoDictionaryKey: "GIDClientID") as? String,
                  client.hasSuffix(".apps.googleusercontent.com"),
                  let server = call.getString("serverClientId"), server.hasSuffix(".apps.googleusercontent.com"),
                  let nonce = call.getString("nonce"), nonce.count >= 32,
                  let controller = self.bridge?.viewController else {
                call.reject("UNAVAILABLE", "UNAVAILABLE"); return
            }
            let google = GIDSignIn.sharedInstance
            google.configuration = GIDConfiguration(clientID: client, serverClientID: server)
            google.signIn(withPresenting: controller, hint: nil, additionalScopes: nil, nonce: nonce) { result, error in
                if let token = result?.user.idToken?.tokenString {
                    call.resolve(["idToken": token])
                } else if (error as NSError?)?.code == GIDSignInError.canceled.rawValue {
                    call.resolve(["cancelled": true])
                } else {
                    call.reject("UNAVAILABLE", "UNAVAILABLE")
                }
            }
        }
    }

    @objc func signInWithSocial(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let provider = call.getString("provider"), let appId = call.getString("appId"),
                  let state = call.getString("state"), state.count == 32,
                  let controller = self.bridge?.viewController else {
                call.reject("UNAVAILABLE", "UNAVAILABLE"); return
            }
            CRSocialLogin(provider, appId, state, controller) { code, returnedState, cancelled in
                if cancelled { call.resolve(["cancelled": true]) }
                else if let code, let returnedState { call.resolve(["code": code, "state": returnedState]) }
                else { call.reject("UNAVAILABLE", "UNAVAILABLE") }
            }
        }
    }

    static func handle(_ url: URL) -> Bool {
        if url.scheme?.hasPrefix("com.googleusercontent.apps.") == true {
            return GIDSignIn.sharedInstance.handle(url)
        }
        return CRSocialURL(url)
    }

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
        anchorWindow()
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization authorization: ASAuthorization) {
        DispatchQueue.main.async {
            let call = self.pendingCall
            self.pendingCall = nil
            self.activeController = nil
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
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
        DispatchQueue.main.async {
            let call = self.pendingCall
            self.pendingCall = nil
            self.activeController = nil
            guard let call else { return }
            if let authError = error as? ASAuthorizationError, authError.code == .canceled {
                call.resolve(["cancelled": true])
                return
            }
            call.reject(error.localizedDescription, "UNAVAILABLE")
        }
    }
}
