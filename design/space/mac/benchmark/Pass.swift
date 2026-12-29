import CoreGraphics
import Foundation
import ImageIO
import Metal
import UniformTypeIdentifiers

// One pre-batched, opaque base pass. No window, mip maps, reflection,
// streaming, actor simulation, GUI, audio or unrelated frame pacing.
let start = ProcessInfo.processInfo.systemUptime
let input = URL(fileURLWithPath: CommandLine.arguments[1], isDirectory: true)
let output = URL(fileURLWithPath: CommandLine.arguments[2], isDirectory: true)
try FileManager.default.createDirectory(at: output, withIntermediateDirectories: true)
struct Manifest: Decodable {
  let width, height, vertices, triangles, frames: Int
  let source: String
}
let spec = try JSONDecoder().decode(
  Manifest.self, from: Data(contentsOf: input.appendingPathComponent("manifest.json")))
let device = MTLCreateSystemDefaultDevice()!
let queue = device.makeCommandQueue()!
let shaders = """
  #include <metal_stdlib>
  using namespace metal;
  struct VertexIn {
      float3 p [[attribute(0)]];
      float4 n [[attribute(1)]];
      float4 c [[attribute(2)]];
  };
  struct Pixel {
      float4 pos [[position]];
      float3 color;
  };
  vertex Pixel drawCity(VertexIn v [[stage_in]], constant float4x4 &camera [[buffer(1)]]) {
      float4 clip = camera * float4(v.p,1);
      clip.z=(clip.z+clip.w)*0.5f;
      float sun = max(0.0f,dot(v.n.xyz,normalize(float3(0.35f,0.76f,-0.54f))));
      float3 rgb = v.c.rgb*(0.62f+0.51f*sun+0.08f*v.n.y);
      float haze = 1.0f-exp(-0.000000055f*clip.w*clip.w);
      return {clip,mix(rgb,float3(0.64f,0.78f,0.88f),haze)};
  }
  fragment float4 colorCity(Pixel i [[stage_in]]) { return float4(i.color,1); }
  """
