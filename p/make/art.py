# front of the pocket print: 88 x 107 mm, 79 mm photo, code in the white strip. 20 px per mm
import sys,re,subprocess,json
from PIL import Image,ImageFilter,ImageEnhance
sys.argv=['x'];src=open('dcode.py').read().split("if __name__")[0].replace('/mnt/project-files/dottio-screens/design-system-v1/project/assets/Shapes/dot-face.svg','src/dot-face.svg')
exec(src)
S=20;U='HTTPS://DOTTIO.CO.UK/7K2MQ9WD'
room=Image.open('src/cam.jpg').convert('RGB').crop((150,0,570,420)).resize((79*S,79*S),Image.LANCZOS).filter(ImageFilter.GaussianBlur(9))
room.resize((1024,1024)).save('site/room.jpg',quality=90)
E='ffmpeg -v error -y -c:v libvpx-vp9 -i src/person.webm -frames:v 1 -pix_fmt rgba out/f0.png';subprocess.run(E,shell=True,check=True)
p=Image.open('out/f0.png');bb=p.getbbox();print('person box',p.size,bb)
# the person stands so hair just touches the photo's top; 504 px of video -> 76 mm
m=Image.open('src/photos.jpg').convert('RGB');W2,H2=m.size;photo=m.crop((W2//2,0,W2,H2//2)).resize((79*S,79*S),Image.LANCZOS);photo.save('out/photo.png')
svg,n=code(U,style='pill',ring=1.9,cr=1.5,csq=1.2,core='#DB3650',disc=False,idp='f',extra=0)
# tight square viewBox: the code itself is n modules
svg=re.sub(r'viewBox="[^"]*"',f'viewBox="0 0 {n} {n}"',svg,count=1);open('out/code.svg','w').write(svg);print('modules',n)
print(json.dumps(dict(mm=17/n)))
FACE_SVG='<svg viewBox="0 0 200 200">'+FACE.replace("dc1","dcz")+'</svg>'
def html(photo,code=True):
    return f'''<meta charset=utf8><style>@font-face{{font-family:D;src:url(/home/user/ar-card-trial/ui/fonts/DeliciousHandrawn-latin.woff2)}}*{{margin:0;box-sizing:border-box}}body{{width:1760px;height:2140px;background:#FBF8F1;position:relative;overflow:hidden}}img.p{{position:absolute;left:90px;top:90px;width:1580px;height:1580px}}
    p{{position:absolute;left:90px;top:{1670 if code else 1670}px;width:{1190 if code else 1580}px;height:450px;display:flex;align-items:center;font:164px/1.02 D;color:#2F2B45;letter-spacing:-.01em}}svg.c,.c>svg{{width:340px;height:340px}}.c i{{position:absolute;left:134px;top:134px;width:72px;height:72px}}.c{{position:absolute;left:1330px;top:1735px}}</style><img class=p src="{photo}"><p>Wonky, but<br>we ate it all</p>'''+(f'<div class=c><img src=v-bold+face.png width=340 height=340><i>{FACE_SVG}</i></div>' if code else '')
open('out/print.html','w').write(html('photo.png'));open('out/print-nocode.html','w').write(html('photo.png',False))
