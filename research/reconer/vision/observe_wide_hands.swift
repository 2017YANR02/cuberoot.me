// Anatomical proposals on an upright source image, checked again after reflection.
import Foundation
import ImageIO
import Vision

typealias Joint = VNHumanHandPoseObservation.JointName
let fingers: [(String, [Joint])] = [
    ("2", [.indexMCP, .indexPIP, .indexDIP, .indexTip]),
    ("3", [.middleMCP, .middlePIP, .middleDIP, .middleTip])
]

func observe(_ image: CGImage, reflected: Bool, inverted: Bool = false,
             left: Double = 0, width: Double = 1) throws -> [String: Any] {
    let request = VNDetectHumanHandPoseRequest()
    request.maximumHandCount = 2
    let orientation: CGImagePropertyOrientation = inverted ? .down : (reflected ? .upMirrored : .up)
    try VNImageRequestHandler(cgImage: image, orientation: orientation).perform([request])
    let hands = request.results ?? []
    var result: [String: Any] = [:]
    for hand in hands where hand.chirality != .unknown {
        guard hands.filter({ $0.chirality == hand.chirality }).count == 1 else { continue }
        let right = (hand.chirality == .right) != reflected
        for (digit, names) in fingers {
            result[(right ? "R" : "L") + digit] = try names.map { name -> Any in
                let point = try hand.recognizedPoint(name)
                guard point.confidence >= 0.4 else { return NSNull() }
                let x = reflected || inverted ? 1 - point.location.x : point.location.x
                return [left + width * x, inverted ? point.location.y : 1 - point.location.y]
            }
        }
    }
    return result
}

func splitViews(_ image: CGImage) throws -> [String: Any] {
    let width = Int((Double(image.width) * 0.64).rounded())
    guard width > 0 else { return [:] }
    var views: [String: Any] = [:]
    for (side, offset) in [("left", 0), ("right", image.width - width)] {
        let rect = CGRect(x: offset, y: 0, width: width, height: image.height)
        guard let crop = image.cropping(to: rect),
              let canvas = CGContext(data: nil, width: width * 2, height: image.height * 2,
                  bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpaceCreateDeviceRGB(),
                  bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue) else { continue }
        canvas.interpolationQuality = .high
        canvas.draw(crop, in: CGRect(x: 0, y: 0, width: canvas.width, height: canvas.height))
        guard let scaled = canvas.makeImage() else { continue }
        for inverted in [false, true] {
            let key = side + (inverted ? "Inverted" : "Upright")
            views[key] = try observe(scaled, reflected: false, inverted: inverted,
                left: Double(offset) / Double(image.width), width: Double(width) / Double(image.width))
        }
    }
    return views
}

var frames: [String: Any] = [:]
let split = CommandLine.arguments.dropFirst().first == "--split"
for path in CommandLine.arguments.dropFirst(split ? 2 : 1) {
    let url = URL(fileURLWithPath: path)
    guard let source = CGImageSourceCreateWithURL(url as CFURL, nil),
          let image = CGImageSourceCreateImageAtIndex(source, 0, nil) else {
        throw CocoaError(.fileReadCorruptFile)
    }
    let key = url.deletingPathExtension().lastPathComponent
    if split {
        frames[key] = try splitViews(image)
        continue
    }
    frames[key] = try [
        "original": observe(image, reflected: false),
        "reflected": observe(image, reflected: true)
    ]
}
FileHandle.standardOutput.write(try JSONSerialization.data(withJSONObject: frames))
