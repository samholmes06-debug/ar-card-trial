// Point at a pocket print and the person in the photo starts moving, then leans out of it.
// The code on the print says WHICH dottio it is; the picture itself is what we lock on to.
import * as THREE from 'three';
import './lib/mindar-image.prod.js';

const W = 88, H = 107, OPEN = 79, OY = H / 2 - 4.5 - OPEN / 2; // mm: print size, photo size, photo centre
const $ = (id) => document.getElementById(id);
const test = window.__test; // the film-maker feeds camera frames and time through this
const clock = () => (test ? test.t : performance.now() / 1000);
const ease = (x) => { x = Math.min(1, Math.max(0, x)); return x < .5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2; };

const VERT = 'varying vec2 u;varying vec3 l;varying vec3 e;void main(){u=uv;l=position;e=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
// person.mp4 / .webm: colour on top, cut-out underneath
const PERSON = 'uniform sampler2D v;vec4 person(vec2 p){if(p.x<0.||p.x>1.||p.y<0.||p.y>1.)return vec4(0.);p.y=clamp(p.y,.003,.997);vec3 c=texture2D(v,vec2(p.x,.5+p.y*.5)).rgb;float a=smoothstep(.06,.94,texture2D(v,vec2(p.x,p.y*.5)).g);return vec4(c,a);}';
const mat = (uniforms, frag) => new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: 'varying vec2 u;varying vec3 l;varying vec3 e;' + frag, transparent: true, depthTest: false, depthWrite: false });

function buildScene(video, room, print) {
  const tex = (t) => { t.colorSpace = THREE.NoColorSpace; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; return t; };
  const v = { value: tex(new THREE.VideoTexture(video)) }, k = { value: 0 }, held = { value: 0 }, light = { value: 1 };
  const g = new THREE.Group(); const add = (m) => { m.renderOrder = g.children.length; g.add(m); return m; };
  // 0. the print itself, only drawn once the phone has moved away and it comes with you
  add(new THREE.Mesh(new THREE.PlaneGeometry(W, H), mat({ p: { value: tex(print) }, held }, 'uniform sampler2D p;uniform float held;void main(){gl_FragColor=vec4(texture2D(p,u).rgb,held);}')));
  // 1. the photo turns into a window: the room sits up to 45 mm behind the paper
  const win = add(new THREE.Mesh(new THREE.PlaneGeometry(OPEN, OPEN), mat({ r: { value: tex(room) }, k, light }, `uniform sampler2D r;uniform float k;uniform float light;
    void main(){vec3 d=normalize(l-e);vec2 q=l.xy+d.xy/max(.2,-d.z)*k*45.;q/=1.+k*45./260.;
    vec3 c=texture2D(r,clamp(q/${OPEN.toFixed(1)}+.5,0.,1.)).rgb;vec2 b=min(u,1.-u)*${OPEN.toFixed(1)};
    float s=1.-k*.34*(exp(-b.x/4.)+exp(-(1.-u.y)*79./6.));gl_FragColor=vec4(c*s*mix(1.,light,.6),1.);}`)));
  win.position.y = OY;
  // 2. a soft shadow, on the paper and the fridge, from whatever has come past the edge
  const PW = 76 * 420 / 504, PH = 76;
  const shadow = add(new THREE.Mesh(new THREE.PlaneGeometry(PW * 1.6, PH * 1.5), mat({ v, k }, PERSON + `uniform float k;void main(){vec2 p=(u-.5)*vec2(1.6,1.5)+.5;float a=0.;
    float h=fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5)*6.283;
    for(int i=0;i<20;i++){float f=float(i);vec2 o=vec2(cos(f*2.4+h),sin(f*2.4+h))*sqrt((f+.5)/20.)*.075;a+=person(p+o).a;}
    gl_FragColor=vec4(.10,.06,.09,a/20.*.36*k);}`)));
  // 3. the person
  const person = add(new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), mat({ v, k, light }, PERSON + 'uniform float light;void main(){vec4 c=person(u);if(c.a<.01)discard;gl_FragColor=vec4(c.rgb*light,c.a);}')));
  const base = OY - OPEN / 2;
  const pose = (t) => {
    k.value = ease(t / 2.4); const s = 1 + .2 * k.value, lean = .15 * k.value; // head passes the top edge, feet of the picture stay put
    person.scale.setScalar(s); person.rotation.x = lean; person.position.set(0, base + PH * s / 2 * Math.cos(lean), .5 + 2 * k.value + PH * s / 2 * Math.sin(lean));
    shadow.scale.setScalar(s); shadow.position.set(3 * k.value, base + PH * s / 2 - 3 * k.value, .2);
  };
  pose(0);
  return { g, pose, held, light, tex: v.value };
}