let lib = try device.makeLibrary(source: shaders, options: nil)
let config = MTLRenderPipelineDescriptor()
config.vertexFunction = lib.makeFunction(name: "drawCity")
config.fragmentFunction = lib.makeFunction(name: "colorCity")
let layout = MTLVertexDescriptor()
for (i, format, offset) in [
  (0, MTLVertexFormat.float3, 0), (1, .char4Normalized, 12), (2, .uchar4Normalized, 16),
] {
  layout.attributes[i].format = format
  layout.attributes[i].offset = offset
  layout.attributes[i].bufferIndex = 0
}
layout.layouts[0].stride = 20
config.vertexDescriptor = layout
config.depthAttachmentPixelFormat = .depth32Float
config.colorAttachments[0].pixelFormat = .rgba8Unorm
let pipeline = try device.makeRenderPipelineState(descriptor: config)
let descriptor = MTLDepthStencilDescriptor()
descriptor.depthCompareFunction = .less
descriptor.isDepthWriteEnabled = true
let depth = device.makeDepthStencilState(descriptor: descriptor)!
func load(_ name: String, _ bytes: Int) throws -> MTLBuffer {
  let data = try Data(
    contentsOf: input.appendingPathComponent(name + ".bin"), options: .mappedIfSafe)
  precondition(data.count == bytes)
  return data.withUnsafeBytes { p in
    device.makeBuffer(bytes: p.baseAddress!, length: bytes, options: .storageModeShared)!
  }
}
let vertices = try load("vertices", spec.vertices * 20)
let faces = try load("indices", spec.triangles * 3 * 4)
let matrices = try Data(contentsOf: input.appendingPathComponent("matrices.bin"))
precondition(matrices.count == 64 * spec.frames)
func target(_ format: MTLPixelFormat, _ storage: MTLStorageMode) -> MTLTexture {
  let d = MTLTextureDescriptor.texture2DDescriptor(
    pixelFormat: format, width: spec.width, height: spec.height, mipmapped: false)
  d.storageMode = storage
  d.usage = .renderTarget
  return device.makeTexture(descriptor: d)!
}
let color = target(.rgba8Unorm, .shared)
let pass = MTLRenderPassDescriptor()
pass.colorAttachments[0].texture = color
pass.colorAttachments[0].loadAction = .clear
pass.colorAttachments[0].storeAction = .store
pass.colorAttachments[0].clearColor = MTLClearColorMake(0.64, 0.78, 0.88, 1)
pass.depthAttachment.texture = target(.depth32Float, .private)
pass.depthAttachment.loadAction = .clear
pass.depthAttachment.storeAction = .dontCare
pass.depthAttachment.clearDepth = 1
func snapshot() {
  let stride = spec.width * 4
  var rgba = Data(count: stride * spec.height)
  rgba.withUnsafeMutableBytes { p in
    color.getBytes(
      p.baseAddress!, bytesPerRow: stride, from: MTLRegionMake2D(0, 0, spec.width, spec.height),
      mipmapLevel: 0)
  }
  let image = CGImage(
    width: spec.width, height: spec.height, bitsPerComponent: 8, bitsPerPixel: 32,
    bytesPerRow: stride,
    space: CGColorSpace(name: CGColorSpace.sRGB)!,
    bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.last.rawValue),
    provider: CGDataProvider(data: rgba as CFData)!, decode: nil, shouldInterpolate: false,
    intent: .defaultIntent)!
  let dest = CGImageDestinationCreateWithURL(
    output.appendingPathComponent("metal.png") as CFURL, UTType.png.identifier as CFString, 1, nil)!
  CGImageDestinationAddImage(dest, image, nil)
  precondition(CGImageDestinationFinalize(dest))
}
var cpu = [Double]()
var gpu = [Double]()
var first = 0.0
for frame in -10..<spec.frames {
  autoreleasepool {
    let before = ProcessInfo.processInfo.systemUptime
    let cb = queue.makeCommandBuffer()!
    let encoder = cb.makeRenderCommandEncoder(descriptor: pass)!
    encoder.setRenderPipelineState(pipeline)
    encoder.setDepthStencilState(depth)
    encoder.setVertexBuffer(vertices, offset: 0, index: 0)
    matrices.withUnsafeBytes { p in
      encoder.setVertexBytes(p.baseAddress!.advanced(by: 64 * max(0, frame)), length: 64, index: 1)
    }
    encoder.drawIndexedPrimitives(
      type: .triangle, indexCount: spec.triangles * 3, indexType: .uint32, indexBuffer: faces,
      indexBufferOffset: 0)
    encoder.endEncoding()
    cb.commit()
    cb.waitUntilCompleted()
    let after = ProcessInfo.processInfo.systemUptime
    precondition(cb.status == .completed)
    if frame == -10 {
      first = 1000 * (after - start)
      snapshot()
    }
    if frame >= 0 {
      cpu.append(1000 * (after - before))
      gpu.append(1000 * (cb.gpuEndTime - cb.gpuStartTime))
    }
  }
}
func describe(_ a: [Double]) -> [String: Double] {
  let sorted = a.sorted()
  return [
    "mean": a.reduce(0, +) / Double(a.count), "p50": sorted[a.count / 2],
    "p95": sorted[a.count * 95 / 100], "max": sorted.last!,
  ]
}
var usage = rusage()
getrusage(RUSAGE_SELF, &usage)
let data: [String: Any] = [
  "gpuMs": describe(gpu), "wallMs": describe(cpu), "device": device.name, "source": spec.source,
  "peakRSSBytes": Int(usage.ru_maxrss), "metalBytes": device.currentAllocatedSize, "ready": first,
  "gpu": gpu, "wall": cpu,
]
try JSONSerialization.data(withJSONObject: data, options: [.prettyPrinted, .sortedKeys]).write(
  to: output.appendingPathComponent("metal.json"))
print(device.name, "first", first, "CPU+GPU", describe(cpu), "GPU", describe(gpu))
