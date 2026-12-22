// The card: paper that turns over, folds into a stand and lets the sender step out.
// Ported from the design source, dottio-screens/walkthrough-site/card/index.html (three.js r188). The drawing, folds and timings are
// kept exactly as designed; the picture of the sender, the words, photos, gift and light all come in from outside
// (ui/stage23.js). Nothing here is a stand-in.
import * as THREE from './vendor3/three.module.js';
import { coloursFor, envTones } from './palette23.js?v=181';

const PAPERS = { flowers: 'ui/img/w/paper-b.jpg', snow: 'ui/img/w/paper-snow-b.jpg' };
export async function loadAssets(occ, giftIcon) {
  const src = PAPERS[coloursFor(occ).paper];
  const [paper, LOGO, GLOGO, GICON] = await Promise.all([src ? img(src) : plainPaper(), img('ui/img/w/logo-wordmark.svg'), img('ui/img/w/logo-wordmark-reverse.svg'), giftIcon ? img(giftIcon) : null,
    document.fonts.load("800 54px 'Bricolage Grotesque'"), document.fonts.load("600 14px 'DM Sans'"), document.fonts.load("400 38px 'Delicious Handrawn'")]);
  return { P: src ? greyPaper(paper) : paper, LOGO, GLOGO, GICON };
}

// ---- sheet layout (px, frame B: window side faces +z, card top at y=0, x -150..150) ----
const W=300,C1=316,D=70,C2=C1+D,C3=C2+60,TILT=28*Math.PI/180,FZ=D-60*Math.sin(TILT),FY=60*Math.cos(TILT),CUF=Math.round(Math.hypot(FZ,FY)),H=C3+CUF,H0=446,TH=2.2,CW=7,CUT=7,R=12,HE=H-CUT;
const S=3; // texture scale
const WINP=new Path2D('M14 26 Q14 14 26 14 H274 Q286 14 286 26 V314 H14 Z');
// ---------- textures ----------
const img=src=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(Object.assign(document.createElement('canvas'),{width:2,height:2}));i.src=src});
// paper with nothing pressed into it: only soft fibres, at two sizes
function plainPaper(){const w=600,h=892,cv=document.createElement('canvas');cv.width=w;cv.height=h;const c=cv.getContext('2d');c.fillStyle='#eeeeee';c.fillRect(0,0,w,h);
 for(const [n,a] of [[90,.05],[260,.045],[600,.05]]){const m=Math.round(n*h/w),t=document.createElement('canvas');t.width=n;t.height=m;const g=t.getContext('2d'),d=g.createImageData(n,m);let r=n;for(let i=0;i<d.data.length;i+=4){r=(r*16807)%2147483647;const v=(r/2147483647)*255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}g.putImageData(d,0,0);c.globalAlpha=a;c.imageSmoothingQuality='high';c.drawImage(t,0,0,w,h)}
 c.globalAlpha=1;return cv}
function outline(c){ // card outline: rounded top corners, die-cut smile bottom
 c.beginPath();c.moveTo(0,R);c.quadraticCurveTo(0,0,R,0);c.lineTo(W-R,0);c.quadraticCurveTo(W,0,W,R);
 c.lineTo(W,HE-10);c.quadraticCurveTo(W,HE,W-10,HE+.5);c.quadraticCurveTo(W/2,HE+2*CUT,10,HE+.5);c.quadraticCurveTo(0,HE,0,HE-10);c.closePath()}
let GRN=null;function grain(c,a){if(!GRN){GRN=document.createElement('canvas');GRN.width=GRN.height=256;const g=GRN.getContext('2d'),d=g.createImageData(256,256);for(let i=0;i<d.data.length;i+=4){const v=128+(Math.random()-.5)*255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}g.putImageData(d,0,0)}
 c.save();c.globalCompositeOperation='overlay';c.globalAlpha=a;c.fillStyle=c.createPattern(GRN,'repeat');c.fillRect(0,0,W,H);c.restore()}
function normalFromPaper(P){const w=W*S,h=H*S,cv=document.createElement('canvas');cv.width=w;cv.height=h;const c=cv.getContext('2d');paperOn(c,P,w,H0*S);
 const src=c.getImageData(0,0,w,h).data,out=c.createImageData(w,h),o=out.data,L=new Float32Array(w*h);for(let i=0;i<w*h;i++)L[i]=(src[i*4]+src[i*4+1]+src[i*4+2])/765;
 for(let y=0;y<h;y++){const yu=Math.max(0,y-1)*w,yd=Math.min(h-1,y+1)*w,yy=y*w;for(let x=0;x<w;x++){const dx=(L[yy+Math.min(w-1,x+1)]-L[yy+Math.max(0,x-1)])*4,dy=(L[yd+x]-L[yu+x])*4,n=1/Math.sqrt(dx*dx+dy*dy+1),i=(yy+x)*4;o[i]=(-dx*n*.5+.5)*255;o[i+1]=(dy*n*.5+.5)*255;o[i+2]=(n*.5+.5)*255;o[i+3]=255}}
 c.putImageData(out,0,0);return cv}
const paperOn=(c,P,w,h)=>{c.drawImage(P,0,0,w,h);c.drawImage(P,0,h,w,h)};
function paperBase(c,O,P){c.save();
 const g=c.createRadialGradient(W*.18,H0*.05,0,W*.18,H0*.05,H0*1.05);g.addColorStop(0,O.hi);g.addColorStop(.55,O.bg);g.addColorStop(1,O.deep);
 c.fillStyle=g;c.fillRect(0,0,W,H);c.globalCompositeOperation='multiply';c.globalAlpha=.3;paperOn(c,P,W,H0);c.globalAlpha=1;c.globalCompositeOperation='source-over';
 for(const [y,a] of [[C1,.035]]){const sg=c.createLinearGradient(0,y-16,0,y+16);sg.addColorStop(0,'rgba(43,26,58,0)');sg.addColorStop(.5,'rgba(43,26,58,'+a+')');sg.addColorStop(1,'rgba(43,26,58,0)');c.fillStyle=sg;c.fillRect(0,y-16,W,32)}
 grain(c,.03);
 for(const y of [C1,C2,C3]){c.fillStyle='rgba(255,255,255,.07)';c.fillRect(0,y+.5,W,.6)}
 c.restore()}
const FAINT=.85;const mixC2=(a,b,k)=>'#'+[1,3,5].map(i=>{const x=parseInt(a.slice(i,i+2),16),y=parseInt(b.slice(i,i+2),16);return Math.round(x+(y-x)*k).toString(16).padStart(2,'0')}).join('');const mixC=(a,b,k)=>{const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),x=p(a),y=p(b);return'rgb('+x.map((v,i)=>Math.round(v+(y[i]-v)*k))+')'};
function backTex(O,P){const T=mixC2(O.deep,O.deeper,.42);O={...O,hi:mixC(O.hi,O.deep,FAINT),bg:mixC(O.bg,T,FAINT),deep:mixC(O.deep,T,FAINT)};const cv=document.createElement('canvas');cv.width=W*S;cv.height=H*S;const c=cv.getContext('2d');c.scale(S,S);paperBase(c,O,P);return cv}
function maskTex(hole){const cv=document.createElement('canvas');cv.width=W*S;cv.height=H*S;const c=cv.getContext('2d');c.fillStyle='#000';c.fillRect(0,0,W*S,H*S);c.scale(S,S);c.fillStyle='#fff';outline(c);c.fill();if(hole){c.fillStyle='#000';c.fill(WINP)}return cv}
function sweepTex(O,P){ // the little studio wall behind the sender: the card's own deep tone, paper grain, a soft pool of light
 const cv=document.createElement('canvas');cv.width=W*2;cv.height=H*2;const c=cv.getContext('2d');c.scale(2,2);c.fillStyle=O.deep;c.fillRect(0,0,W,H);
 const g=c.createRadialGradient(118,120,10,150,170,230);g.addColorStop(0,O.pool);g.addColorStop(.55,O.deep);g.addColorStop(1,O.deeper);c.fillStyle=g;c.fillRect(0,0,W,H);
 c.globalCompositeOperation='multiply';c.globalAlpha=.22;paperOn(c,P,W,H0);c.globalAlpha=1;c.globalCompositeOperation='source-over';grain(c,.025);return cv}
function frontTex(O,P,LOGO){const cv=document.createElement('canvas');cv.width=W*S;cv.height=H*S;const c=cv.getContext('2d');c.scale(S,S);
 paperBase(c,O,P);
 c.fillStyle='#2B1A3A';c.textBaseline='alphabetic';
 const words=(O.n?O.o+', '+O.n:O.o).split(/\s+/);let fs=Math.min(54,218/(.92*words.length+.01)); // long names shrink to fit
 const setF=()=>{c.font=`800 ${fs}px 'Bricolage Grotesque'`;if('letterSpacing' in c)c.letterSpacing=-.0445*fs+'px'};setF();
 const wid=Math.max(...words.map(w=>c.measureText(w+'.').width));if(wid>246){fs*=246/wid;setF()}let y=30+.926*fs;words.forEach((w,i)=>{c.fillText(w,28,y);if(i==words.length-1){const m=c.measureText(w).width;c.fillStyle='#F2475F';c.fillText('.',28+m,y);c.fillStyle='#2B1A3A'}y+=.92*fs});
 c.drawImage(LOGO,W-22-17.5*3004/930,C1-22-17.5,17.5*3004/930,17.5);
 return cv}
