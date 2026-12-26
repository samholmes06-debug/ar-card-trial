# the print to try at home: same front, but its code opens the test page
import cv2,numpy as np,segno,subprocess
U='https://samholmes06-debug.github.io/ar-card-trial/p/'
s=open('dec.py').read();a=s.index('def variant');b=s.index('def place')
v=s[a:b].replace("segno.make('HTTPS://DOTTIO.CO.UK/7K2MQ9WD',version=2,error='q',boost_error=False)","segno.make(U,version=3,error='l',boost_error=False)").replace('n=25','n=29').replace('x>=18','x>=22').replace('y>=18','y>=22').replace('(18,0),(0,18)','(22,0),(0,22)').replace("out/v-{k}.png","trial/code.png").replace('ink=(58','ink=(58')
exec(v);c=variant('bold')
A=cv2.imread('out/print.png');A[1700:2130,1280:1740]=A[1690,100];A[1735:2075,1330:1670]=cv2.resize(c,(340,340),interpolation=cv2.INTER_AREA);cv2.imwrite('trial/print.png',A)
import zxingcpp;print([b.text for b in zxingcpp.read_barcodes(A)],[b.text for b in zxingcpp.read_barcodes(cv2.resize(A,None,fx=.2,fy=.2,interpolation=cv2.INTER_AREA))])
from PIL import Image,ImageDraw,ImageFont
i=Image.open('trial/print.png').convert('RGB');i.save('site/print.jpg',quality=93)
# A4 at 300 dpi, the print at true size, with corner marks to cut along
D=300/25.4;P=Image.new('RGB',(2480,3508),'white');w,h=round(88*D),round(107*D);x,y=(2480-w)//2,round(60*D);P.paste(i.resize((w,h),Image.LANCZOS),(x,y));d=ImageDraw.Draw(P)
for X,sx in((x,-1),(x+w,1)):
    for Y,sy in((y,-1),(y+h,1)):d.line((X+sx*12,Y,X+sx*70,Y),fill=(120,120,120),width=2);d.line((X,Y+sy*12,X,Y+sy*70),fill=(120,120,120),width=2)
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',38)
t='Print at 100% (not “fit to page”). It should measure 88 by 107 mm.';d.text((1240-d.textlength(t,font=f)/2,round(185*D)),t,font=f,fill=(43,26,58));P.save('site/print-at-home.pdf',resolution=300)
