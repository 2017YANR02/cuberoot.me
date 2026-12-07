import AppKit
import SwiftUI
import Foundation

private enum StaffLoginError: LocalizedError {
    case invalidLogin, staffRequired, unavailable, tooFrequent

    var errorDescription: String? {
        switch self {
        case .invalidLogin: localized("登录信息无效或已过期。", "The credentials are invalid or expired.")
        case .staffRequired: localized("此 CubeRoot 账号尚未开通员工权限。", "This CubeRoot account does not have employee access.")
        case .unavailable: localized("暂时无法登录，请稍后重试。", "Sign-in is unavailable. Try again shortly.")
        case .tooFrequent: localized("操作太频繁，请稍后重试。", "Too many attempts. Try again shortly.")
        }
    }
}

private final class StaffSessionRedirectPolicy: NSObject, URLSessionTaskDelegate {
    func urlSession(_ session: URLSession, task: URLSessionTask,
                    willPerformHTTPRedirection response: HTTPURLResponse, newRequest request: URLRequest,
                    completionHandler: @escaping @Sendable (URLRequest?) -> Void) {
        completionHandler(nil)
    }
}

struct WorkbenchStaffAuth {
    private struct SignInToken: Decodable { let token: String }
    private struct WebTicket: Decodable { let ticket: String }
    private static let session = URLSession(configuration: .ephemeral, delegate: StaffSessionRedirectPolicy(), delegateQueue: nil)
    let origin: URL

    private func request(_ path: String, body: [String: String]? = nil, token: String? = nil,
                         method: String = "POST", existingOnly: Bool = false) async throws -> Data {
        var request = URLRequest(url: URL(string: path, relativeTo: origin)!.absoluteURL,
                                 cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 15)
        request.httpMethod = method
        request.setValue(localized("zh", "en"), forHTTPHeaderField: "Accept-Language")
        if let token { request.setValue("Bearer " + token, forHTTPHeaderField: "Authorization") }
        if let body {
            request.setValue("application/json", forHTTPHeaderField: "Content-Type")
            var payload = body.mapValues { $0 as Any }
            if existingOnly { payload["existingOnly"] = true }
            request.httpBody = try JSONSerialization.data(withJSONObject: payload)
        }
        let (data, response) = try await Self.session.data(for: request)
        guard let status = (response as? HTTPURLResponse)?.statusCode else { throw StaffLoginError.unavailable }
        switch status {
        case 200..<300: return data
        case 400, 401, 404, 409: throw StaffLoginError.invalidLogin
        case 403: throw StaffLoginError.staffRequired
        case 429: throw StaffLoginError.tooFrequent
        default: throw StaffLoginError.unavailable
        }
    }

    func sendCode(to address: String) async throws {
        let channel = address.contains("@") ? "email" : "phone"
        _ = try await request("/v1/auth/\(channel)/send", body: [channel: address])
    }

    func signInToDemo() async throws -> String {
        guard origin.scheme == "http", origin.host == "127.0.0.1", origin.port != nil else {
            throw StaffLoginError.unavailable
        }
        return try await signIn(address: "demo@cuberoot.test", secret: "demo-only", byPassword: true)
    }

    func signIn(address: String, secret: String, byPassword: Bool) async throws -> String {
        let channel = address.contains("@") ? "email" : "phone"
        let data = byPassword
            ? try await request("/v1/auth/email/password", body: ["email": address, "password": secret])
            : try await request("/v1/auth/\(channel)/verify", body: [channel: address, "code": secret], existingOnly: true)
        let token = try JSONDecoder().decode(SignInToken.self, from: data).token
        _ = try await request("/v1/workspace/session", token: token, method: "GET")
        let ticketData = try await request("/v1/auth/web-session/ticket", token: token)
        return try JSONDecoder().decode(WebTicket.self, from: ticketData).ticket
    }
}

struct WorkbenchStaffLogin: View {
    private enum Field: Hashable { case address, password, code }

    let auth: WorkbenchStaffAuth
    let isPreview: Bool
    let onTicket: (String) async -> Bool
    let onCancel: () -> Void

    @State private var address = ""
    @State private var secret = ""
    @State private var byPassword = false
    @State private var sentTo = ""
    @State private var busy = false
    @State private var error = ""
    @FocusState private var focusedField: Field?

