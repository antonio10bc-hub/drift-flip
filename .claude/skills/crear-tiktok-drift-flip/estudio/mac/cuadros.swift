// cuadros video.mp4 salida.jpg t1,t2,… ancho columnas  → hoja de cuadros sacados del MP4 + una línea JSON con sus datos
import AVFoundation
import AppKit
let a = CommandLine.arguments, as1 = AVURLAsset(url: URL(fileURLWithPath: a[1])), ts = a[3].split(separator: ",").map { Double($0)! }
let sem = DispatchSemaphore(value: 0)
Task { let d = try! await as1.load(.duration).seconds; var s = "{\"duracion\":\(d)"
  for t in try! await as1.load(.tracks) { if t.mediaType == .video { let z = try! await t.load(.naturalSize); s += ",\"ancho\":\(Int(z.width)),\"alto\":\(Int(z.height)),\"fps\":\(try! await t.load(.nominalFrameRate))" } else if t.mediaType == .audio { s += ",\"audio\":true" } }
  print(s + "}"); sem.signal() }
sem.wait()
let g = AVAssetImageGenerator(asset: as1); g.requestedTimeToleranceBefore = .zero; g.requestedTimeToleranceAfter = .zero; let w = Int(a[4])!, h = w * 16 / 9, C = Int(a[5])!
let c = CGContext(data: nil, width: w * C, height: h * ((ts.count + C - 1) / C), bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!; c.interpolationQuality = .high
for (i, t) in ts.enumerated() { let im = try! g.copyCGImage(at: CMTime(seconds: t, preferredTimescale: 600), actualTime: nil); c.draw(im, in: CGRect(x: (i % C) * w, y: c.height - h * (i / C + 1), width: w, height: h)) }
let r = NSBitmapImageRep(cgImage: c.makeImage()!); try! r.representation(using: .jpeg, properties: [.compressionFactor: 0.88])!.write(to: URL(fileURLWithPath: a[2]))