// ---------- the folded sheet ----------
const ss=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
function pathAt(th1,th2,th3){ // centreline samples every px
 const N=H;const P=new Float32Array((N+1)*2),Nn=new Float32Array((N+1)*2),PH=new Float32Array(N+1);
 let y=0,z=0;for(let s=0;s<=N;s++){const ph=th1*ss((s-(C1-CW/2))/CW)+th2*ss((s-(C2-CW/2))/CW)+th3*ss((s-(C3-CW/2))/CW);PH[s]=ph;
  P[s*2]=y;P[s*2+1]=z;Nn[s*2]=Math.sin(ph);Nn[s*2+1]=Math.cos(ph);y+=-Math.cos(ph);z+=Math.sin(ph)}
 return {P,Nn,PH}}
const ROWS=[];for(let s=0;s<=H;s+=(s>=C1-8&&s<=C1+8)||(s>=C2-8&&s<=C2+8)||(s>=C3-8&&s<=C3+8)?1:4)ROWS.push(s);if(ROWS[ROWS.length-1]!==H)ROWS.push(H);
const COLS=20,BOW=7;
const bowAt=(s,u)=>ss((s-C2)/22)*(1-Math.pow(2*u-1,2))*BOW;
function surfGeo(side){
 const g=new THREE.BufferGeometry(),n=ROWS.length,q=COLS+1,pos=new Float32Array(n*q*3),uv=new Float32Array(n*q*2),idx=[];
 ROWS.forEach((s,i)=>{for(let k=0;k<q;k++){const u=k/COLS;uv[(i*q+k)*2]=side>0?u:1-u;uv[(i*q+k)*2+1]=1-s/H}});
 for(let i=0;i<n-1;i++)for(let k=0;k<COLS;k++){const a=i*q+k,b=a+1,c=a+q,d=c+1;if(side>0)idx.push(a,c,b,b,c,d);else idx.push(a,b,c,b,d,c)}
 g.setIndex(idx);g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));return g}
// cut edges: both sides, and the die-cut top of the stand
function edgeGeo(){const g=new THREE.BufferGeometry(),n=ROWS.length,m=41,pos=new Float32Array((n*4+m*2)*3),idx=[];
 for(const k of [0,1])for(let i=0;i<n-1;i++){if(ROWS[i]<R||ROWS[i+1]>HE-8)continue;const o=k*n*2,a=o+i*2,b=a+1,c=a+2,d=a+3;if(k)idx.push(a,c,b,b,c,d);else idx.push(a,b,c,b,d,c)}
 for(let i=0;i<m-1;i++){const a=n*4+i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}
 g.setIndex(idx);g.setAttribute('position',new THREE.BufferAttribute(pos,3));return g}
function updSheet(sh,th1,th2,th3=0){const {P,Nn}=pathAt(th1,th2,th3);sh.P=P;sh.Nn=Nn;const q=COLS+1,bk=Math.min(1,th2/(Math.PI/2));
 const at=(s,u,off)=>{const i=Math.min(H-1,Math.floor(s)),f=s-i,bw=bowAt(s,u)*bk,b=off,y=P[i*2]+(P[i*2+2]-P[i*2])*f,z=P[i*2+1]+(P[i*2+3]-P[i*2+1])*f;return [(u-.5)*W,y+Nn[i*2]*b,z+Nn[i*2+1]*b+bw]};
 for(const [geo,side] of [[sh.back.geometry,1],[sh.front.geometry,-1]]){const a=geo.attributes.position.array;
  ROWS.forEach((s,i)=>{for(let k=0;k<q;k++)a.set(at(s,k/COLS,side*TH/2),(i*q+k)*3)});
  geo.attributes.position.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere()}
 const e=sh.edge.geometry,ea=e.attributes.position.array,n=ROWS.length;
 for(const k of [0,1])ROWS.forEach((s,i)=>{for(let j=0;j<2;j++)ea.set(at(s,k,(j?1:-1)*TH/2),(k*n*2+i*2+j)*3)});
 for(let i=0;i<41;i++){const t=i/40,x=10+(W-20)*t,s=HE+4*CUT*t*(1-t)-.5;for(let j=0;j<2;j++)ea.set(at(s,x/W,(j?1:-1)*TH/2),(n*4+i*2+j)*3)}
 e.attributes.position.needsUpdate=true;e.computeVertexNormals();e.computeBoundingSphere()}
// ---------- the window: a real opening, with a little curved studio wall behind it ----------
const WOUT=(()=>{const o=[],q=(a,b,c,n)=>{for(let i=0;i<n;i++){const t=i/n,m=1-t;o.push([m*m*a[0]+2*m*t*b[0]+t*t*c[0],m*m*a[1]+2*m*t*b[1]+t*t*c[1]])}},l=(a,b,n)=>{for(let i=0;i<n;i++)o.push([a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n])};
 q([14,26],[14,14],[26,14],8);l([26,14],[274,14],24);q([274,14],[286,14],[286,26],8);l([286,26],[286,314],24);l([286,314],[14,314],36);l([14,314],[14,26],24);return o})();
function lipGeo(d){const n=WOUT.length,pos=[],idx=[];WOUT.forEach(([x,y])=>{const l=Math.hypot(x-150,y-165),q=1+1.8/l,X=(x-150)*q,Y=Math.min(314,165+(y-165)*q);pos.push(X,-Y,-TH/2-.6,X,-Y,-d-2)});for(let i=0;i<n;i++){const a=i*2,b=((i+1)%n)*2;idx.push(a,b,a+1,b,b+1,a+1)}
 const g=new THREE.BufferGeometry();g.setIndex(idx);g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.computeVertexNormals();return g}
const WDEP=96,COVE=64;
function sweepGeo(){const n=WOUT.length,m=30,cx=150,cy=165,pos=[],uv=[],idx=[];
 for(let j=0;j<=m;j++){const t=j/m,d=t<.6?COVE*(1-Math.cos(t/.6*Math.PI/2)):COVE+(136-COVE)*(t-.6)/.4; // inset from the edge
  const u=Math.min(1,d/COVE),z=-Math.sqrt(1-(1-u)*(1-u));
  for(let i=0;i<n;i++){const [x,y]=WOUT[i],ex=x-cx,ey=y-cy,k=(1-d/136)*(1.015+.02*Math.max(0,1-j/2)),th=Math.atan2(ey/151,ex/136),w=ss(Math.min(1,d/COVE*1.15))*.92,sq=Math.pow(Math.pow(Math.abs(Math.cos(th)),2.6)+Math.pow(Math.abs(Math.sin(th)),2.6),-1/2.6);const X=cx+k*(ex*(1-w)+136*sq*Math.cos(th)*w),Y=Math.min(313.5,cy+k*(ey*(1-w)+151*sq*Math.sin(th)*w));pos.push(X-150,-Y,z);uv.push(X/W,1-Y/H)}}
 for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n,c=a+n,d=b+n;idx.push(a,c,b,b,c,d)}
 const g=new THREE.BufferGeometry();g.setIndex(idx);g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();const nn=g.attributes.normal,pp=g.attributes.position,c3=v=>Math.sign(v)*Math.pow(Math.abs(v),3);
 for(let i=0;i<nn.count;i++){const dx=c3(pp.getX(i)/136),dy=c3((pp.getY(i)+cy)/151),r=Math.min(1,Math.pow(Math.pow(Math.abs(dx),1.33)+Math.pow(Math.abs(dy),1.33),.25)),l=Math.hypot(dx,dy)||1,w=.85*Math.pow(ss((r-.35)/.65),1.4);const v=new THREE.Vector3(-dx/l*w,-dy/l*w,1).normalize();nn.setXYZ(i,v.x,v.y,v.z*WDEP)}return g}
