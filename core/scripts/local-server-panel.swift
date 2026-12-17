import Foundation

// The native panel and the dashboard use the same checkout-specific control service.
func localServerConfiguration(_ origin: URL) -> LocalServerConfiguration {
    LocalServerConfiguration(
        site: URL(string: "http://localhost:3000")!,
        launcher: FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent(".local/bin/cuberoot"),
        status: {
            struct Status: Decodable { let server: LocalServerState }
            var request = URLRequest(url: origin.appendingPathComponent("status"), timeoutInterval: 5)
            request.setValue("1", forHTTPHeaderField: "X-CubeRoot-Device-Preview")
            let (data, _) = try await URLSession.shared.data(for: request)
            return try JSONDecoder().decode(Status.self, from: data).server
        },
        stop: {
            var request = URLRequest(url: origin.appendingPathComponent("site/stop"), timeoutInterval: 30)
            request.httpMethod = "POST"
            request.setValue(origin.absoluteString, forHTTPHeaderField: "Origin")
            request.setValue("1", forHTTPHeaderField: "X-CubeRoot-Device-Preview")
            let (data, response) = try await URLSession.shared.data(for: request)
            guard (response as? HTTPURLResponse)?.statusCode == 204 else {
                let detail = String(decoding: data, as: UTF8.self)
                throw CommandError(message: detail.isEmpty ? localized("请稍后重试。", "Try again shortly.") : detail)
            }
        }
    )
}