    private var normalizedAddress: String { address.trimmingCharacters(in: .whitespacesAndNewlines) }
    private var awaitingCode: Bool { !byPassword && !sentTo.isEmpty && sentTo == normalizedAddress }
    private var primaryLabel: String {
        if isPreview { return localized("以演示员工登录", "Sign in as Demo Employee") }
        if byPassword || awaitingCode { return localized("登录", "Sign in") }
        return localized("发送验证码", "Send code")
    }
    private var canSubmit: Bool {
        if isPreview { return true }
        if byPassword { return normalizedAddress.contains("@") && !secret.isEmpty }
        if awaitingCode { return secret.utf8.count == 6 && secret.utf8.allSatisfy { (48...57).contains($0) } }
        return !normalizedAddress.isEmpty
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            Text(isPreview ? localized("本机演示", "Local Demo") : localized("登录 CubeRoot", "Sign in to CubeRoot"))
                .font(.title2.weight(.semibold))
            if isPreview {
                Text(localized("使用本机演示数据。", "Use the local demo data."))
                    .font(.callout)
                    .foregroundStyle(.secondary)
            } else {
                credentials
            }
            if !error.isEmpty { Text(error).foregroundStyle(.red).fixedSize(horizontal: false, vertical: true) }
            HStack {
                if awaitingCode {
                    Button(localized("重发验证码", "Resend code"), action: sendCode).buttonStyle(.link).disabled(busy)
                } else if !isPreview {
                    Button(byPassword ? localized("改用验证码", "Use a code") : localized("使用密码", "Use a password")) {
                        byPassword.toggle()
                        secret = ""
                        error = ""
                        focusedField = byPassword && normalizedAddress.contains("@") ? .password : .address
                    }.buttonStyle(.link).disabled(busy)
                }
                Spacer()
                if busy { ProgressView().controlSize(.small) }
                Button(localized("取消", "Cancel"), action: onCancel).keyboardShortcut(.cancelAction).disabled(busy)
                Button(primaryLabel, action: submit).keyboardShortcut(.defaultAction).disabled(busy || !canSubmit)
            }
        }
        .textFieldStyle(.roundedBorder)
        .padding(22)
        .frame(width: 340)
        .onAppear { if !isPreview { focusedField = .address } }
    }

    @ViewBuilder private var credentials: some View {
        if awaitingCode {
            HStack {
                Text(sentTo).lineLimit(1).truncationMode(.middle).foregroundStyle(.secondary)
                Spacer(minLength: 8)
                Button(localized("更换账号", "Change account")) {
                    sentTo = ""
                    secret = ""
                    error = ""
                    focusedField = .address
                }.buttonStyle(.link)
            }.disabled(busy)
            TextField(localized("六位验证码", "Six-digit code"), text: $secret)
                .textContentType(.oneTimeCode)
                .focused($focusedField, equals: .code)
                .disabled(busy)
        } else {
            TextField(byPassword ? localized("员工邮箱", "Work email") : localized("邮箱或手机号", "Email or phone"), text: $address)
                .textContentType(.username)
                .focused($focusedField, equals: .address)
                .disabled(busy)
            if byPassword {
                SecureField(localized("密码", "Password"), text: $secret)
                    .textContentType(.password)
                    .focused($focusedField, equals: .password)
                    .disabled(busy)
            }
        }
    }

    private func sendCode() {
        perform {
            let recipient = normalizedAddress
            try await auth.sendCode(to: recipient)
            sentTo = recipient
            secret = ""
            focusedField = .code
        }
    }

    private func submit() {
        guard canSubmit else { return }
        if !isPreview && !byPassword && !awaitingCode {
            sendCode()
            return
        }
        perform {
            let ticket = isPreview ? try await auth.signInToDemo()
                : try await auth.signIn(address: normalizedAddress, secret: secret, byPassword: byPassword)
            guard await onTicket(ticket) else { throw StaffLoginError.unavailable }
            secret = ""
        }
    }

    private func perform(_ work: @escaping @MainActor () async throws -> Void) {
        guard !busy else { return }
        busy = true
        error = ""
        Task { @MainActor in
            defer { busy = false }
            do { try await work() }
            catch let failure as StaffLoginError { error = failure.localizedDescription }
            catch { self.error = StaffLoginError.unavailable.localizedDescription }
        }
    }
}