// soft area-light shadows: the sender's own outline, blurred more the further it falls
const SHU=()=>({uSoft1:{value:null},uSoft2:{value:null},uL:{value:new THREE.Vector3(-.36,.44,1)},uPB:{value:new THREE.Vector4()},uPZ:{value:0},uOn:{value:1},uDep:{value:0},uTn:{value:new THREE.Vector3(.56,.30,.42)}});
function softShade(mat,U,zs,frame){mat.onBeforeCompile=sd=>{Object.assign(sd.uniforms,U);sd.uniforms.uZS=zs;
 sd.vertexShader=sd.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vB;uniform float uZS;').replace('#include <begin_vertex>','#include <begin_vertex>\nvB=vec3(position.xy,position.z*uZS);');
 sd.fragmentShader=sd.fragmentShader.replace('#include <common>',`#include <common>
  varying vec3 vB;uniform sampler2D uSoft1,uSoft2;uniform vec3 uL;uniform vec4 uPB;uniform float uPZ,uOn,uDep;uniform vec3 uTn;
  float sil(vec2 q,float d){vec2 u=(q-uPB.xy)/uPB.zw;float m=smoothstep(-.12,.02,u.x)*(1.-smoothstep(.98,1.12,u.x))*(1.-smoothstep(1.,1.08,u.y));u.y=max(u.y,.03);return m*mix(texture2D(uSoft1,u).r,texture2D(uSoft2,u).r,d);}
  float sdW(vec2 p){vec2 d=abs(p-vec2(0.,-165.))-vec2(136.-12.,151.-12.);return length(max(d,0.))+min(max(d.x,d.y),0.)-12.;}`)
 .replace('#include <opaque_fragment>',`{float t=uPZ-vB.z;float k=0.;if(t>0.){vec2 q=vB.xy+uL.xy*t;float d=clamp(t/110.,0.,1.);k=sil(q,smoothstep(.1,.75,d))*mix(.70,.72,d);k+=.12*sil(vB.xy,1.)*exp(-t/90.);}
  ${frame?'float dz=max(0.,-vB.z);float pw=10.+dz*.62;k=1.-(1.-k)*(1.-.07*smoothstep(-pw,pw*.55,sdW(vB.xy+uL.xy*dz*.8))*clamp(dz/40.,0.,1.));':''}
  outgoingLight*=mix(vec3(1.),uTn,clamp(k,0.,1.)*uOn);}
  #include <opaque_fragment>`)};mat.customProgramCacheKey=()=>'ss'+(frame?1:0)}
// frame on the sheet at arc length s (for things glued to it)
function frameAt(sh,s,off){const y=sh.P[s*2],z=sh.P[s*2+1],ny=sh.Nn[s*2],nz=sh.Nn[s*2+1];const ph=Math.atan2(ny,nz);
 return {pos:new THREE.Vector3(0,y+ny*off,z+nz*off),ph}}

// ---------- scene ----------
function greyPaper(P){const cv=document.createElement('canvas');cv.width=P.width;cv.height=P.height;const c=cv.getContext('2d');c.drawImage(P,0,0);const d=c.getImageData(0,0,cv.width,cv.height),a=d.data;for(let i=0;i<a.length;i+=4){const l=Math.min(255,(a[i]*.3+a[i+1]*.59+a[i+2]*.11)*1.03);a[i]=a[i+1]=a[i+2]=l}c.putImageData(d,0,0);return cv}
// a soft white shape without canvas filters (iPhones may not have them): the shape is drawn off the side and only its own shadow lands
// in the picture. A shadow of 2 x r is the same blur as filter: blur(r)
const OFF=4000;function blurred(g,r,draw){g.save();g.fillStyle='#fff';g.shadowColor='#fff';g.shadowBlur=r*2;g.shadowOffsetX=OFF;draw();g.restore()}
function makeStage(canvas){
 const ren=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
 ren.outputColorSpace=THREE.SRGBColorSpace;
 ren.localClippingEnabled=true;ren.shadowMap.enabled=true;ren.shadowMap.type=THREE.PCFShadowMap;
 const scene=new THREE.Scene(),warm={value:new THREE.Color(1,1,1)};
 const cam=new THREE.PerspectiveCamera(2*Math.atan(422/1150)*180/Math.PI,390/844,10,4000);cam.position.set(0,0,1150);
 // one generic studio light, fixed to the phone (never the room)
 const hemi=new THREE.HemisphereLight(0xffffff,0xF8F4F5,1.95);scene.add(hemi);
 const key=new THREE.DirectionalLight(0xFFF6EE,1.85);key.position.set(-470,600,760);key.castShadow=true;
 key.shadow.mapSize.set(2048,2048);const sc=key.shadow.camera;sc.left=-420;sc.right=420;sc.top=420;sc.bottom=-420;sc.near=200;sc.far=2400;key.shadow.bias=-.0006;key.shadow.normalBias=.4;key.shadow.radius=20;key.shadow.intensity=.26;key.shadow.blurSamples=16;
 scene.add(key);scene.add(key.target);
 const fill=new THREE.DirectionalLight(0xF4EEFF,.35);fill.position.set(500,-80,600);scene.add(fill);
 const rig=new THREE.Group();scene.add(rig);           // whole card: tilt + arrival
 const B=new THREE.Group();rig.add(B);                  // frame B (window side +z)
 B.position.y=158;
 const shc=document.createElement('canvas');shc.width=230;shc.height=236;{const g=shc.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,230,236);blurred(g,15,()=>g.fillRect(40-OFF,40,150,158))}
 const air=new THREE.Mesh(new THREE.PlaneGeometry(460,472),new THREE.MeshBasicMaterial({color:0x1d1022,alphaMap:new THREE.CanvasTexture(shc),transparent:true,depthWrite:false,opacity:.3}));air.renderOrder=-5;scene.add(air);
 const lc=document.createElement('canvas');lc.width=256;lc.height=128;{const g=lc.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,256,128);g.setTransform(1,0,0,.5,0,0);const q=g.createRadialGradient(128,128,0,128,128,126);q.addColorStop(0,'#fff');q.addColorStop(.35,'#a8a8a8');q.addColorStop(.7,'#2c2c2c');q.addColorStop(1,'#000');g.fillStyle=q;g.fillRect(0,0,256,256)}
 const low=new THREE.Mesh(new THREE.PlaneGeometry(520,190),new THREE.MeshBasicMaterial({color:0x140a16,alphaMap:new THREE.CanvasTexture(lc),transparent:true,depthWrite:false,opacity:0}));low.renderOrder=-6;scene.add(low);
 return {ren,scene,cam,rig,B,hemi,key,fill,air,low,warm,clipP:new THREE.Plane(new THREE.Vector3(0,1,0),1e6),clipG:new THREE.Plane(new THREE.Vector3(0,1,0),1e6)}}

// two sizes of blur of the live outline, made on the GPU each frame: they give the volume and the shadows
function makeBlur(ren,src){const w=112,h=134,rt=()=>new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,depthBuffer:false,generateMipmaps:false});const a=rt(),b=rt(),t=rt();
 const sc=new THREE.Scene(),cm=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
 const m=new THREE.ShaderMaterial({uniforms:{s:{value:null},d:{value:new THREE.Vector2()},g:{value:1},al:{value:1}},depthTest:false,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:'varying vec2 v;uniform sampler2D s;uniform vec2 d;uniform float g,al;void main(){float o=0.,n=0.;for(int i=-12;i<=12;i++){float f=float(i)/12.*2.4;float w=exp(-f*f*.5);vec2 u=v+d*f*g;vec4 c=texture2D(s,vec2(u.x,max(u.y,.012)));float k=(u.x<0.||u.x>1.||u.y>1.)?0.:1.;o+=w*k*(al>.5?c.a:c.r);n+=w;}gl_FragColor=vec4(o/n);}'});
 sc.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),m));
 const pass=(i,o,dx,dy,g,al)=>{m.uniforms.s.value=i;m.uniforms.d.value.set(dx/w,dy/h);m.uniforms.g.value=g;m.uniforms.al.value=al;ren.setRenderTarget(o);ren.render(sc,cm)};
 return {a,b,run(){const as=ren.shadowMap.autoUpdate;ren.shadowMap.autoUpdate=false;pass(src,t,1,0,2.6,1);pass(t.texture,a,0,1,2.6,0);pass(a.texture,t,1,0,7.5,0);pass(t.texture,b,0,1,7.5,0);ren.setRenderTarget(null);ren.shadowMap.autoUpdate=as}}}
