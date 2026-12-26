# the walkthrough's own card page, unchanged except: see-through behind, room for any phone height, Safari's cut-out, hooks for the print
p='site2/card/index.html';s=open(p).read()
def sub(a,b,n=1):
    global s;assert s.count(a)>=1,a[:60];s=s.replace(a,b,n)
sub('</head>','''<style>html.emb,html.emb body{background:none!important}html.emb .phone{background:none!important;overflow:visible;position:absolute;left:50%;top:50%;margin:0;width:390px;transform:translate(-50%,-50%) scale(var(--z,1));transform-origin:50% 50%}
html.emb .pwrap{position:absolute;inset:0;overflow:hidden}html.emb .endbg,html.emb .rsoft,html.emb #wshade{left:-400px!important;right:-400px!important}html.emb .endbg,html.emb .rsoft,html.emb .scrim{top:-400px!important;bottom:-400px!important}html.emb .scrim{left:-400px!important;right:-400px!important}html.emb .sheet{box-shadow:0 80px 0 #FFFCF8}html.emb #wshade{top:-200px!important;height:530px!important}
html.emb .land,html.emb #lnd,html.emb .sb,html.emb .home{display:none!important}</style></head>''')
sub("de.style.setProperty('--z',innerWidth/390)","de.style.setProperty('--z',Math.min(innerWidth/390,innerHeight/780))")
sub("if(src===vid&&DEEP){c.drawImage(vid,0,0,vid.videoWidth/2,vid.videoHeight,0,0,560,672);const q=sh.dcv.getContext('2d');q.drawImage(vid,vid.videoWidth/2,0,vid.videoWidth/2,vid.videoHeight,0,0,210,252)","if(src===vid&&DEEP){const V=window.__stack?window.__stack(vid):vid,VW=V.videoWidth||V.width,VH=V.videoHeight||V.height;c.drawImage(V,0,0,VW/2,VH,0,0,560,672);const q=sh.dcv.getContext('2d');q.drawImage(V,VW/2,0,VW/2,VH,0,0,210,252)")
sub("vid.src=G4?G4.src:DEEP?'person-d.webm':'person.webm'","vid.src=G4?G4.src:window.__stack?'person-stack.mp4':DEEP?'person-d.webm':'person.webm'")
sub('<script src="snd.js">','''<script>
// Safari can't play a see-through webm, so it gets the colour above and the cut-out below, put together here
if(/^((?!chrome|android|crios).)*safari/i.test(navigator.userAgent)||/iP(hone|ad|od)/.test(navigator.userAgent)){const mk=()=>Object.assign(document.createElement('canvas'),{width:840,height:504}),o=mk(),c=o.getContext('2d',{willReadFrequently:true}),b=mk().getContext('2d',{willReadFrequently:true});
 window.__stack=v=>{const h=v.videoHeight/2,w=v.videoWidth;if(!w)return o;c.drawImage(v,0,0,w,h,0,0,840,504);b.drawImage(v,0,h,w,h,0,0,840,504);const p=c.getImageData(0,0,840,504),m=b.getImageData(0,0,840,504).data;for(let i=0;i<m.length;i+=4)p.data[i+3]=m[i+1];c.putImageData(p,0,0);return o}}
</script><script src="snd.js">''')
sub("window.__relight=","window.__room=im=>st.inRoom(im,undefined,false);window.__cv=cv;window.__relight=")
open(p,'w').write(s)
