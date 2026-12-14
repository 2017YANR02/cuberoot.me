import Foundation
import Security

// The extension only reports Finder observations. The user's local helper handles
// metadata outside Finder, without granting the extension general file access.
@objc(VideoFPSRequests) protocol VideoFPSRequests {
    func opened(_ directory: String)
    func visible(_ path: String)
    func closed(_ directory: String)
}

enum FPSBridge {
    static let service = "me.cuberoot.video-fps"
    static let extensionID = "me.cuberoot.mobile-live-launcher.VideoFPSFinder"
    static let videos: Set<String> = ["mp4","m4v","mov","qt","mkv","avi","webm","m2ts","mpg","mpeg","3gp","3g2",
                                       "mxf","wmv","flv","f4v","vob","ogv","asf","m2v","mpv","dv","tod","mpe"]
    static let images: Set<String> = ["jpg","jpeg","jpe","jfif","png","heic","heif","tif","tiff","webp","gif",
                                      "bmp","avif","jxl","jp2","ico","icns","psd","dng","arw","cr2","cr3","nef","raf","orf","rw2"]
    static let formats = videos.union(images)

    // Pin both ends to the installed binaries, including locally ad-hoc signed builds.
    static func requirement(_ url: URL) -> String? {
        var code: SecStaticCode?
        var info: CFDictionary?
        guard SecStaticCodeCreateWithPath(url as CFURL, [], &code) == errSecSuccess, let code,
              SecCodeCopySigningInformation(code, [], &info) == errSecSuccess,
              let hash = (info as NSDictionary?)?[kSecCodeInfoUnique] as? Data else { return nil }
        return "cdhash H\"" + hash.map { String(format: "%02x", $0) }.joined() + "\""
    }
}

#if FPS_FINDER
import FinderSync
import OSLog
private let trace = Logger(subsystem: FPSBridge.service, category: "finder")

@objc(VideoFPSFinder) final class VideoFPSFinder: FIFinderSync {
    private let queue = DispatchQueue(label: "me.cuberoot.video-fps.visible")
    private var connection: NSXPCConnection?
    private var folders = Set<String>()

    override init() {
        super.init()
        let controller = FIFinderSyncController.default()
        let path = getpwuid(getuid()).map { String(cString: $0.pointee.pw_dir) } ?? "/Users"
        controller.directoryURLs = Set([path, "/Users/Shared", "/Volumes"].map { URL(fileURLWithPath: $0, isDirectory: true) })
    }

    // Run all XPC work off the Finder callback queue. Connecting to the launch
    // service starts the helper when a directory becomes visible.
    private func proxy(connect: Bool = true, retry: Bool = true) -> VideoFPSRequests? {
        if connection == nil && connect {
            // The extension sandbox cannot inspect the containing app. Its
            // signed Info.plist pins the helper built alongside it.
            guard let hash = Bundle.main.object(forInfoDictionaryKey: "VideoFPSHelperHash") as? String,
                  hash.count == 40, hash.allSatisfy(\.isHexDigit) else { return nil }
            let link = NSXPCConnection(machServiceName: FPSBridge.service)
            link.remoteObjectInterface = NSXPCInterface(with: VideoFPSRequests.self)
            link.setCodeSigningRequirement("cdhash H\"\(hash)\"")
            link.invalidationHandler = { [weak self, weak link] in
                self?.reset(link, retry: retry)
            }
            // An established service can restart after each settings change.
            // Only failed connections consume the bounded retry.
            link.interruptionHandler = { [weak self, weak link] in
                self?.reset(link, retry: true)
                link?.invalidate()
            }
            link.resume()
            connection = link
        }
        return connection?.remoteObjectProxyWithErrorHandler { error in
            trace.error("Helper connection error \(error.localizedDescription)")
        } as? VideoFPSRequests
    }

    private func reset(_ link: NSXPCConnection?, retry: Bool) {
        queue.async { [weak self] in
            guard let self, self.connection === link else { return }
            self.connection = nil
            // One bounded retry across helper restarts. Never poll Finder.
            guard retry, !self.folders.isEmpty else { return }
            self.queue.asyncAfter(deadline: .now() + 1) { [weak self] in
                guard let self, !self.folders.isEmpty, let service = self.proxy(retry: false) else { return }
                for path in self.folders { service.opened(path) }
            }
        }
    }

    override func beginObservingDirectory(at url: URL) {
        guard url.isFileURL else { return }
        queue.async { [self] in
            folders.insert(url.path)
            proxy()?.opened(url.path)
        }
    }

    override func requestBadgeIdentifier(for url: URL) {
        guard url.isFileURL, FPSBridge.formats.contains(url.pathExtension.lowercased()) else { return }
        queue.async { [self] in proxy()?.visible(url.path) }
    }

    override func endObservingDirectory(at url: URL) {
        queue.async { [self] in
            folders.remove(url.path)
            proxy(connect: false)?.closed(url.path)
        }
    }
}
#endif