function personMat(O,sh,st_){return new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{dm:{value:1},wm:st_.warm,b1:{value:new THREE.Vector4()},b2:{value:new THREE.Vector4()},bk:{value:new THREE.Vector4()},m:{value:sh.pT},s1:{value:sh.blur.a.texture},s2:{value:sh.blur.b.texture},amp:{value:0},on:{value:0},topv:{value:.8},sz:{value:new THREE.Vector2(306,367)},kd:{value:new THREE.Vector3(-.5,.6,.7)},bounce:{value:new THREE.Color(O.deep)},wall:{value:new THREE.Color(O.pool)}},
 vertexShader:`varying vec2 v;uniform sampler2D s1,s2;uniform float amp;float hh(vec2 u){return smoothstep(.42,1.,.35*texture2D(s1,u).r+.65*texture2D(s2,u).r);}
  void main(){v=uv;vec3 p=position;p.z+=amp*hh(uv)*smoothstep(.02,.36,uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
 fragmentShader:`varying vec2 v;uniform sampler2D m,s1,s2;uniform float amp,on,topv,dm;uniform vec2 sz;uniform vec3 kd,bounce,wall,wm;uniform vec4 b1,b2,bk;
  float bx(vec2 p,vec4 b,float r,float s){float c=cos(r),n=sin(r);p-=b.xy;p=vec2(c*p.x+n*p.y,c*p.y-n*p.x);vec2 d=abs(p)-b.zw;return 1.-smoothstep(-s,s,length(max(d,0.))+min(max(d.x,d.y),0.));}
  float hh(vec2 u){return smoothstep(.42,1.,.35*texture2D(s1,u).r+.65*texture2D(s2,u).r);}
  void main(){vec4 c=texture2D(m,v);float a=smoothstep(.34,.97,c.a);if(a<.004)discard;
   vec2 px=vec2(1./560.,1./672.);vec3 b=(texture2D(m,v+px*vec2(1.6,0.)).rgb+texture2D(m,v-px*vec2(1.6,0.)).rgb+texture2D(m,v+px*vec2(0.,1.6)).rgb+texture2D(m,v-px*vec2(0.,1.6)).rgb)*.25;
   vec3 col=max(vec3(0.),c.rgb+(c.rgb-b)*.55*smoothstep(.8,1.,c.a));
   vec2 e=vec2(.018,.015);vec2 g=vec2(hh(v+vec2(e.x,0.))-hh(v-vec2(e.x,0.)),hh(v+vec2(0.,e.y))-hh(v-vec2(0.,e.y)))/(2.*e)/sz;
   vec3 n=normalize(vec3(-g*46.,1.));vec3 L=normalize(kd);float nl=dot(n,L)-L.z;            // 0 on a flat facing surface, so footage keeps its own look
   float inC=1.-smoothstep(topv-.05,topv,v.y);float h=hh(v),rimw=1.-smoothstep(.0,.55,h);
   vec3 lit=col*(1.+on*clamp(nl,-.6,.6)*.62);
   lit=mix(lit,lit*(bounce*1.25+.12),on*inC*.30*rimw*(1.-smoothstep(-.5,.15,nl)));                    // card colour bounces onto the shaded side
   lit+=on*vec3(1.,.95,.88)*(.05+col*.5)*rimw*smoothstep(.12,.6,nl)*.30;                     // light catches the lit side
   lit=mix(lit,wall*.9,on*inC*.16*(1.-smoothstep(.45,.98,texture2D(s1,v).r)));                       // the wall's light wraps the very edge
   float foot=smoothstep(.0,.20,v.y);lit*=mix(vec3(1.),mix(vec3(.82,.72,.76),vec3(1.),foot),on);  // settles into the pocket
   vec2 pp=(v-.5)*sz;float sd=1.-(1.-bk.x*bx(pp,b1,bk.z,13.))*(1.-bk.y*bx(pp,b2,bk.w,20.));lit*=mix(vec3(1.),vec3(.50,.42,.50),sd);
   lit*=dm*wm;gl_FragColor=vec4(lit,a);
   #include <colorspace_fragment>
  }`})}
// the treat: a real little envelope in a deeper shade of the card's own colour, with a lining, a pocket and a flap that opens
function giftTex(LOGO,ICON,gift,plain){const w=310,h=188,k=3,cv=document.createElement('canvas');cv.width=w*k;cv.height=h*k;const c=cv.getContext('2d');c.scale(k,k);
 c.beginPath();c.roundRect(0,0,w,h,16);c.clip();let g=c.createLinearGradient(40,-20,250,200);g.addColorStop(0,'#3A2250');g.addColorStop(.6,'#2B1A3A');g.addColorStop(1,'#261634');c.fillStyle=g;c.fillRect(0,0,w,h);
 g=c.createRadialGradient(w*.9,h*.06,0,w*.9,h*.06,w*.5);g.addColorStop(0,'rgba(242,71,95,.38)');g.addColorStop(1,'rgba(242,71,95,0)');c.fillStyle=g;c.fillRect(0,0,w,h);
 c.drawImage(LOGO,22,20,22*3004/930,22);c.fillStyle='#FFFCF8';c.beginPath();c.arc(w-20-33.5,18+33.5,33.5,0,7);c.fill();c.drawImage(ICON,w-20-56,18+11,45,45);
 c.fillStyle='#fff';c.font="800 50px 'Bricolage Grotesque'";if(!plain)c.fillText(gift.amt,21,h-42);c.fillStyle='#F4EEF8';c.font="600 14px 'DM Sans'";if(!plain)c.fillText(gift.line,22,h-22);return cv}
function makeEnv(NM,tex,O,gtex,P){const G=new THREE.Group(),w=124,h=81,T=envTones(O),mt=c=>new THREE.MeshStandardMaterial({color:c,roughness:.8,side:THREE.DoubleSide});
 const rr=(x0,y0,x1,y1,r)=>{const s=new THREE.Shape();s.moveTo(x0+r,y0);s.lineTo(x1-r,y0);s.quadraticCurveTo(x1,y0,x1,y0+r);s.lineTo(x1,y1-r);s.quadraticCurveTo(x1,y1,x1-r,y1);s.lineTo(x0+r,y1);s.quadraticCurveTo(x0,y1,x0,y1-r);s.lineTo(x0,y0+r);s.quadraticCurveTo(x0,y0,x0+r,y0);return s};
 const uvs=g=>{const p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)/w+.5,p.getY(i)/h+.5);return g};
 const body=new THREE.Mesh(new THREE.ExtrudeGeometry(rr(-w/2,-h/2,w/2,h/2-1.3,4),{depth:2.4,bevelEnabled:true,bevelSize:.9,bevelThickness:.9,bevelSegments:3,curveSegments:8}),mt(T.body));body.position.z=-4;
 // the lining runs right to the edge, so there is no dark rim around it
 const lcv=document.createElement('canvas');lcv.width=w*6;lcv.height=h*6;{const q=lcv.getContext('2d');q.fillStyle=O.hi;q.fillRect(0,0,lcv.width,lcv.height);q.globalCompositeOperation='multiply';q.globalAlpha=.22;q.drawImage(P,0,P.height*.1,P.width*.8,P.width*.8*h/w,0,0,lcv.width,lcv.height)}
 const lm=new THREE.MeshStandardMaterial({map:tex(lcv),roughness:.85,side:THREE.DoubleSide});lm.normalMap=NM;lm.normalScale=new THREE.Vector2(1.5,1.5);
 const ls=new THREE.Shape();ls.moveTo(-w/2+.6,h/2+1.4);ls.lineTo(w/2-.6,h/2+1.4);ls.lineTo(w/2-.6,h/2-4);ls.lineTo(12,-14);ls.lineTo(-12,-14);ls.lineTo(-w/2+.6,h/2-4);ls.closePath();const lining=new THREE.Mesh(uvs(new THREE.ShapeGeometry(ls)),lm);lining.position.set(0,0,-.4);G.lining=lining;G.li=null;
 const cv=document.createElement('canvas');cv.width=w*6;cv.height=h*6;const c=cv.getContext('2d');c.scale(6,6);const P2=(d,f)=>{c.fillStyle=f;c.fill(new Path2D(d))};
 const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,T.side);g.addColorStop(1,T.face);c.fillStyle=g;c.fillRect(0,0,w,h);
 c.shadowColor='rgba(60,15,45,.34)';c.shadowBlur=40;c.shadowOffsetY=-4;P2(`M-2 ${h+2} L${w/2-7} ${h*.56} Q${w/2} ${h*.51} ${w/2+7} ${h*.56} L${w+2} ${h+2} Z`,T.face);c.shadowColor='transparent';
 c.strokeStyle='rgba(255,255,255,.16)';c.lineWidth=.45;c.stroke(new Path2D(`M0 ${h-.2} L${w/2-7} ${h*.56} Q${w/2} ${h*.51} ${w/2+7} ${h*.56} L${w} ${h-.2}`));
 // the front pocket: open at the top in a V, so the treat can slide out of it
 const X=w/2-.6,Y=h/2-.6,ps=new THREE.Shape();ps.moveTo(-X,Y);ps.lineTo(-8,Y-h*.50);ps.quadraticCurveTo(0,Y-h*.55,8,Y-h*.50);ps.lineTo(X,Y);ps.lineTo(X,-Y+4);ps.quadraticCurveTo(X,-Y,X-4,-Y);ps.lineTo(-X+4,-Y);ps.quadraticCurveTo(-X,-Y,-X,-Y+4);ps.closePath();
 const face=new THREE.Mesh(uvs(new THREE.ShapeGeometry(ps,10)),new THREE.MeshStandardMaterial({map:tex(cv),roughness:.8,side:THREE.DoubleSide,normalMap:NM,normalScale:new THREE.Vector2(.35,.35)}));face.position.z=1.3;
 const fs=new THREE.Shape();fs.moveTo(-w/2+1,0);fs.lineTo(-7,-h*.60);fs.quadraticCurveTo(0,-h*.66,7,-h*.60);fs.lineTo(w/2-1,0);fs.closePath();
 const flap=new THREE.Group();flap.position.set(0,h/2-.4,1.7);G.flap=flap;
 const fo=new THREE.Mesh(new THREE.ExtrudeGeometry(fs,{depth:.7,bevelEnabled:true,bevelSize:.35,bevelThickness:.35,bevelSegments:2,curveSegments:10}),mt(T.flap));
 const li=new THREE.Mesh(uvs(new THREE.ShapeGeometry(fs,10)),Object.assign(lm.clone(),{side:THREE.BackSide})); // the lining only shows on the inside, never as a line round the closed flap
 {const u=li.geometry.attributes.uv;for(let i=0;i<u.count;i++)u.setY(i,u.getY(i)+.3)}li.position.set(0,0,-.62);G.li=li;flap.add(fo,li);fo.castShadow=true;fo.receiveShadow=true;li.receiveShadow=true;
 const gift=new THREE.Mesh(new THREE.PlaneGeometry(112,112*188/310),new THREE.MeshStandardMaterial({map:gtex,transparent:true,alphaTest:.4,roughness:.55,side:THREE.DoubleSide}));gift.position.set(0,-2,.5);gift.castShadow=true;G.gift=gift;
 for(const m of [body,lining,gift,face]){m.castShadow=m===body||m===gift;m.receiveShadow=m!==face;G.add(m)}G.add(flap);const es=softCard(w-2,h-2,9);es.position.set(4,-6,-9);G.add(es);G.sd=es;return G}

// instant prints: up to four photos with the sender's own words underneath
const PW=84,PH=102;
function printTex(ph,i){const k=9,cv=document.createElement('canvas');cv.width=PW*k;cv.height=PH*k;const c=cv.getContext('2d');c.scale(k,k);c.beginPath();c.roundRect(0,0,PW,PH,1.6);c.clip();
 const g=c.createLinearGradient(0,0,PW,PH);g.addColorStop(0,'#FBF8F1');g.addColorStop(1,'#F3EEE4');c.fillStyle=g;c.fillRect(0,0,PW,PH);
 c.drawImage(ph.c,5,6,74,74);
 // faded blacks and a warm cast, like a print that has lived in a drawer
 c.globalCompositeOperation='lighten';c.fillStyle='#231F2B';c.fillRect(5,6,74,74);c.globalCompositeOperation='soft-light';c.fillStyle='rgba(255,214,160,.28)';c.fillRect(5,6,74,74);c.globalCompositeOperation='source-over';
 c.strokeStyle='rgba(60,45,40,.22)';c.lineWidth=.35;c.strokeRect(5,6,74,74);
 c.save();c.translate(PW/2,93.2);c.rotate([-.02,.012,-.012,.018][i]);c.fillStyle='#2F2B45';c.textAlign='center';let f=11.5;do{c.font=`400 ${f}px 'Delicious Handrawn'`;f-=.25}while(c.measureText(ph.cap||'').width>75&&f>4);c.fillText(ph.cap||'',0,0);c.restore();return cv}
const SHT={};
function softCard(w,h,blur){const k=w+'x'+h;if(!SHT[k]){const m=blur*2,c=document.createElement('canvas'),q=2;c.width=(w+m*2)*q;c.height=(h+m*2)*q;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,c.width,c.height);blurred(g,blur*q*.55,()=>{g.beginPath();g.roundRect(m*q-OFF,m*q,w*q,h*q,4*q);g.fill()});SHT[k]=new THREE.CanvasTexture(c)}
 return new THREE.Mesh(new THREE.PlaneGeometry(w+blur*4,h+blur*4),new THREE.MeshBasicMaterial({color:0x2a1020,alphaMap:SHT[k],transparent:true,depthWrite:false,opacity:0}))}
function makePrint(ph,i,tex){const G=new THREE.Group(),bend=(g,o)=>{const p=g.attributes.position;for(let k=0;k<p.count;k++){const x=p.getX(k)/42,y=p.getY(k)/51;p.setZ(k,o+1.5*x*x+1.1*y*y*(y>0?1:.4))}g.computeVertexNormals();return g};
 const front=new THREE.Mesh(bend(new THREE.PlaneGeometry(PW,PH,10,12),0),new THREE.MeshStandardMaterial({map:tex(printTex(ph,i)),alphaTest:.05,transparent:true,roughness:.42}));
 const back=new THREE.Mesh(bend(new THREE.PlaneGeometry(PW-.4,PH-.4,10,12),-.5),new THREE.MeshStandardMaterial({color:'#E4DED2',roughness:.85,side:THREE.BackSide,transparent:true}));
 const fg=new THREE.PlaneGeometry(74,74,10,12);fg.translate(0,8,0);const fog=new THREE.Mesh(bend(fg,.35),new THREE.MeshBasicMaterial({color:'#D9CDB8',transparent:true,depthWrite:false}));
 front.castShadow=front.receiveShadow=true;const sd=softCard(PW-2,PH-2,4);sd.position.set(1.1,-1.3,-1.3);sd.material.opacity=.34;G.add(sd,back,front,fog);G.front=front;G.fog=fog;front.userData.i=i;return G}

async function build(st,O,o,A){
 const {P,LOGO,GLOGO,GICON}=A;
 const B=st.B;
 const tex=cv=>{const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};
 const NM=(()=>{const t=new THREE.CanvasTexture(normalFromPaper(P));t.anisotropy=8;return t})();
 const amap=h=>{const t=new THREE.CanvasTexture(maskTex(h));t.anisotropy=8;return t};
 const paperMat=(cv,h)=>new THREE.MeshStandardMaterial({map:tex(cv),alphaMap:amap(h),alphaTest:.5,alphaToCoverage:true,roughness:.78,metalness:0,side:THREE.DoubleSide,normalMap:NM,normalScale:new THREE.Vector2(.5,.5)});
 const sh={};
 sh.back=new THREE.Mesh(surfGeo(1),paperMat(backTex(O,P),true));
 sh.front=new THREE.Mesh(surfGeo(-1),paperMat(frontTex(O,P,LOGO)));
 sh.edge=new THREE.Mesh(edgeGeo(),new THREE.MeshStandardMaterial({color:new THREE.Color(O.deep).lerp(new THREE.Color('#FFF8F4'),.12),roughness:.9,side:THREE.DoubleSide}));
 const U=sh.U=SHU(),one={value:1};sh.zs={value:1};U.uTn.value.set(...O.sh);softShade(sh.back.material,U,one,false);
 sh.lip=new THREE.Mesh(lipGeo(4),new THREE.MeshStandardMaterial({color:new THREE.Color(O.deep).multiplyScalar(.74),roughness:1,side:THREE.DoubleSide}));B.add(sh.lip);
 sh.sweep=new THREE.Mesh(sweepGeo(),new THREE.MeshStandardMaterial({map:tex(sweepTex(O,P)),roughness:.9,side:THREE.DoubleSide,normalMap:NM,normalScale:new THREE.Vector2(.3,.3)}));softShade(sh.sweep.material,U,sh.zs,true);B.add(sh.sweep);
 // soft-edged paper writes part-clear pixels; adding to the alpha already there stops the room shining through as a white line
 for(const m of [sh.back,sh.front]){m.renderOrder=2;Object.assign(m.material,{blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.ZeroFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneFactor})}
 for(const m of [sh.back,sh.front,sh.edge]){m.castShadow=true;m.receiveShadow=true;B.add(m)}
 // person: cut-out video drawn into a canvas, clipped while inside the window
 sh.pcv=document.createElement('canvas');sh.pcv.width=560;sh.pcv.height=672;sh.pT=tex(sh.pcv);sh.pT.generateMipmaps=false;sh.pT.minFilter=THREE.LinearFilter;
 sh.blur=makeBlur(st.ren,sh.pT);U.uSoft1.value=sh.blur.a.texture;U.uSoft2.value=sh.blur.b.texture;
 sh.person=new THREE.Mesh(new THREE.PlaneGeometry(1,1,56,68),personMat(O,sh,st));sh.person.renderOrder=-1;B.add(sh.person);
 sh.giftT=tex(o.gift?giftTex(GLOGO,GICON,o.gift):Object.assign(document.createElement('canvas'),{width:4,height:4}));sh.giftP=o.film?tex(giftTex(GLOGO,GICON,null,true)):null;   // the film's version leaves the amount out
 sh.env=makeEnv(NM,tex,O,sh.giftT,P);sh.env.visible=false;B.add(sh.env);sh.gift=sh.env.gift;sh.gift.visible=false;B.add(sh.gift);sh.gsd=softCard(110,66,11);sh.gsd.renderOrder=0;B.add(sh.gsd);sh.prints=[];for(let i=0;i<o.photos.length;i++){const g=makePrint(o.photos[i],i,tex);g.visible=false;sh.pile=sh.pile||new THREE.Group();sh.pile.add(g);sh.prints.push(g)}if(sh.pile)B.add(sh.pile);
 sh.gift.material.clippingPlanes=sh.gsd.material.clippingPlanes=[st.clipG];if(sh.pile)sh.pile.traverse(o=>{if(o.material)o.material.clippingPlanes=[st.clipP]});sh.O=O;st.sh=sh;updSheet(sh,Math.PI,0);return sh}

// ---------- motion ----------
// paper rhythm: each fold is its own move. It resists, gives, goes quickly through the middle, then lands softly.
// curve = cubic-bezier, so every move has a different feel; give = the tiny spring-back of card once it lands
const bez=(x1,y1,x2,y2)=>u=>{if(u<=0)return 0;if(u>=1)return 1;let a=0,b=1,t=u;const B=(p,q,t)=>3*(1-t)*(1-t)*t*p+3*(1-t)*t*t*q+t*t*t;for(let i=0;i<22;i++){t=(a+b)/2;B(x1,x2,t)<u?a=t:b=t}return B(y1,y2,t)};
const EZ={fold:bez(.5,0,.2,1),flap:bez(.52,0,.26,1),step:bez(.3,0,.12,1),print:bez(.42,0,.25,1)},give=(q,t0,amt)=>{const u=(q-t0)/.38;return u<=0||u>=1?0:amt*Math.sin(Math.PI*u)*(1-u)};
const clamp01=x=>x<0?0:x>1?1:x, smooth=x=>{x=clamp01(x);return x*x*x*(x*(x*6-15)+10)}, soft=x=>{x=clamp01(x);return x*x*(3-2*x)}, out=x=>1-Math.pow(1-clamp01(x),4);
const TL={w:6.4,fold:[.05,.82],flap:[.76,.64],step:[1.18,.85],play:1.9,env:1.35,end:2};
// opening the treat: the flap lifts, the gift card slides up out of the pocket, then comes forward to be read
const FP={x:-80,y:-250,z:40,s:1};
const PT={dur:1.2,fan:[.85,.75],all:n=>n?1.7:0,leaf:.72}; // one handful: over the stand, down, then it fans open
const FAN=[[0,0,-.022],[8,4,.085],[-9,3,-.105],[4,8,.165]];
const GY=12;
/** opening the treat, the stages in seconds */
export const OP={lean:[0,.5],flap:[.12,.7],rise:[.66,.74],show:[1.36,.95],end:2.4};const op_=(q,k,e)=>e((q-OP[k][0])/OP[k][1]);
// PN photos (0 to 4), and whether there is a gift. The clock of the message (vt, done) is the sender's own video, set from outside
function Sim(PN,hasGift){const V=()=>({x:0,v:0,target:0});const M={ang:V(),lift:V(),arr:V(),fold:V(),cuf:V(),stp:V(),env:V(),
 t:0,dragging:false,user:false,landed:false,playT:-1,vt:0,done:false,tau:-1,envP:0,opened:false,oq:0,n:PN,ph:0,man:0,idle:0,big:-1,bg:[0,0,0,0].map(()=>({x:0,v:0})),envT:0};
 M.rk=[...Array(PN).keys()];M.lf=null;M.lq=-1;M.lc=0;M.lw=0;M.touched=false;
 // bring one print to the front, or send the front one to the back. It slides clear of the pile before it changes places, so nothing cuts through
 M.leaf=(i,back)=>{if(M.n<2||M.rev)return;if(M.lf){M.lq=back?-2:i;return}const from=back?0:M.rk[i];if(!back&&!from)return;M.lf={i:back?M.rk.indexOf(0):i,from,to:back?M.n-1:0,t:0,dir:back?-1:from===2?-1:1}};
 M.slot=(i,k)=>{const f=M.lf,a=M.rk[i];if(!f)return a;if(f.i===i)return a+(f.to-a)*k;const d=f.from<f.to?(a>f.from&&a<=f.to?-1:0):(a>=f.to&&a<f.from?1:0);return a+d*k};
 M.leafStep=dt=>{const f=M.lf;if(!f||f.hold)return;if(f.cancel){f.t-=dt/PT.leaf;if(f.t<=0)M.lf=null;return}f.t+=dt/PT.leaf;if(f.t<1)return;f.t=1;M.rk=M.rk.map((_,i)=>M.slot(i,1));M.lf=null;const q=M.lq;M.lq=-1;if(q===-2)M.leaf(0,true);else if(q>=0)M.leaf(q)};
 M.fin=0;M.fn=false;M.over=()=>!hasGift&&(M.n?M.man>=1:M.done);
 M.finish=()=>{if((M.opened&&M.oq>2||M.over())&&!M.rev){M.fn=true;M.big=-1}};
 M.open=()=>{if(M.envP>.6&&!M.rev&&!M.opened)M.opened=true};
 M.reverse=()=>{if(!M.landed||M.rev)return;M.rev=true;M.user=true;M.paused=false;M.playing=false;M.tau=Math.min(M.tau,TL.end);M.playT=-1};
 const layers=()=>{const q=M.tau;M.fold.x=EZ.fold((q-TL.fold[0])/TL.fold[1])-give(q,TL.fold[0]+TL.fold[1]*.9,.022);M.cuf.x=EZ.flap((q-TL.flap[0])/TL.flap[1])-give(q,TL.flap[0]+TL.flap[1]*.9,.05);M.stp.x=EZ.step((q-TL.step[0])/TL.step[1]);M.env.x=soft(M.envP)};
 M.step=dt=>{M.t+=dt;const t=M.t;M.arr.x=out(Math.max(t,M.t0||0)/1.9);
  M.lift.x+=(M.lift.target-M.lift.x)*Math.min(1,dt*7);
  // a small lean and back, once, to show it turns
  const nudge=!M.user&&t>1.7&&t<2.7;if(nudge){M.ang.x=12*Math.pow(Math.sin((t-1.7)*Math.PI),2);M.ang.v=0}
  if(!M.dragging&&!nudge){
   M.leafStep(dt);{const b=M.bg[0],w=9;b.v+=(w*w*((M.big>=0?1:0)-b.x)-2*w*b.v)*dt;b.x+=b.v*dt}
   if(M.rev)M.big=-1;
   if(M.rev&&M.fin>0){M.fn=false;M.fin=Math.max(0,M.fin-dt*1.6);layers()}
   else if(M.rev&&M.oq>0){M.opened=false;M.oq=Math.max(0,Math.min(M.oq,OP.end)-dt*1.7);layers()}
   else if(M.rev&&M.envP>0){M.envP=Math.max(0,M.envP-dt*2);layers()}
   else if(M.rev&&M.ph>0){M.man=Math.max(0,M.man-dt*2);M.ph=Math.max(0,Math.min(M.ph,PT.all(M.n))-dt*1.9);layers()}
   else if(M.rev){M.tau=Math.max(0,M.tau-dt*1.25);layers();
    if(M.tau<=0){M.ang.target=0}}
   // the turn carries on from the speed of the swipe, then settles without a bounce
   const w=TL.w,v0=M.ang.v;M.ang.v+=(w*w*(M.ang.target-M.ang.x)-2*w*v0)*dt;M.ang.x+=M.ang.v*dt}
  if(M.rev){if(M.tau<=0&&M.ang.x<.5){M.rev=false;M.landed=false;M.tau=-1;M.vt=0;M.done=false;M.ang.x=M.ang.v=0;M.idle=M.envT=0;M.big=-1;if(M.onClosed){M.onClosed();M.onClosed=null}}return}
  // the pocket starts moving while the card is still settling, so there is no pause between moves
  if(!M.landed&&!M.dragging&&M.ang.target===180&&M.ang.x>167){M.landed=true;M.tau=0}
  if(M.landed){M.tau+=dt;if(M.tau>TL.play){M.playT=1;M.playing=true;
    // message, then photos, then the treat. Photos wait until nobody has touched them for a few seconds, then go and lean on the stand
    if(M.n&&(M.done||M.ph>0)){M.ph+=dt;const on=M.ph>PT.all(M.n)+1;
     // untouched, the pile leafs through itself so every photo gets seen; the first touch hands it over
     if(on&&!M.touched&&M.lc<M.n-1&&M.man===0){M.lw+=dt;if(M.lw>2.4){M.lw=0;M.lc++;M.leaf(0,true)}}
     else if(on&&M.big<0)M.idle+=dt;else if(M.big>=0)M.idle=0;
     if(M.idle>(M.touched?7:2.9)||M.settle)M.man=Math.min(1,M.man+dt/1.4)}
    if(hasGift&&(M.n?M.man>.75:M.done))M.envP=Math.min(1,M.envP+dt/TL.env);if(M.envP>=1)M.envT+=dt}if(M.opened)M.oq+=dt;if(M.fn)M.fin=Math.min(2.6,M.fin+dt);}
  layers()};
 M.layers=layers;return M}

// while the photos are up, the card and the person fall back a little so the photos have the attention
const DIM=.6;
function dimTo(sh,B,k){k=Math.round(k*200)/200;if(sh.dimK===k)return;sh.dimK=k;
 if(!sh.dimM){sh.dimM=new Map();sh.dimU=[];const add=o=>{if(o===sh.pile)return;for(const m of o.material?[].concat(o.material):[])if(m.uniforms&&m.uniforms.dm)sh.dimU.push(m.uniforms.dm);else if(m.color&&!sh.dimM.has(m))sh.dimM.set(m,m.color.clone());o.children.forEach(add)};add(B)}
 const f=1-DIM*k;for(const u of sh.dimU)u.value=f;for(const[m,c]of sh.dimM)m.color.setRGB(c.r*f*(1-.02*k),c.g*f*(1-.05*k),c.b*f)}
const _m=new THREE.Matrix4(),_p=new THREE.Vector3(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_s=new THREE.Vector3();
function pose(st,M,o,DEV){const sh=st.sh;if(!sh)return;const t=M.t;
 let yaw,pit;if(o.reduce){yaw=pit=0}else if(DEV.on){yaw=DEV.y;pit=DEV.p}else{yaw=7*Math.sin(t*.52)+2.2*Math.sin(t*1.31+.7);pit=3.6*Math.sin(t*.41+1.2)+1.2*Math.sin(t*1.07)}
 if(o.still){const k=o.still.k;yaw+=(o.still.y-yaw)*k;pit+=(o.still.p-pit)*k}   // held at the angle of the picture it takes over from, then let go
 if(o.fix){yaw=o.fix[0];pit=o.fix[1]}   // tests only
 // a slow swing to one side and back while it unfolds, so the folds are seen as folds
 if(M.tau>0&&!o.reduce){const k=Math.max(0,Math.min(1,(M.tau-.1)/2.5));yaw+=13*Math.pow(Math.sin(Math.PI*k),2)}
 const ar=M.arr.x,lf=M.lift.x,f=Math.max(0,M.fold.x),st1=Math.max(0,M.stp.x),e=Math.max(0,M.env.x),a=M.ang.x;
 // fold: crease 1 forward, crease 2 up (slightly behind), as one sheet
 const fo=Math.min(1.03,f),th1=Math.PI-fo*Math.PI/2,th2=fo*(Math.PI/2+TILT);
 const th3=Math.min(1.0,Math.max(0,M.cuf.x))-Math.max(0,M.cuf.x-1)*.6;updSheet(sh,th1,th2,th3*(Math.PI-TILT-Math.atan2(FZ,FY)));
 // the rig: arrival, lift, tilt. Lift the card a touch as it folds so the stand stays in frame
 const sw=Math.sin(Math.min(180,Math.max(0,a))*Math.PI/180),bank=Math.max(-.075,Math.min(.075,M.dragging?0:M.ang.v*.00012));
 st.rig.position.set(0,-(1-ar)*90+lf*8+sw*10-Math.min(1,f)*6+Math.max(e,soft(M.ph/1.1),EZ.step((M.fin-1.1)/1.25))*44,lf*60+sw*45+(1-ar)*-160);
 st.rig.rotation.set((-(1-ar)*20-pit*1.1+f*-6+Math.min(1,f)*13)*Math.PI/180,0,bank+(1-ar)*.05);
 st.B.rotation.set(0,Math.PI-(a-yaw*1.1)*Math.PI/180,0);
 {const cy=Math.abs(Math.cos((a-yaw*1.1)*Math.PI/180));st.air.position.set(st.rig.position.x+16,st.rig.position.y-34,-190);st.air.scale.set(.12+.98*cy,1.08,1);st.air.material.opacity=.42*Math.min(1,Math.max(0,ar));st.low.position.set(st.rig.position.x+14,st.rig.position.y-206,-185);st.low.scale.set(.25+.8*cy,1,1);st.low.material.opacity=.5*Math.min(1,Math.max(0,ar))*(1-EZ.step((M.fin-1)/.8))}
 // the last page: the card rises and gets smaller to leave room for the words (o.end: how far and how much). M.ek sets it by hand (the send-off)
 {const ek=M.ek!=null?M.ek:EZ.step((M.fin-1.1)/1.25),{y:ey=118,k:kk=.25}=o.end||{};st.rig.position.y+=ek*ey;st.rig.position.z*=1-ek*.5;st.rig.scale.setScalar((.9+.1*ar)*1.07*(1+.025*Math.min(1.2,st1))*(1-kk*ek));st.air.position.y+=ek*ey;st.air.scale.multiplyScalar(1-kk*ek);st.air.material.opacity*=1-.55*ek;
  if(M.cream){st.low.material.opacity=0;st.air.material.opacity=.2}   // on a plain page: only the soft shadow behind it
  if(M.sk!=null){st.low.material.opacity*=M.sk;st.air.material.opacity*=.45+.55*M.sk}   // the shadow on the room comes in as the page melts away
  // the send-off: a small dip, then up and away
  if(M.fly>0){const f=M.fly,dip=Math.sin(Math.PI*Math.min(1,f/.42)),go=Math.pow(Math.max(0,(f-.24)/.76),2.3);st.rig.position.y+=-16*dip+go*820;st.rig.position.x+=go*26;st.rig.position.z-=go*330;st.rig.rotation.x+=.10*dip-.42*Math.min(1,go*2.2);st.rig.rotation.z-=.07*Math.min(1,go*1.6);st.air.position.y+=go*300;st.air.scale.multiplyScalar(1-.35*Math.min(1,go*2));st.air.material.opacity*=Math.max(0,1-go*3.2)}}
 const op=ss((f-.02)/.95),dep=.35+(WDEP-.35)*op;sh.sweep.scale.z=dep;sh.zs.value=dep;sh.sweep.position.z=0;sh.lip.scale.z=1;sh.lip.visible=op>.01;
 const row0=ROWS.findIndex(q=>q>=C1-8);if(op>.01)sh.front.geometry.setDrawRange(row0*COLS*6,1e9);else sh.front.geometry.setDrawRange(0,1e9);
 // person box (card px): from inside the window to standing on the stand
 const s=Math.min(1,st1),pop=Math.max(0,st1-1);const w=286-6*(1-s),h=w*1.2;
 const bottom=C1-4-4*s;const top=bottom-h;const left=150-w/2;
 const z=2.2+(D*.08)*s+pop*60,lift=Math.sin(Math.PI*s)*9;
 sh.person.scale.set(w,h,1);sh.person.position.set(left+w/2-150,-(top+h/2)+lift,z);
 const vol=op*(.35+.65*s),pu=sh.person.material.uniforms;pu.amp.value=28*vol;pu.on.value=Math.min(1,op);pu.sz.value.set(w,h);pu.topv.value=(top+h)/h;
 const Q=st.B.getWorldQuaternion(new THREE.Quaternion()).invert();pu.kd.value.set(-.52,.62,.72).applyQuaternion(Q);
 const Ld=new THREE.Vector3(-.58,.46,1).applyQuaternion(Q);sh.U.uL.value.set(Ld.x/Math.max(.4,Ld.z),Ld.y/Math.max(.4,Ld.z),1);
 sh.U.uPB.value.set(left-150,-(top+h)+lift,w,h);sh.U.uPZ.value=z+12*vol;sh.U.uOn.value=ss((a-100)/60);
 // draw the person frame, clipped to the window (+ headroom) while inside, opening as they step out
 const c=sh.pcv.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,560,672);
 c.drawImage(o.raw,0,0,560,672);
 const k=560/w;c.globalCompositeOperation='destination-in';c.setTransform(k,0,0,k,-left*k,-top*k);
 const E=s*300;c.beginPath();const ct=o.inside?13:-400;c.moveTo(14-E,ct);c.lineTo(286+E,ct);c.lineTo(286+E,316+E);c.lineTo(14-E,316+E);c.closePath();c.fillStyle='#000';c.fill();
 c.globalCompositeOperation='source-over';c.setTransform(1,0,0,1,0,0);sh.pT.needsUpdate=true;sh.blur.run();
 // envelope: rises from behind the stand front, held out towards Mum
 const envAt=e=>{const dn=ss(Math.min(1,e/.46)),fw=ss(Math.max(0,Math.min(1,(e-.26)/.46))),up=ss(Math.max(0,Math.min(1,(e-.6)/.4)));{const z=-112+208*fw;sh.env.position.set(-Math.max(0,z)*Math.tan(yaw*1.1*Math.PI/180),-262-138*dn+60*up,z)}sh.env.rotation.set(-.18+.34*Math.sin(Math.PI*Math.min(1,e))*(1-up)-.22*Math.sin(Math.PI*up),0,-.05*Math.sin(Math.PI*Math.min(1,e)));sh.env.scale.setScalar(.86+.14*fw)};sh.env.visible=e>.01;envAt(e);
 // the sender passes the whole handful over the top of the stand; it swings down, fans open and develops
 if(sh.pile){const P=sh.pile,q=M.ph-.1,u=EZ.print(q/PT.dur),b=Math.max(0,Math.min(1,M.bg[0].x)),kk=Math.min(M.man,1-b),Sg=(k,a,c)=>ss(Math.max(0,Math.min(1,(k-a)/(c-a)))),m=Sg(kk,0,.6),k1=1-u,B3=(a,b_,c_,d)=>k1*k1*k1*a+3*k1*k1*u*b_+3*k1*u*u*c_+u*u*u*d,th=yaw*1.1*Math.PI/180;
  P.visible=q>0;const f=M.lf,f_d=f?f.dir:1,t=f?f.t:0,oa=ss(Math.min(1,t/.42))*(1-ss(Math.max(0,Math.min(1,(t-.58)/.42)))),kz=f?ss(Math.max(0,Math.min(1,(t-.42)/.16))):0,kp=f?ss(Math.max(0,Math.min(1,(t-.2)/.7))):0;
  const fan=EZ.fold((q-PT.fan[0])/PT.fan[1])-give(q,PT.fan[0]+PT.fan[1]*.85,.06);
  const HX=-205*Math.tan(th),HY=-140,HZ=196,HS=2.12; // held up big, right in front of the card
  let x=0,y=B3(-300,-150,-110,HY),z=B3(16,40,170,HZ),sc=.42+(HS-.42)*ss(u*1.05),rz=.10*Math.sin(Math.PI*u),rx=-.45*Math.sin(Math.PI*Math.min(1,u*1.05))*(1-u*.4)+give(q,PT.dur*.8,.07);
  x+=HX*u; // stays centred however the card is turned
  const mz=Sg(kk,.12,.68),dn=Sg(kk,.66,1); // over the edge of the fold first, then down behind it
  x+=(FP.x-x)*m;y+=(FP.y+56-y)*m-56*dn;z+=(FP.z-z)*mz;sc+=(FP.s-sc)*Sg(kk,0,.5);rx+=(-.08-rx)*m;rz+=(-.05-rz)*m;
  const up=u*(1-m),sq=1-.6*oa;sc*=1-.14*oa*up; // the pile squares up and gives a little, so the print moving past stays on screen
  dimTo(sh,st.B,ss(Math.min(1,u*1.3)*(1-m)));
  const pd=M.pd!=null?M.pd:ss(Math.max(0,Math.min(1,(M.fin-.3)/.75)))*(1-b);y-=96*pd;st.B.updateWorldMatrix(true,false);if(pd>0&&m>.98)st.clipP.set(_p.set(0,1,0),C1-.5).applyMatrix4(st.B.matrixWorld);else st.clipP.set(_p.set(0,1,0),1e6);if(pd>.995)P.visible=false;
  P.position.set(x,y,z);P.rotation.set(rx,-th*up,rz);P.scale.setScalar(Math.max(.01,sc));
  sh.prints.forEach((g,i)=>{g.visible=true;const a=M.slot(i,kp),lo=Math.floor(a),hi=Math.min(3,lo+1),w=a-lo,me=f&&f.i===i,F=n=>me?FAN[f.from][n]+(FAN[f.to][n]-FAN[f.from][n])*kp:FAN[lo][n]+(FAN[hi][n]-FAN[lo][n])*w;
   g.position.set(F(0)*fan*sq-27*oa*f_d+(me?77*oa*f_d:0),F(1)*fan*sq+(me?-3*oa:0),-M.slot(i,kz)*4.2+(me&&(f.to?t<.5:t>.5)?2.5*oa:0));
   g.scale.setScalar(me?1-.38*oa:1);g.rotation.set(0,0,F(2)*fan*sq+(me?-.07*oa*f_d:0));
   const dv=Math.max(0,Math.min(1,(q-.25)/1.7));g.fog.material.opacity=.78*(1-ss(dv));g.fog.visible=dv<1})}
 {const q=M.oq,E=sh.env,ln=op_(q,'lean',EZ.fold),fl=op_(q,'flap',EZ.fold)-give(q,.76,.035),ri=op_(q,'rise',EZ.fold),sw=op_(q,'show',EZ.step),g=E.gift,fs=fl*(1-ss(Math.max(0,Math.min(1,(sw-.45)/.5)))); // once the gift card covers it, the flap shuts out of sight
  E.flap.rotation.x=-(.05+.10*Math.sin(Math.PI*Math.min(1,e)))-fs*3.2;E.flap.position.z=1.7-5.4*ss((fs-.45)/.4);E.lining.visible=E.li.visible=fs>.015;E.sd.material.opacity=.26*Math.min(1,e);
  E.position.y-=ln*10-sw*42;E.position.z+=ln*14-sw*34;E.rotation.x+=ln*.10;
  // out of the pocket first, and only then forward, so it never cuts through the paper
  g.position.set(0,-2+ri*79-sw*(GY+46),.5+Math.sin(Math.PI*Math.min(1,sw))*6+sw*64);g.scale.setScalar(.99+sw*.86);g.rotation.set(sw*.05,0,-.03*Math.sin(Math.PI*sw));
  // the ending: the gift card tucks into the fold beside the photos, and the empty envelope shuts and slips away
  E.updateMatrix();g.updateMatrix();_m.multiplyMatrices(E.matrix,g.matrix).decompose(g.position,g.quaternion,g.scale);g.visible=e>.01;
  const f3=(a,c)=>ss(Math.max(0,Math.min(1,(M.fin-a)/(c-a)))),fk=f3(0,.62),fz=f3(.3,.8),fd=f3(.76,1.32),fx=f3(.15,1);
  if(fk<=0)st.clipG.set(_p.set(0,1,0),1e6);if(fk>0){_p.set(M.n?62:0,-212,0);g.position.x+=(_p.x-g.position.x)*fk;g.position.y+=(_p.y-g.position.y)*fk-108*fd;g.visible=g.visible&&fd<.995;if(fd>0)st.clipG.set(_p.set(0,1,0),C1-.5).applyMatrix4(st.B.matrixWorld);else st.clipG.set(_p.set(0,1,0),1e6);_p.set(M.n?62:0,-212,0);g.position.z+=(38-g.position.z)*fz;_q.setFromEuler(_e.set(-.08,0,M.n?-.045:0));g.quaternion.slerp(_q,fk);g.scale.lerp(_s.setScalar(M.n?1.02:1.12),fk)}
  if(fx>0){envAt(e*(1-fx));E.position.y-=(ln*10-sw*42)*(1-ss(Math.min(1,fx*2)));E.position.z+=(ln*14-sw*34)*(1-ss(Math.min(1,fx*2)));E.flap.rotation.x=-.05-(fs*3.2)*(1-ss(Math.min(1,fx*2.2)));E.visible=fx<.97}}
 // the gift card's own shadow: tight as it leaves the envelope, wider and softer as it comes towards you
 {const g=sh.gift,sw=op_(M.oq,'show',EZ.step),ri=op_(M.oq,'rise',EZ.fold),fk=ss(Math.max(0,Math.min(1,M.fin/.7))),S=sh.gsd,far=sw*(1-fk);S.visible=g.visible&&ri>.02;S.material.opacity=(.26*ri+.18*sw)*(1-.4*fk);S.quaternion.copy(g.quaternion);S.scale.copy(g.scale).multiplyScalar(1+.05*far);S.position.set(2+4*far,-2.5-5*far,-1.2-7*far).applyQuaternion(g.quaternion).add(g.position)}
 {const pu=sh.person.material.uniforms,pp=sh.person.position,sd=(g,w,h,B_,ri)=>{const on=g&&g.visible,dz=on?Math.max(0,g.position.z-pp.z-8):0,k=on?g.scale.x:1;pu[B_].value.set(on?g.position.x-pp.x+dz*.5:0,on?g.position.y-pp.y-dz*.42:0,w*k/2,h*k/2);pu.bk.value[ri]=on?.62*Math.exp(-dz/95):0;pu.bk.value[ri==='x'?'z':'w']=on?g.rotation.z:0};sd(sh.pile,PW+8,PH+4,'b1','x');sd(sh.gift,112,68,'b2','y')}
}

/** How the drawing sits on a screen of W x H: Z pixels per drawing unit, SW x SH the screen in drawing units, K how much the card shrinks on a short phone */
export function sizing(W,H){const Z=Math.min(W/390,H/640),SW=W/Z,SH=H/Z;return{Z,SW,SH,K:Math.min(1,SH/760)}}
/** the drawing's camera for that size (dpr set by the caller) */
export function aim(st,W,H){const{SH,K}=sizing(W,H);st.cam.fov=2*Math.atan(SH/2/K/1150)*180/Math.PI;st.cam.aspect=W/H;st.cam.updateProjectionMatrix()}
/** let go of everything the graphics chip holds */
export function dropStage(st){try{st.scene.traverse(n=>{if(n.geometry)n.geometry.dispose();[].concat(n.material||[]).forEach(m=>{['map','alphaMap','normalMap'].forEach(k=>m[k]&&m[k].dispose());m.dispose()})});if(st.key.shadow.map)st.key.shadow.map.dispose();st.ren.dispose();st.ren.forceContextLoss()}catch{}}
export { THREE, makeStage, build, Sim, pose, giftTex, frontTex, coloursFor, envTones, EZ, PT, TL, ss };
