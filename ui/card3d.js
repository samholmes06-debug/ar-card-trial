// Trial T04 (design thread, step-out-v4/BUILD-TRIAL.md): the real 3D card. One folded sheet with soft creases, one generic studio
// light attached to the card, the person on a lit plane, subtitles on the stand, the envelope sliding out from under it.
// Geometry, textures, lights, springs and timings are copied from step-out-v4/index.html. On Android it first looks for a flat
// surface (WebXR hit test, up to 2 s, silently) and, if it finds one, stands the card on it at real size with a real shadow.
// If it doesn't, the card floats in front of Mum exactly as the mock-up does. It never jumps to a surface found later.
let TH3 = null;
export async function loadThree() { return TH3 || (TH3 = await import('./vendor3/three.module.js')); }

const W = 300, H = 480, C1 = 350, D = 70, C2 = C1 + D, TH = 1.6, CW = 7, CUT = 5, R = 12, S = 2;
const UNIT = 0.2 / H;                                  // 1 card unit in metres (card height 480 = 20 cm)
const WINP = 'M14 26 Q14 14 26 14 H274 Q286 14 286 26 V300 Q150 334 14 300 Z';
const ss = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const img = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const Spring = (x, k, c) => ({ x, v: 0, k, c, target: x, step(dt) { const a = -this.k * (this.x - this.target) - this.c * this.v; this.v += a * dt; this.x += this.v * dt; } });

export async function xrCanPlace() {
  try { return !!(navigator.xr && navigator.xr.isSessionSupported && await navigator.xr.isSessionSupported('immersive-ar')); } catch { return false; }
}

/**
 * o.host: the element the canvas and the touch layer go into (the stage's own layer)
 * o.occ: { o: 'Happy Mother’s Day', n: 'Mum', bg, hi, deep, deeper }
 * o.raw: a 420x504 canvas the engine keeps drawing the person's cut-out into
 * o.getT(): the message video's time; o.subs: [[from, to, text]]
 * o.cb: { start(), tap(), landed(), xr(active) }
 * o.stageW, o.stageH: the stage's own size (390 x 780)
 * o.xrRoot: the element to use as the WebXR DOM overlay
 */
