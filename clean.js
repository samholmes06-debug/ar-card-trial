// Clean voice for recordings. The microphone sound runs through DeepFilterNet3, an open
// speech-cleaning neural network (MIT/Apache licence, vendor/dfn), inside the app. It removes
// background noise (traffic, fans, TV, chatter, hum) and leaves silence, not hiss, between
// words. It runs the same way on every phone, so it doesn't depend on the phone's own noise
// settings. The model is big (about 13 MB to download), so it starts loading as soon as the
// camera opens and the browser keeps it for next time. If it isn't ready or can't run, the
// phone's own noise reduction is switched back on, so a recording never fails.
// Build: @lofcz/deepfilternet-web 0.1.0 (DeepFilterNet3 weights baked into the wasm).
const base = new URL('./vendor/dfn/', import.meta.url).href;
let modP = null;

export function prefetchClean() {
  if (!modP && window.AudioWorkletNode && window.WebAssembly) {
    modP = (WebAssembly.compileStreaming ? WebAssembly.compileStreaming(fetch(base + 'df_bg.wasm')) : fetch(base + 'df_bg.wasm').then(r => r.arrayBuffer()).then(b => WebAssembly.compile(b)))
      .catch(e => { console.warn('clean voice: model failed to load', e); modP = null; return null; });
  }
  return modP;
}

// wait up to `waitMs` for the model; returns null when it isn't there in time
export async function cleanVoice(stream, waitMs = 20000) {
  const tracks = stream.getAudioTracks(); if (!tracks.length) return null;
  const mod = await Promise.race([prefetchClean(), new Promise(r => setTimeout(() => r(null), waitMs))]);
  if (!mod) return null;
  const ctx = new AudioContext({ sampleRate: 48000 });
  try {
    if (ctx.state !== 'running') await ctx.resume().catch(() => {});
    await ctx.audioWorklet.addModule(base + 'worklet.js');
    const src = ctx.createMediaStreamSource(new MediaStream(tracks));
    // remove rumble below the voice (handling noise, footsteps, traffic)
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 70; hp.Q.value = 0.7;
    const node = new AudioWorkletNode(ctx, 'deepfilternet-processor', { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 1, channelCountMode: 'explicit', processorOptions: { wasmModule: mod, attenuationLimit: 100 } });
    const dest = ctx.createMediaStreamDestination();
    src.connect(hp); hp.connect(node); node.connect(dest);
    return { track: dest.stream.getAudioTracks()[0], kind: 'dfn3', ctx, stop() { try { src.disconnect(); node.disconnect(); } catch {} ctx.close().catch(() => {}); } };
  } catch (e) { console.warn('clean voice off', e); ctx.close().catch(() => {}); return null; }
}
