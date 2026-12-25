// Drift Flip · Grabar un lienzo a vídeo (MP4 si el navegador sabe, si no WebM) con el sonido del juego, y descargarlo.
// Lo usan la repetición (V) y el modo creador (INTRO, src/photo/creator.js).
const TYPES = ['video/mp4;codecs=avc1.64002A,mp4a.40.2', 'video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4',
  'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];   // H.264 High 4.2 primero: 1080×1920 a 60 fps no cabe en Baseline 3.0

export const canRecord = () => !!(window.MediaRecorder && HTMLCanvasElement.prototype.captureStream);

// devuelve { stop(cancel) } o un texto con el error. tag: se añade al nombre del archivo (vertical, horizontal)
export function startRec(canvas, { fps = 30, bps = 8e6, AU, tag = '' } = {}) {
  if (!canRecord()) return 'TU NAVEGADOR NO PUEDE GRABAR';
  AU.init();
  const vs = canvas.captureStream(fps), as = AU.recStream(), st = new MediaStream([...vs.getVideoTracks(), ...(as ? as.getAudioTracks() : [])]);
  const mt = TYPES.find(m => MediaRecorder.isTypeSupported(m));
  let mr; try { mr = new MediaRecorder(st, mt ? { mimeType: mt, videoBitsPerSecond: bps } : {}); } catch (e) { vs.getTracks().forEach(t => t.stop()); return 'NO SE PUDO GRABAR'; }
  const ch = []; let cancel = false;
  mr.ondataavailable = e => { if (e.data.size) ch.push(e.data); };
  mr.onstop = () => {
    vs.getTracks().forEach(t => t.stop());
    if (cancel || !ch.length) return;
    const type = (mr.mimeType || mt || 'video/webm').split(';')[0], ext = type.includes('mp4') ? 'mp4' : 'webm', d = new Date(), p2 = n => String(n).padStart(2, '0');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(ch, { type }));
    a.download = `drift-flip-${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}-${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}${tag ? '-' + tag : ''}.${ext}`;
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  };
  mr.start(250);
  return { stop(c = false) { cancel = c; if (mr.state !== 'inactive') mr.stop(); } };
}
