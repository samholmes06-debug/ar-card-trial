// The recipient's own film of the moment. This file is only ever loaded after "Yes, film it for me", or when they ask for a video of
// the card on a plain colour (ui/share23.js).
// One canvas per frame: the camera picture, the dark layer, the 3D card and the handwritten note. Its sound is the message's own
// sound, handed over by the engine. There is no microphone anywhere in here, and nothing leaves the phone: the film is held in
// memory and dropped when the card closes. If anything goes wrong it just stops; the card carries on and nobody sees an error.
const TYPES = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
const MAX_MS = 180000, FPS = 30;

export const canFilm = () => typeof MediaRecorder !== 'undefined' && !!HTMLCanvasElement.prototype.captureStream;

/** o.small: 540x960 (a slower phone); o.sound: MediaStream or null; o.first(c, W, H) paints the opening picture; o.onStop(film|null) */
export function startFilm(o) {
  const W = o.small ? 540 : 720, H = o.small ? 960 : 1280;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d', { alpha: false });
  c.fillStyle = '#160C1C'; c.fillRect(0, 0, W, H);
  try { if (o.first) o.first(c, W, H); } catch {}   // the first picture is the card, never a blank
  const pic = cv.captureStream(FPS), tracks = [...pic.getVideoTracks(), ...(o.sound ? o.sound.getAudioTracks() : [])];
  const type = TYPES.find(t => MediaRecorder.isTypeSupported(t)) || '';
  const mr = new MediaRecorder(new MediaStream(tracks), { ...(type ? { mimeType: type } : {}), videoBitsPerSecond: o.small ? 3.2e6 : 5e6, audioBitsPerSecond: 128e3 });
  const chunks = [], S = { W, H, type: mr.mimeType || type, frames: 0, dropped: 0, bytes: 0, on: true, ms: 0 };
  let next = 0, last = 0, dead = false;
  const finish = film => { if (dead) return; dead = true; S.on = false; removeEventListener('visibilitychange', vis, true); pic.getTracks().forEach(t => t.stop()); o.onStop(film); };
  mr.ondataavailable = e => { if (e.data && e.data.size) { chunks.push(e.data); S.bytes += e.data.size; } };
  mr.onstop = () => { const t = (mr.mimeType || type || 'video/webm').split(';')[0]; const b = new Blob(chunks, { type: t }); finish(b.size > 2000 && S.frames > 5 ? { blob: b, type: t, name: 'dottio.' + (t === 'video/mp4' ? 'mp4' : 'webm') } : null); };
  mr.onerror = () => { try { mr.stop(); } catch { finish(null); } };
  // while the page is hidden nothing is filmed
  const vis = () => { try { if (document.hidden) { if (mr.state === 'recording') mr.pause(); } else if (mr.state === 'paused') { last = 0; mr.resume(); } } catch {} };
  addEventListener('visibilitychange', vis, true);
  mr.start(1000);
  return {
    S,
    // is a frame wanted now? (30 a second, however fast the screen runs)
    due(now) {
      if (!S.on || mr.state !== 'recording') return false;
      if (now < next - 4) return false;
      if (last) { const gap = now - last; S.ms += gap; S.dropped += Math.max(0, Math.round(gap / (1000 / FPS)) - 1); if (S.ms > MAX_MS) { this.stop(); return false; } }
      last = now; next = Math.max(next + 1000 / FPS, now); return true;
    },
    /** draw(c, W, H) paints one whole frame */
    frame(draw) { try { draw(c, W, H); S.frames++; } catch (e) { console.warn('film', e); this.stop(); } },
    stop() { if (!S.on) return; S.on = false; try { if (mr.state !== 'inactive') mr.stop(); else finish(null); } catch { finish(null); } },
    // the card was closed: throw everything away
    drop() { dead = true; S.on = false; chunks.length = 0; mr.ondataavailable = mr.onstop = null; try { if (mr.state !== 'inactive') mr.stop(); } catch {} pic.getTracks().forEach(t => t.stop()); removeEventListener('visibilitychange', vis, true); },
  };
}