export async function createCard3D(o) {
  const T = await loadThree();
  const { host, occ: O, raw, cb = {}, reduce = false } = o;
  const SW = o.stageW || 390, SH = o.stageH || 780;
  const QS = new URLSearchParams(location.search);

  // ---------- textures ----------
  const outline = c => { c.beginPath(); c.moveTo(0, R); c.quadraticCurveTo(0, 0, R, 0); c.lineTo(W - R, 0); c.quadraticCurveTo(W, 0, W, R); c.lineTo(W, H - 10); c.quadraticCurveTo(W, H, W - 10, H); c.quadraticCurveTo(W / 2, H - 2 * CUT, 10, H); c.quadraticCurveTo(0, H, 0, H - 10); c.closePath(); };
  const paperBase = (c, P) => {
    outline(c); c.save(); c.clip();
    const g = c.createRadialGradient(W * .18, H * .05, 0, W * .18, H * .05, H * 1.05); g.addColorStop(0, O.hi); g.addColorStop(.55, O.bg); g.addColorStop(1, O.deep);
    c.fillStyle = g; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'multiply'; c.globalAlpha = .38; c.drawImage(P, 0, 0, W, H); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    for (const y of [C1, C2]) { c.fillStyle = 'rgba(43,26,58,.07)'; c.fillRect(0, y - .5, W, 1); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(0, y + .5, W, .8); }
    c.restore();
  };
  const backTex = P => {
    const cv = document.createElement('canvas'); cv.width = W * S; cv.height = H * S; const c = cv.getContext('2d'); c.scale(S, S);
    paperBase(c, P);
    // the inside of both folds is a concave corner: a soft band of shade either side of each crease
    c.save(); outline(c); c.clip();
    for (const [y, a] of [[C1, .13], [C2, .09]]) { const g = c.createLinearGradient(0, y - 16, 0, y + 16); g.addColorStop(0, 'rgba(43,26,58,0)'); g.addColorStop(.5, `rgba(43,26,58,${a})`); g.addColorStop(1, 'rgba(43,26,58,0)'); c.fillStyle = g; c.fillRect(0, y - 16, W, 32); }
    c.restore();
    c.save(); c.clip(new Path2D(WINP)); c.fillStyle = O.deep; c.fillRect(0, 0, W, H);   // the window: flat deep tone, no inner shadow
    c.globalCompositeOperation = 'multiply'; c.globalAlpha = .25; c.drawImage(P, 0, 0, W, H); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    c.restore();
    return cv;
  };
  const frontTex = (P, LOGO) => {
    const cv = document.createElement('canvas'); cv.width = W * S; cv.height = H * S; const c = cv.getContext('2d'); c.scale(S, S);
    paperBase(c, P);
    c.fillStyle = '#2B1A3A'; c.textBaseline = 'alphabetic';
    const words = (O.o + ', ' + O.n).split(/\s+/);
    // the real words, one per line, stepping the size down if a long name would run off the card
    let fs = 54; for (const wd of words) { c.font = `800 ${fs}px 'Bricolage Grotesque'`; if ('letterSpacing' in c) c.letterSpacing = '-2.4px'; const m = c.measureText(wd + '.').width; if (m > W - 52) fs = Math.min(fs, Math.floor(fs * (W - 52) / m)); }
    if (words.length * fs * .92 > 300) fs = Math.floor(300 / (words.length * .92));
    c.font = `800 ${fs}px 'Bricolage Grotesque'`; if ('letterSpacing' in c) c.letterSpacing = (-fs * .044).toFixed(1) + 'px';
    let y = 30 + fs * .93; words.forEach((wd, i) => { c.fillText(wd, 28, y); if (i === words.length - 1) { const m = c.measureText(wd).width; c.fillStyle = '#F2475F'; c.fillText('.', 28 + m, y); c.fillStyle = '#2B1A3A'; } y += fs * .92; });
    c.drawImage(LOGO, 28, C1 - 28 - 20, 20 * 3004 / 930, 20);
    return cv;
  };
  const SUBF = "500 25px 'Caveat'";
  const subs = o.subs || [];
  const drawSub = (c, tt) => {
    const L = subs.find(x => tt >= x[0] && tt < x[1]); if (!L) return; const [a, b, txt] = L;
    c.font = SUBF; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; const w = c.measureText(txt).width;
    const rev = Math.min(1, (tt - a) / Math.max(.35, Math.min(.9, txt.length * .028))), out = Math.min(1, Math.max(0, (b - tt) / .18));
    c.save(); c.beginPath(); c.rect(W / 2 - w / 2 - 4, 0, (w + 8) * rev, 60); c.clip(); c.globalAlpha = out * .92; c.fillStyle = '#2B1A3A'; c.fillText(txt, W / 2, 39); c.restore(); c.textAlign = 'left';
  };
  const drawCap = (cv, tt) => { const c = cv.getContext('2d'); c.setTransform(S, 0, 0, S, 0, 0); c.clearRect(0, 0, W, 60); if (tt != null) drawSub(c, tt); };
  const envTex = () => {
    const cv = document.createElement('canvas'); cv.width = 320; cv.height = 208; const c = cv.getContext('2d'); c.scale(2, 2);
    const g = c.createLinearGradient(0, 0, 0, 104); g.addColorStop(0, '#FFFCF8'); g.addColorStop(1, '#F3EBE4'); c.fillStyle = g; c.beginPath(); c.roundRect(1, 1, 158, 102, 8); c.fill();
    c.strokeStyle = 'rgba(43,26,58,.08)'; c.stroke(); c.beginPath(); c.moveTo(5, 9); c.lineTo(80, 60); c.lineTo(155, 9); c.strokeStyle = 'rgba(43,26,58,.14)'; c.lineWidth = 1.5; c.stroke();
    return cv;
  };
  // a soft footprint for the contact shadow: darkest where the paper meets the surface, gone within about 20 card units
  const blobTex = () => {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const c = cv.getContext('2d');
    c.filter = 'blur(9px)'; c.fillStyle = 'rgba(43,26,58,.95)'; c.beginPath(); c.roundRect(32, 32, 192, 64, 10); c.fill();
    return cv;
  };

  // ---------- the folded sheet: one continuous mesh, so the joints are real creases ----------
  function pathAt(th1, th2) {
    const N = H, P = new Float32Array((N + 1) * 2), Nn = new Float32Array((N + 1) * 2);
    let y = 0, z = 0;
    for (let s = 0; s <= N; s++) { const ph = th1 * ss((s - (C1 - CW / 2)) / CW) + th2 * ss((s - (C2 - CW / 2)) / CW); P[s * 2] = y; P[s * 2 + 1] = z; Nn[s * 2] = Math.sin(ph); Nn[s * 2 + 1] = Math.cos(ph); y += -Math.cos(ph); z += Math.sin(ph); }
    return { P, Nn };
  }
  const ROWS = []; for (let s = 0; s <= H; s += (s >= C1 - 8 && s <= C1 + 8) || (s >= C2 - 8 && s <= C2 + 8) ? 1 : 4) ROWS.push(s); if (ROWS[ROWS.length - 1] !== H) ROWS.push(H);
  function surfGeo(side) {
    const g = new T.BufferGeometry(), n = ROWS.length, pos = new Float32Array(n * 2 * 3), uv = new Float32Array(n * 2 * 2), idx = [];
    ROWS.forEach((s, i) => { for (let k = 0; k < 2; k++) { const u = k; uv[(i * 2 + k) * 2] = side > 0 ? u : 1 - u; uv[(i * 2 + k) * 2 + 1] = 1 - s / H; } });
    for (let i = 0; i < n - 1; i++) { const a = i * 2, b = a + 1, c = a + 2, d = a + 3; if (side > 0) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); }
    g.setIndex(idx); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); return g;
  }
  function edgeGeo() {
    const g = new T.BufferGeometry(), n = ROWS.length, pos = new Float32Array(n * 4 * 3), idx = [];
    for (const k of [0, 1]) for (let i = 0; i < n - 1; i++) { if (ROWS[i] < R || ROWS[i + 1] > H - 10) continue; /* rounded corners have no thickness strip (it poked out as a hairline) */ const oo = k * n * 2, a = oo + i * 2, b = a + 1, c = a + 2, d = a + 3; if (k) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); }
    g.setIndex(idx); g.setAttribute('position', new T.BufferAttribute(pos, 3)); return g;
  }
  function updSheet(sh, th1, th2) {
    const { P, Nn } = pathAt(th1, th2); sh.P = P; sh.Nn = Nn;
    for (const [geo, side] of [[sh.back.geometry, 1], [sh.front.geometry, -1]]) {
      const a = geo.attributes.position.array;
      ROWS.forEach((s, i) => { const y = P[s * 2], z = P[s * 2 + 1], ny = Nn[s * 2], nz = Nn[s * 2 + 1]; for (let k = 0; k < 2; k++) { const j = (i * 2 + k) * 3; a[j] = k ? W / 2 : -W / 2; a[j + 1] = y + ny * side * TH / 2; a[j + 2] = z + nz * side * TH / 2; } });
      geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere();
    }
    const ea = sh.edge.geometry.attributes.position.array, n = ROWS.length;
    for (const k of [0, 1]) ROWS.forEach((s, i) => { const y = P[s * 2], z = P[s * 2 + 1], ny = Nn[s * 2], nz = Nn[s * 2 + 1]; for (let q = 0; q < 2; q++) { const j = (k * n * 2 + i * 2 + q) * 3, sd = q ? 1 : -1; ea[j] = k ? W / 2 : -W / 2; ea[j + 1] = y + ny * sd * TH / 2; ea[j + 2] = z + nz * sd * TH / 2; } });
    sh.edge.geometry.attributes.position.needsUpdate = true; sh.edge.geometry.computeVertexNormals(); sh.edge.geometry.computeBoundingSphere();
  }
  const frameAt = (sh, s, off) => { const y = sh.P[s * 2], z = sh.P[s * 2 + 1], ny = sh.Nn[s * 2], nz = sh.Nn[s * 2 + 1]; return { pos: new T.Vector3(0, y + ny * off, z + nz * off), ph: Math.atan2(ny, nz) }; };

  // ---------- the scene: one generic studio light fixed to the card, never measured from the room ----------
  const canvas = document.createElement('canvas');
  canvas.style.cssText = `position:absolute;left:0;top:0;width:${SW}px;height:${SH}px;display:block;pointer-events:none`;
  const ren = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  ren.outputColorSpace = T.SRGBColorSpace; ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFShadowMap; ren.setClearColor(0x000000, 0);
  const scene = new T.Scene();
  const cam = new T.PerspectiveCamera(2 * Math.atan(SH / 2 / 1150) * 180 / Math.PI, SW / SH, 10, 4000); cam.position.set(0, 0, 1150);
  const hemi = new T.HemisphereLight(0xffffff, 0xEADCE2, 1.3); scene.add(hemi);
  const world = new T.Group(); scene.add(world);        // the whole card and its light: identity when floating, the anchor when placed
  const key = new T.DirectionalLight(0xFFF6EE, 1.9); key.position.set(-560, 640, 560); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); const sc = key.shadow.camera; sc.left = -420; sc.right = 420; sc.top = 420; sc.bottom = -420; sc.near = 200; sc.far = 2400;
  key.shadow.bias = -.0006; key.shadow.normalBias = .4; key.shadow.radius = 9; key.shadow.intensity = .62; key.shadow.blurSamples = 16;
  world.add(key, key.target);
  const fill = new T.DirectionalLight(0xF4EEFF, .35); fill.position.set(500, -80, 600); world.add(fill);
  const rig = new T.Group(); world.add(rig);
  const B = new T.Group(); rig.add(B); B.position.y = 240;
  const lightUnits = k => { sc.left = -420 * k; sc.right = 420 * k; sc.top = 420 * k; sc.bottom = -420 * k; sc.near = 200 * k; sc.far = 2400 * k; key.shadow.bias = -.0006; key.shadow.normalBias = .4 * k; sc.updateProjectionMatrix(); };

  const [P, LOGO] = await Promise.all([img('ui/img/w/paper.jpg'), img('ui/img/w/logo-wordmark.svg'), document.fonts.load("800 54px 'Bricolage Grotesque'"), document.fonts.load(SUBF)]);
  const tex = cv => { const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
  // the paper's own fibres and pressed blossoms as real relief, so the studio light rakes across them
  const normalFrom = P => {
    const w = W * S, h = H * S, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d');
    c.drawImage(P, 0, 0, w, h); const src = c.getImageData(0, 0, w, h).data, out = c.createImageData(w, h), d = out.data, L = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) L[i] = (src[i * 4] * .3 + src[i * 4 + 1] * .59 + src[i * 4 + 2] * .11) / 255;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const at = (xx, yy) => L[Math.min(h - 1, Math.max(0, yy)) * w + Math.min(w - 1, Math.max(0, xx))];
      const dx = (at(x + 1, y) - at(x - 1, y)) * 2.2, dy = (at(x, y + 1) - at(x, y - 1)) * 2.2, k = 1 / Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
      d[i] = (-dx * k * .5 + .5) * 255; d[i + 1] = (dy * k * .5 + .5) * 255; d[i + 2] = (k * .5 + .5) * 255; d[i + 3] = 255;
    }
    c.putImageData(out, 0, 0); const t = new T.CanvasTexture(cv); t.anisotropy = 8; return t;
  };
  // fine sensor grain on the card and person, so they sit in a phone camera's picture instead of looking pasted on
  const GRAIN = { value: 0 }, GSTR = { value: QS.get('grain') !== null ? +QS.get('grain') : .03 };
  const grainy = m => { m.onBeforeCompile = sh0 => { sh0.uniforms.uGT = GRAIN; sh0.uniforms.uGS = GSTR;
    sh0.fragmentShader = 'uniform float uGT; uniform float uGS;\n' + sh0.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n  { vec2 q = gl_FragCoord.xy + vec2(uGT * 37.0, uGT * 91.0); float n = fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); gl_FragColor.rgb += (n - .5) * uGS; }'); }; return m; };
  let NRM = null;
  const paperMat = cv => grainy(new T.MeshStandardMaterial({ map: tex(cv), normalMap: NRM, normalScale: new T.Vector2(.55, .55), alphaTest: .5, alphaToCoverage: true, roughness: .86, metalness: 0, side: T.DoubleSide }));   // alpha-to-coverage: a smooth outline, not a stepped one
  NRM = QS.get('relief') === '0' ? null : normalFrom(P);
  const sh = { O };
  sh.back = new T.Mesh(surfGeo(1), paperMat(backTex(P)));
  sh.front = new T.Mesh(surfGeo(-1), paperMat(frontTex(P, LOGO)));
  sh.edge = new T.Mesh(edgeGeo(), grainy(new T.MeshStandardMaterial({ color: new T.Color(O.deep).lerp(new T.Color('#FFF8F4'), QS.get('core') === '0' ? 0 : .32), roughness: .9, side: T.DoubleSide })));   // card stock has a paler core at its cut edge
  for (const m of [sh.back, sh.front, sh.edge]) { m.castShadow = true; m.receiveShadow = true; B.add(m); }
  sh.capCv = document.createElement('canvas'); sh.capCv.width = W * S; sh.capCv.height = 60 * S; drawCap(sh.capCv, null); sh.capT = tex(sh.capCv);
  sh.cap = new T.Mesh(new T.PlaneGeometry(W, 60), new T.MeshStandardMaterial({ map: sh.capT, transparent: true, roughness: .86, opacity: 0, depthWrite: false }));
  sh.cap.receiveShadow = true; B.add(sh.cap);
  sh.pcv = document.createElement('canvas'); sh.pcv.width = 420; sh.pcv.height = 504; sh.pT = tex(sh.pcv);
  sh.person = new T.Mesh(new T.PlaneGeometry(1, 1), grainy(new T.MeshStandardMaterial({ map: sh.pT, transparent: true, alphaTest: .06, roughness: .9, metalness: 0, side: T.FrontSide })));   // the cut-out's own soft edge, not a jagged threshold
  sh.person.castShadow = true; sh.person.material.shadowSide = T.DoubleSide; sh.person.receiveShadow = false; B.add(sh.person);
  sh.env = new T.Mesh(new T.PlaneGeometry(120, 78), new T.MeshStandardMaterial({ map: tex(envTex()), alphaTest: .5, roughness: .7 }));
  sh.env.castShadow = true; sh.env.material.shadowSide = T.DoubleSide; sh.env.visible = false; B.add(sh.env);
  // a contact blob hugging the footprint, and a ground that only shows the card's shadow (used only when the card stands on a surface)
  sh.blob = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: tex(blobTex()), transparent: true, opacity: 0, depthWrite: false }));
  sh.blob.rotation.x = -Math.PI / 2; sh.blob.renderOrder = 1; sh.blob.visible = false; B.add(sh.blob);
  // the soft shadow on the surface: the card's outline thrown along the SAME key light onto the plane, then blurred, so it has a
  // real penumbra (a shadow map is far too crisp at this size). Tight near the paper, softer further out.
  const GS = 512, GW = 1600;
  sh.gcv = document.createElement('canvas'); sh.gcv.width = sh.gcv.height = GS; sh.gtmp = document.createElement('canvas'); sh.gtmp.width = sh.gtmp.height = GS;
  sh.gT = new T.CanvasTexture(sh.gcv); sh.gT.colorSpace = T.SRGBColorSpace;
  sh.ground = new T.Mesh(new T.PlaneGeometry(GW, GW), new T.MeshBasicMaterial({ map: sh.gT, transparent: true, opacity: 0, depthWrite: false }));
  sh.ground.rotation.x = -Math.PI / 2; sh.ground.position.y = .2; sh.ground.visible = false; world.add(sh.ground);
  const gV = new T.Vector3(), gM = new T.Matrix4(), gI = new T.Matrix4(); let gSig = '';
  const gProj = (x, y, z, c) => { gV.set(x, y, z).applyMatrix4(gM); const t = gV.y / key.position.y; return [(gV.x - key.position.x * t + GW / 2) / GW * GS, (gV.z - key.position.z * t + GW / 2) / GW * GS]; };
  const gQuad = (c, pts) => { c.beginPath(); pts.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); c.fill(); };
  const updGround = () => {
    const sig = [M.ang.x, M.fold.x, M.env.x, M.arr.x, M.lift.x, M.stp.x].map(v => v.toFixed(3)).join();
    if (sig === gSig) return; gSig = sig;
    world.updateMatrixWorld(true); gI.copy(world.matrixWorld).invert();
    const c = sh.gtmp.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, GS, GS); c.fillStyle = '#000';
    gM.multiplyMatrices(gI, B.matrixWorld);
    for (let i = 0; i < ROWS.length - 1; i++) {
      const a = ROWS[i], b = ROWS[i + 1], ya = sh.P[a * 2], za = sh.P[a * 2 + 1], yb = sh.P[b * 2], zb = sh.P[b * 2 + 1];
      gQuad(c, [gProj(-W / 2, ya, za), gProj(W / 2, ya, za), gProj(W / 2, yb, zb), gProj(-W / 2, yb, zb)]);
    }
    if (sh.env.visible) { gM.multiplyMatrices(gI, sh.env.matrixWorld); gQuad(c, [gProj(-60, -39, 0), gProj(60, -39, 0), gProj(60, 39, 0), gProj(-60, 39, 0)]); }
    const g = sh.gcv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, GS, GS);
    g.filter = 'blur(9px)'; g.globalAlpha = .55; g.drawImage(sh.gtmp, 0, 0);
    g.filter = 'blur(2.5px)'; g.globalAlpha = .5; g.drawImage(sh.gtmp, 0, 0);
    g.filter = 'none'; g.globalAlpha = 1;
    sh.gT.needsUpdate = true;
  };
  updSheet(sh, 0, 0);

  // ---------- motion ----------
  const DEV = { on: false, y: 0, p: 0, b: null };
  // tilt follows MOVEMENT of the phone only: the neutral pose is a slow average of how it is held, so held steady the card sits square-on
  const onOri = ev => {
    if (ev.gamma == null || ev.beta == null) return;
    const cl = (v, m) => Math.max(-m, Math.min(m, v));
    if (!DEV.b) DEV.b = { g: ev.gamma, b: ev.beta };
    DEV.b.g += (ev.gamma - DEV.b.g) * .006; DEV.b.b += (ev.beta - DEV.b.b) * .006;
    DEV.y = DEV.y * .85 + cl(ev.gamma - DEV.b.g, 12) * .15; DEV.p = DEV.p * .85 + cl(ev.beta - DEV.b.b, 9) * .15; DEV.on = true;
  };
  addEventListener('deviceorientation', onOri);
  const M = { ang: Spring(0, 170, 19), lift: Spring(0, 140, 20), arr: Spring(0, 90, 13), fold: Spring(0, 40, 12.6), stp: Spring(0, 62, 14.5), env: Spring(0, 46, 11),
    t: 0, tw: 0, dragging: false, user: false, landed: false, playT: -1, playing: false, wait: true, gate: true, mode: 'float' };
  M.arr.target = 1;
  const step = dt => {
    if (M.wait || M.gate) return;                       // the card isn't shown until we know where it goes and the person is ready
    M.t += dt; const t = M.t;
    if (!M.user && t > 1.5 && t < 2.4) M.ang.target = reduce ? 0 : Math.sin((t - 1.5) / .9 * Math.PI) * 14;     // the nudge that teaches the swipe
    else if (!M.dragging && !M.user && M.ang.target < 90 && t >= 2.4) M.ang.target = 0;
    if (!M.dragging) M.ang.step(dt); M.lift.step(dt); M.arr.step(dt); M.fold.step(dt); M.stp.step(dt); M.env.step(dt);
    if (!M.landed && M.ang.target === 180 && Math.abs(M.ang.x - 180) < 6 && Math.abs(M.ang.v) < 60) { M.landed = true; M.foldT = t + .25; if (cb.landed) cb.landed(); }
    if (M.foldT && t >= M.foldT) M.fold.target = 1;
    if (M.fold.x > .9 && !M.stpT) M.stpT = t + .05;
    if (M.stpT && t >= M.stpT) M.stp.target = cb.noStep ? 0 : 1;
    if (M.stp.x > (cb.noStep ? 0 : .9) && M.fold.x > .97 && M.playT < 0 && !M.playing) { M.playT = t + .15; }
    if (M.playT > 0 && t >= M.playT) { M.playT = 0; M.playing = true; if (cb.start) cb.start(); }
  };

  // lowest point of the folded sheet in B's space (so the stand's floor can sit on the surface)
  const lowest = () => { let m = 1e9; for (let s = 0; s <= H; s += 2) m = Math.min(m, sh.P[s * 2] - TH / 2); return m; };
  const footprint = () => {   // z-extent and centre of the part of the sheet that touches the ground
    const lo = lowest(); let z0 = 1e9, z1 = -1e9; for (let s = 0; s <= H; s++) { if (sh.P[s * 2] - TH / 2 <= lo + 2.5) { z0 = Math.min(z0, sh.P[s * 2 + 1]); z1 = Math.max(z1, sh.P[s * 2 + 1]); } }
    return { lo, z0, z1 };
  };

  let lastTT = undefined;
  const pose = () => {
    const t = M.t;
    let yaw, pit; if (reduce) { yaw = 0; pit = 0; } else if (DEV.on) { yaw = DEV.y; pit = DEV.p; } else { yaw = 3.2 * Math.sin(t * .52) + 1 * Math.sin(t * 1.31 + .7); pit = 1.6 * Math.sin(t * .41 + 1.2) + .5 * Math.sin(t * 1.07); }
    if (QS.get('yaw') !== null) { yaw = +QS.get('yaw'); pit = +(QS.get('pit') || 0); }
    const ar = M.arr.x, lf = M.lift.x, f = Math.max(0, M.fold.x), st1 = Math.max(0, M.stp.x), e = Math.max(0, M.env.x), a = M.ang.x;
    // fold: crease 1 forward, crease 2 up (slightly behind), as one sheet
    const th1 = Math.min(1.02, f) * Math.PI / 2, th2 = ss((f - .12) / .88) * Math.PI / 2 * Math.min(1.02, f > 1 ? f : 1);
    updSheet(sh, th1, th2);
    if (M.mode === 'placed') {
      // standing on the surface: the stand's floor sits exactly on it, the card turns about its own vertical axis, nothing else moves
      const lo = lowest(); rig.position.set(0, -(240 + lo) + (1 - ar) * 90 + lf * 10, lf * 40); rig.rotation.set(0, 0, 0);
      rig.scale.setScalar(.94 + .06 * ar);
    } else {
      // floating: arrival, lift, tilt; lift the card a touch as it folds so the stand stays in frame
      rig.position.set(0, -(1 - ar) * 60 + lf * 10 + f * 36, lf * 70 + (1 - ar) * -120);
      rig.rotation.set((-(1 - ar) * 22 - pit * 1.1) * Math.PI / 180, 0, 0);
      rig.scale.setScalar(.94 + .06 * ar);
    }
    B.rotation.set(0, Math.PI - (a - (M.mode === 'placed' ? 0 : yaw * 1.1)) * Math.PI / 180, 0);
    // the stand's front carries only the subtitles
    const fr = frameAt(sh, C2 + 30, -(TH / 2 + .35)); sh.cap.position.copy(fr.pos);
    sh.cap.rotation.set(-(fr.ph) + Math.PI, 0, 0); sh.cap.rotation.order = 'XYZ';
    sh.cap.material.opacity = ss((f - .82) / .18);
    // the person: from inside the window to standing on the stand
    const s = Math.min(1, st1), w = 330 - 24 * s, h = w * 1.2, x0 = -15, y0 = -60;
    const bottom = (y0 + 396) + (C1 - 14 - (y0 + 396)) * s, top = bottom - h, left = 150 - w / 2 + (x0 + 165 - 150) * (1 - s);
    const z = 2 + (D * .48) * s + Math.sin(Math.PI * s) * 6, lift = Math.sin(Math.PI * s) * 10;
    sh.person.scale.set(w, h, 1); sh.person.position.set(left + w / 2 - 150, -(top + h / 2) + lift, z);
    const c = sh.pcv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 420, 504);
    if (raw) c.drawImage(raw, 0, 0, 420, 504);
    const k = 420 / w; c.globalCompositeOperation = 'destination-in'; c.setTransform(k, 0, 0, k, -left * k, -top * k);
    const E = s * 300; c.beginPath(); c.moveTo(14 - E, -400); c.lineTo(286 + E, -400); c.lineTo(286 + E, 300 + E); c.quadraticCurveTo(150, 334 + E, 14 - E, 300 + E); c.closePath(); c.fillStyle = '#000'; c.fill();
    c.globalCompositeOperation = 'source-over'; c.setTransform(1, 0, 0, 1, 0, 0); sh.pT.needsUpdate = true;
    // the envelope: rises from behind the stand front, held out towards Mum
    sh.env.visible = e > .01 && !M.envHand;
    sh.env.position.set(0, -(C1 + 18) - e * 84, D * .42 + e * (D * .75)); sh.env.rotation.set(-.18 - (1 - e) * .5, 0, (1 - e) * -.06); sh.env.scale.setScalar(.55 + .45 * Math.min(1, e));
    // subtitles written onto the stand
    const tt = M.playing ? (o.getT ? o.getT() : 0) : null;
    if (tt !== lastTT) { drawCap(sh.capCv, tt); sh.capT.needsUpdate = true; lastTT = tt; }
    // on a surface: the soft shadow of the card, stand and person (same key light) plus a tight contact blob
    if (M.mode === 'placed') {
      const fa = ss(Math.min(1, M.placedT / .25)); const fp = footprint();
      sh.ground.visible = true; sh.ground.material.opacity = .62 * fa; world.updateMatrixWorld(true); updGround();
      sh.blob.visible = true; sh.blob.material.opacity = .35 * fa / .95;
      const dz = Math.max(TH + 4, fp.z1 - fp.z0 + 20); sh.blob.scale.set(W + 28, dz + 12, 1);
      sh.blob.position.set(0, fp.lo + .5, (fp.z0 + fp.z1) / 2);
    }
  };

  // ---------- size ----------
  let Zs = o.Z || 1;
  const fit = Z => { Zs = Z || Zs; ren.setPixelRatio(Math.min(2.5, (devicePixelRatio || 1) * Zs)); ren.setSize(SW, SH, false); canvas.style.width = SW + 'px'; canvas.style.height = SH + 'px'; };
  fit(Zs);
  host.appendChild(canvas);

  // ---------- touch: swipe to turn, tap to pause and play ----------
  const touch = document.createElement('div');
  touch.style.cssText = 'position:absolute;inset:0;touch-action:none;cursor:grab';
  touch.setAttribute('role', 'button'); touch.tabIndex = 0; touch.setAttribute('aria-label', 'Turn the card over');
  host.appendChild(touch);
  let sx = 0, sa = 0, lx = 0, lt = 0, dv = 0, moved = 0;
  const kpx = () => (host.getBoundingClientRect().width / SW) || 1;
  const turnNow = v => { M.user = true; M.ang.v = v; M.ang.target = 180; if (cb.buzz) cb.buzz(8); };
  touch.addEventListener('pointerdown', ev => {
    if (M.wait || M.gate) return;
    sx = lx = ev.clientX; moved = 0; dv = 0; lt = performance.now();
    if (M.landed) return;
    M.user = true; M.dragging = true; sa = M.ang.x; M.lift.target = 1; try { touch.setPointerCapture(ev.pointerId); } catch {}
  });
  touch.addEventListener('pointermove', ev => {
    moved = Math.max(moved, Math.abs(sx - ev.clientX) / kpx()); if (!M.dragging) return;
    let a = sa + (sx - ev.clientX) / kpx() * .62; if (a < 0) a *= .3; if (a > 180) a = 180 + (a - 180) * .3; M.ang.x = a;
    const now = performance.now(); dv = (lx - ev.clientX) / (now - lt + 1) * 1000 * .62 / kpx(); lx = ev.clientX; lt = now;
  });
  const up = ev => {
    if (M.landed) { if (ev && ev.type === 'pointerup' && moved < 10 && cb.tap) cb.tap(); return; }
    if (!M.dragging) return; M.dragging = false; M.lift.target = 0;
    if (moved < 6) { if (M.ang.x < 5) turnNow(380); else M.ang.target = 0; return; }
    M.ang.v = dv; M.ang.target = M.ang.x + dv * .18 > 70 ? 180 : 0; if (M.ang.target === 180 && cb.buzz) cb.buzz(8);
  };
  touch.addEventListener('pointerup', up); touch.addEventListener('pointercancel', up);
  touch.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); if (M.landed) { if (cb.tap) cb.tap(); } else turnNow(380); } });

  // ---------- surface placement (Android, WebXR hit test) ----------
  let session = null, xrRef = null, anchor = null, hitSources = [], xrFirst = 0, decided = false, onDecide = null, simHit = null;
  const place = (pos, yaw, dist) => {
    // pos in metres in the reference space; yaw so the card's front faces Mum
    M.mode = 'placed'; M.placedT = 0; M.arr.x = 0; M.arr.target = 1;
    // T04b: size it ONCE from the distance to the surface, so it fills about the same share of the screen every time
    // (height = distance x 0.3, between 20 and 60 cm), then lock that size in the room: walking closer makes it bigger
    const hM = Math.min(.6, Math.max(.2, (dist || 0) * .3)) || .2, U = hM / H; M.sizeM = hM;
    world.position.copy(pos); world.rotation.set(0, yaw, 0); world.scale.setScalar(U); lightUnits(U);
    cam.near = .01; cam.far = 30; cam.updateProjectionMatrix();
  };
  const decide = (placedOK) => { if (decided) return; decided = true; M.wait = false; if (onDecide) onDecide(placedOK); };
  // the test build can pretend a surface was found: ?xrsim=1 stands the card on a floor seen from 1.4 m up, 0.7 m ahead
  if (QS.get('xrsim')) simHit = QS.get('xrsim') === '2' ? { pos: new T.Vector3(0, -1.4, -.75), yaw: 0, look: [0, -1.15, -.8] } : { pos: new T.Vector3(0, -.55, -.5), yaw: 0, look: [0, -.45, -.52] };   // 1: a table 0.5 m below the phone, 2: the floor

  // back to the floating card's own camera: a session that ended (or never found a surface) leaves the phone's pose and
  // projection on the camera, which shows the card hugely zoomed in, then nothing (Sam's phone, v173)
  const floatCam = () => {
    cam.matrixAutoUpdate = true; cam.position.set(0, 0, 1150); cam.quaternion.identity(); cam.scale.set(1, 1, 1);
    cam.fov = 2 * Math.atan(SH / 2 / 1150) * 180 / Math.PI; cam.aspect = SW / SH; cam.near = 10; cam.far = 4000; cam.zoom = 1;
    cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    world.position.set(0, 0, 0); world.rotation.set(0, 0, 0); world.scale.setScalar(1); lightUnits(1);
    M.mode = 'float'; sh.ground.visible = false; sh.blob.visible = false;
  };
  const fallBack = async () => {
    try { if (session) { const s = session; session = null; await s.end().catch(() => {}); } } catch {}
    ren.xr.enabled = false; hitSources = [];
    floatCam(); ren.setAnimationLoop(tick); fit(Zs);
    if (cb.xr) cb.xr(false);
    decide(false);
  };

  async function lookForSurface() {
    if (simHit) {   // test only
      cam.position.set(0, 0, 0); cam.fov = 60; cam.aspect = SW / SH; cam.updateProjectionMatrix(); cam.lookAt(...simHit.look);
      place(simHit.pos, simHit.yaw, simHit.pos.length()); decide(true); return;
    }
    if (QS.get('place') === '0' || !(await xrCanPlace())) { decide(false); return; }
    try {
      session = await navigator.xr.requestSession('immersive-ar', { requiredFeatures: ['hit-test'], optionalFeatures: ['anchors', 'dom-overlay'], domOverlay: o.xrRoot ? { root: o.xrRoot } : undefined });
    } catch { session = null; floatCam(); decide(false); return; }
    try {
      session.addEventListener('end', () => { if (session) { session = null; ren.xr.enabled = false; floatCam(); ren.setAnimationLoop(tick); if (cb.xr) cb.xr(false); if (cb.ended) cb.ended(); } });
      ren.xr.enabled = true; ren.xr.setReferenceSpaceType('local');
      cam.near = .01; cam.far = 30; cam.updateProjectionMatrix();
      await ren.xr.setSession(session);
      xrRef = ren.xr.getReferenceSpace();
      const viewer = await session.requestReferenceSpace('viewer');
      hitSources = [];
      for (const deg of [-16, -30, -46]) {   // a few gentle downward rays, so a floor, a table or a bed in front of the phone is found
        try { hitSources.push(await session.requestHitTestSource({ space: viewer, offsetRay: new XRRay(new DOMPoint(0, 0, 0, 1), { x: 0, y: Math.sin(deg * Math.PI / 180), z: -Math.cos(deg * Math.PI / 180), w: 0 }) })); } catch {}
      }
      if (!hitSources.length) throw new Error('no hit test');
      if (cb.xr) cb.xr(true);
      xrFirst = 0; ren.setAnimationLoop(tick);
      setTimeout(() => { if (!decided) fallBack(); }, 6000);      // the session never delivered frames: give up quietly
    } catch { fallBack(); }
  }
  const xrTick = (now, frame) => {
    if (!frame || decided) return;
    if (!xrFirst) xrFirst = now;
    const vp = frame.getViewerPose(xrRef); if (!vp) return;
    const vpos = vp.transform.position; let best = null;
    for (const src of hitSources) {
      let res; try { res = frame.getHitTestResults(src); } catch { continue; }
      for (const r of res) {
        const p = r.getPose(xrRef); if (!p) continue; const m = p.transform.matrix;
        const up = Math.hypot(m[4], m[5], m[6]) || 1; if (m[5] / up < .85) continue;                  // horizontal only
        const d = Math.hypot(m[12] - vpos.x, m[14] - vpos.z); if (d < .4 || d > 1.4) continue;      // within reach, not across the room
        if (!best || d < best.d) best = { d, x: m[12], y: m[13], z: m[14] };
      }
    }
    if (best) {
      const yaw = Math.atan2(vpos.x - best.x, vpos.z - best.z);
      place(new T.Vector3(best.x, best.y, best.z), yaw, Math.hypot(best.x - vpos.x, best.y - vpos.y, best.z - vpos.z));
      // anchor it, so it stays put in the room however Mum moves the phone
      if (frame.createAnchor) { try { frame.createAnchor(new XRRigidTransform({ x: best.x, y: best.y, z: best.z }, { x: 0, y: 0, z: 0, w: 1 }), xrRef).then(a => { anchor = a; }).catch(() => {}); } catch {} }
      decide(true); return;
    }
    if (now - xrFirst > 2000) fallBack();
  };

  // ---------- match the room: the camera picture's overall brightness and colour nudge the studio light (gently, never per frame)
  const RM = { k: 1, c: new T.Color(1, 1, 1), t: 0, cv: null }, WHITE = new T.Color(1, 1, 1);
  const roomTick = now => {
    const v = o.room && o.room(); if (!v || QS.get('match') === '0') return;
    if (now - RM.t > 400 && v.readyState >= 2 && v.videoWidth) {
      RM.t = now; if (!RM.cv) { RM.cv = document.createElement('canvas'); RM.cv.width = 16; RM.cv.height = 16; }
      try {
        const c = RM.cv.getContext('2d', { willReadFrequently: true }); c.drawImage(v, 0, 0, 16, 16); const d = c.getImageData(0, 0, 16, 16).data;
        let r = 0, g = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; } const n = d.length / 4 * 255; r /= n; g /= n; b /= n;
        const lum = r * .3 + g * .59 + b * .11; RM.kT = Math.max(.72, Math.min(1.08, .62 + lum * .9)); const m = Math.max(r, g, b, .01); RM.cT = new T.Color(r / m, g / m, b / m);
      } catch {}
    }
    if (RM.kT != null) { RM.k += (RM.kT - RM.k) * .03; RM.c.lerp(RM.cT, .03); }
    const tint = WHITE.clone().lerp(RM.c, .14);
    hemi.intensity = 1.3 * RM.k; key.intensity = 1.9 * RM.k; fill.intensity = .35 * RM.k;
    hemi.color.copy(tint); key.color.setHex(0xFFF6EE).multiply(WHITE.clone().lerp(RM.c, .08));
  };

  // ---------- the loop ----------
  let last = performance.now();
  const tick = (now, frame) => {
    now = now || performance.now();
    const dt = Math.min(.033, (now - last) / 1000); last = now;
    if (ren.xr.enabled && session) {
      xrTick(now, frame); if (o.pump) o.pump();   // the page's own animation frames don't run inside a session: keep the cut-out coming
      if (anchor && frame) { try { const p = frame.getPose(anchor.anchorSpace, xrRef); if (p) world.position.set(p.transform.position.x, p.transform.position.y, p.transform.position.z); } catch {} }
    }
    const n = Math.max(1, Math.round(dt * 240)); for (let i = 0; i < n; i++) step(dt / n);
    if (M.mode === 'placed') M.placedT = (M.placedT || 0) + dt;
    if (M.wait || M.gate) { rig.visible = false; sh.ground.visible = false; ren.render(scene, cam); return; }
    GRAIN.value = (GRAIN.value + 1.618) % 97; roomTick(now);
    rig.visible = true; pose(); canvas.style.opacity = Math.min(1, M.arr.x * 1.6); ren.render(scene, cam);
  };
  ren.setAnimationLoop(tick);

  const api = {
    M, sh, ren, canvas, touch, fit, cam, floatCam,
    mode: () => M.mode, placed: () => M.mode === 'placed',
    begin: () => new Promise(ok => { onDecide = ok; lookForSurface(); }),
    release: () => { M.gate = false; },
    envUp: () => { M.env.target = 1; },
    envSettled: () => M.env.x > .985,
    // where the envelope is on the screen, for handing over to the app's own envelope
    envRect: () => {
      const c = ren.xr.enabled && session ? ren.xr.getCamera() : cam; const hw = 60, hh = 39, v = new T.Vector3(), xs = [], ys = [];
      sh.env.updateWorldMatrix(true, false);
      for (const [x, y] of [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]]) { v.set(x, y, 0).applyMatrix4(sh.env.matrixWorld).project(c); xs.push(v.x); ys.push(v.y); }
      const r = host.getBoundingClientRect(), sx0 = r.width / SW, sy0 = r.height / SH, px = u => r.left + (u + 1) / 2 * SW * sx0, py = u => r.top + (1 - u) / 2 * SH * sy0;
      const l = Math.min(...xs.map(px)), rr = Math.max(...xs.map(px)), tp = Math.min(...ys.map(py)), bt = Math.max(...ys.map(py));
      return { left: l, right: rr, top: tp, bottom: bt, width: rr - l, height: bt - tp };
    },
    handEnv: () => { M.envHand = true; sh.env.visible = false; },
    // test only: run the sim to T seconds and hold there
    freeze: T0 => { const m = 1 / 240; M.wait = false; M.gate = false; decided = true; for (let t = 0; t < T0; t += m) step(m); },
    stop: async () => { removeEventListener('deviceorientation', onOri); ren.setAnimationLoop(null); try { if (session) await session.end(); } catch {} ren.dispose(); canvas.remove(); touch.remove(); },
    simulatePlay: () => { M.playing = true; },
  };
  return api;
}
