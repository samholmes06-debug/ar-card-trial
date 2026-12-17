// Clean voice for recordings. The microphone sound runs through a small speech-cleaning
// neural network inside the app (GTCRN, 2024, about 200 KB), which strips out background
// noise such as traffic, fans, TV chatter and room hum while keeping the voice. It runs in
// the browser on any phone with Web Audio, so it doesn't depend on the phone's own noise
// settings, and every phone gets the same result. If GTCRN can't start, RNNoise (older, smaller)
// takes over; if neither can, the raw sound is used so a recording never fails.
// Library: @sapphi-red/web-noise-suppressor (MIT), vendor/ns.
import { GtcrnWorkletNode, loadGtcrn, RnnoiseWorkletNode, loadRnnoise } from './vendor/ns/index.js';

const base = new URL('./vendor/ns/', import.meta.url).href;
let wasm = null;

export async function cleanVoice(stream, prefer = 'gtcrn') {
  const tracks = stream.getAudioTracks(); if (!tracks.length || !window.AudioWorkletNode) return null;
  const ctx = new AudioContext({ sampleRate: 48000 });
  try {
    if (ctx.state !== 'running') await ctx.resume().catch(() => {});
    const src = ctx.createMediaStreamSource(new MediaStream(tracks));
    // remove rumble below the voice (footsteps, traffic, handling noise)
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 80; hp.Q.value = 0.7;
    let node = null, kind = '';
    for (const k of prefer === 'rnnoise' ? ['rnnoise', 'gtcrn'] : ['gtcrn', 'rnnoise']) {
      try { node = await make(ctx, k); kind = k; break; } catch (e) { console.warn('clean voice: ' + k + ' failed', e); }
    }
    if (!node) { ctx.close(); return null; }
    node.channelCount = 1; node.channelCountMode = 'explicit'; node.channelInterpretation = 'speakers';
    // even out loud and quiet words a little, like a podcast mic, then lift to a steady level
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -26; comp.knee.value = 12; comp.ratio.value = 3; comp.attack.value = 0.005; comp.release.value = 0.2;
    const gain = ctx.createGain(); gain.gain.value = 1.4;
    const dest = ctx.createMediaStreamDestination();
    src.connect(hp); hp.connect(node); node.connect(comp); comp.connect(gain); gain.connect(dest);
    const track = dest.stream.getAudioTracks()[0];
    return { track, kind, ctx, stop() { try { node.destroy && node.destroy(); } catch {} ctx.close().catch(() => {}); } };
  } catch (e) { console.warn('clean voice off', e); ctx.close().catch(() => {}); return null; }
}

async function make(ctx, k) {
  wasm = wasm || {};
  if (k === 'gtcrn') {
    wasm.g = wasm.g || await loadGtcrn({ url: base + 'gtcrn.wasm' });
    await ctx.audioWorklet.addModule(base + 'gtcrnWorklet.js');
    return new GtcrnWorkletNode(ctx, { maxChannels: 1, wasmBinary: wasm.g });
  }
  wasm.r = wasm.r || await loadRnnoise({ url: base + 'rnnoise.wasm', simdUrl: base + 'rnnoise_simd.wasm' });
  await ctx.audioWorklet.addModule(base + 'rnnoiseWorklet.js');
  return new RnnoiseWorkletNode(ctx, { maxChannels: 1, wasmBinary: wasm.r });
}