async function boot(source, sw, sh) {
  const stage = $('stage'); stage.style.visibility = 'visible';
  window.__fov = sh > sw ? 69 : 42; // a phone's main camera, long side about 69 degrees
  const load = (u) => new THREE.TextureLoader().loadAsync(u);
  const video = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, preload: 'auto', src: document.createElement('video').canPlayType('video/mp4; codecs="avc1.640028"') ? 'person.mp4' : 'person.webm' });
  if (test) video.src = URL.createObjectURL(await (await fetch(video.src)).blob()); // so every frame can be stepped to
  const [room, print] = await Promise.all([load('room.jpg'), load('print.jpg'), new Promise((r, j) => { video.oncanplay = r; video.onerror = j; video.load(); })]);
  const sc = buildScene(video, room, print);
  const scene = new THREE.Scene(); const anchor = new THREE.Group(); anchor.matrixAutoUpdate = false; anchor.visible = false; anchor.add(sc.g); scene.add(anchor); sc.g.scale.setScalar(1 / W);
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: !!test }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  stage.insertBefore(renderer.domElement, $('hint'));
  const cam = new THREE.PerspectiveCamera();

  const post = new THREE.Matrix4(); let target = null, first = 0, lost = 0, seen = false;
  const ctl = new window.MINDAR.IMAGE.Controller({ inputWidth: sw, inputHeight: sh, filterMinCF: .001, filterBeta: 10, warmupTolerance: 2, missTolerance: 6,
    onUpdate: (d) => {
      if (d.type === 'processDone') { test?.done(); return; }
      if (!d.worldMatrix) { target = null; return; }
      target = new THREE.Matrix4().fromArray(d.worldMatrix).multiply(post);
      if (!seen) { seen = true; first = clock(); lost = 0; $('hint').style.opacity = 0; if (!test) video.play(); }
    } });
  const { dimensions: [[mw, mh]] } = await ctl.addImageTargets('print.mind');
  post.compose(new THREE.Vector3(mw / 2, mh / 2, 0), new THREE.Quaternion(), new THREE.Vector3(mw, mw, mw));
  cam.projectionMatrix.fromArray(ctl.getProjectionMatrix()); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();

  const fit = () => { const s = Math.max(innerWidth / sw, innerHeight / sh);
    for (const el of [source, renderer.domElement]) if (el.style) Object.assign(el.style, { width: sw * s + 'px', height: sh * s + 'px', left: (innerWidth - sw * s) / 2 + 'px', top: (innerHeight - sh * s) / 2 + 'px' });
    renderer.setPixelRatio(1); renderer.setSize(test ? sw : Math.round(sw * s * Math.min(2, devicePixelRatio)), test ? sh : Math.round(sh * s * Math.min(2, devicePixelRatio)), false); };
  fit(); addEventListener('resize', fit);

  // how bright is the room? match the person to it, gently
  const small = Object.assign(document.createElement('canvas'), { width: 8, height: 8 }).getContext('2d', { willReadFrequently: true });
  const meter = () => { small.drawImage(source, 0, 0, 8, 8); const d = small.getImageData(0, 0, 8, 8).data; let a = 0; for (let i = 0; i < d.length; i += 4) a += d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11; return Math.min(1.04, Math.max(.55, .5 + a / 64 / 255 * .72)); };

  // where the card sits when you lower the phone: flat to you, filling most of the width
  const heldPose = () => { const f = cam.projectionMatrix.elements, vis = Math.min(1, (innerWidth / innerHeight) / (sw / sh)), z = f[0] * mw / (2 * .82 * vis);
    return new THREE.Matrix4().compose(new THREE.Vector3(0, -mw * .06, -z), new THREE.Quaternion(), new THREE.Vector3(mw, mw, mw)); };
  const A = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3()], B = A.map((x) => x.clone()), from = new THREE.Matrix4(), show = new THREE.Matrix4();
  let mix = 0, lt = clock(), n = 0;
  const draw = () => { const t = clock(), dt = Math.min(.1, t - lt); lt = t;
    if (seen) {
      if (target) { lost = 0; from.copy(target); } else lost += dt;
      const to = lost > .35 ? 1 : target ? 0 : mix > .5 ? 1 : 0; mix += Math.sign(to - mix) * Math.min(Math.abs(to - mix), dt / .7);
      from.decompose(...A); heldPose().decompose(...B); const e = ease(mix); A[0].lerp(B[0], e); A[1].slerp(B[1], e); A[2].lerp(B[2], e);
      show.compose(...A); anchor.matrix.copy(show); anchor.visible = true; sc.held.value = Math.min(1, Math.max(lost / .15, mix * 6)); sc.pose(t - first - .25);
      if (n++ % 15 === 0) sc.light.value += (meter() - sc.light.value) * (n === 1 ? 1 : .3);
    }
    renderer.render(scene, cam); };
  if (test) test.ready({ draw, video, ctl, get target() { return target; }, get seen() { return seen; }, first: () => first, cam, renderer, tex: sc.tex });
  else renderer.setAnimationLoop(draw);
  ctl.dummyRun(source); ctl.processVideo(source);
}

if (test) boot(test.canvas, test.canvas.width, test.canvas.height);
else $('go').onclick = async () => {
  try {
    const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } } });
    const c = Object.assign(document.createElement('video'), { muted: true, playsInline: true, srcObject: s }); $('stage').prepend(c);
    await new Promise((r) => { c.onloadedmetadata = r; }); await c.play(); c.width = c.videoWidth; c.height = c.videoHeight; $('start').remove(); await boot(c, c.videoWidth, c.videoHeight); window.__live = true;
  } catch (e) { console.error(e); $('start').querySelector('p').textContent = e.name === 'NotAllowedError' ? 'The camera is switched off for this page. Allow it in your browser’s settings, then try again.' : 'That didn’t work on this phone. (' + (e.message || e) + ')'; }
};
