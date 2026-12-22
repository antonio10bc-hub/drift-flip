// montar carpeta_jpg mezcla.wav salida.mp4 n_fotogramas  → MP4 H.264 1080×1920 a 60 fps con AAC
import AVFoundation
import AppKit
let a = CommandLine.arguments, dir = a[1], wav = URL(fileURLWithPath: a[2]), out = URL(fileURLWithPath: a[3]), n = Int(a[4])!
try? FileManager.default.removeItem(at: out)
let w = try! AVAssetWriter(outputURL: out, fileType: .mp4); w.shouldOptimizeForNetworkUse = true
let v = AVAssetWriterInput(mediaType: .video, outputSettings: [AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: 1080, AVVideoHeightKey: 1920, AVVideoColorPropertiesKey: [AVVideoColorPrimariesKey: AVVideoColorPrimaries_ITU_R_709_2, AVVideoTransferFunctionKey: AVVideoTransferFunction_ITU_R_709_2, AVVideoYCbCrMatrixKey: AVVideoYCbCrMatrix_ITU_R_709_2], AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: 16_000_000, AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel, AVVideoMaxKeyFrameIntervalKey: 60, AVVideoExpectedSourceFrameRateKey: 60]])
v.expectsMediaDataInRealTime = false
let ad = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: v, sourcePixelBufferAttributes: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA, kCVPixelBufferWidthKey as String: 1080, kCVPixelBufferHeightKey as String: 1920])
let au = AVAssetWriterInput(mediaType: .audio, outputSettings: [AVFormatIDKey: kAudioFormatMPEG4AAC, AVSampleRateKey: 48000, AVNumberOfChannelsKey: 2, AVEncoderBitRateKey: 256000]); au.expectsMediaDataInRealTime = false
w.add(v); w.add(au)
let asset = AVURLAsset(url: wav), sem = DispatchSemaphore(value: 0); var tr: AVAssetTrack!
Task { tr = try! await asset.loadTracks(withMediaType: .audio)[0]; sem.signal() }; sem.wait()
let rd = try! AVAssetReader(asset: asset), ro = AVAssetReaderTrackOutput(track: tr, outputSettings: [AVFormatIDKey: kAudioFormatLinearPCM, AVLinearPCMBitDepthKey: 16, AVLinearPCMIsFloatKey: false, AVLinearPCMIsBigEndianKey: false, AVLinearPCMIsNonInterleaved: false])
rd.add(ro); rd.startReading(); w.startWriting(); w.startSession(atSourceTime: .zero)
let cs = CGColorSpace(name: CGColorSpace.itur_709)!, g = DispatchGroup()
g.enter(); au.requestMediaDataWhenReady(on: DispatchQueue(label: "a")) { while au.isReadyForMoreMediaData { if let s = ro.copyNextSampleBuffer() { au.append(s) } else { au.markAsFinished(); g.leave(); return } } }
var i = 0
g.enter(); v.requestMediaDataWhenReady(on: DispatchQueue(label: "v")) { while v.isReadyForMoreMediaData { if i >= n { v.markAsFinished(); g.leave(); return }
  autoreleasepool { let u = URL(fileURLWithPath: String(format: "%@/%05d.jpg", dir, i)) as CFURL; guard let src = CGImageSourceCreateWithURL(u, nil), let im = CGImageSourceCreateImageAtIndex(src, 0, nil) else { fatalError("falta \(i)") }
    var pb: CVPixelBuffer?; CVPixelBufferPoolCreatePixelBuffer(nil, ad.pixelBufferPool!, &pb); let p = pb!; CVPixelBufferLockBaseAddress(p, [])
    let im2 = im.copy(colorSpace: cs) ?? im
    let c = CGContext(data: CVPixelBufferGetBaseAddress(p), width: 1080, height: 1920, bitsPerComponent: 8, bytesPerRow: CVPixelBufferGetBytesPerRow(p), space: cs, bitmapInfo: CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue)!
    c.draw(im2, in: CGRect(x: 0, y: 0, width: 1080, height: 1920)); CVPixelBufferUnlockBaseAddress(p, []); ad.append(p, withPresentationTime: CMTime(value: CMTimeValue(i), timescale: 60)) }
  i += 1 } }
g.wait(); let d = DispatchSemaphore(value: 0); w.finishWriting { d.signal() }; d.wait(); print("estado", w.status.rawValue, w.error as Any)
