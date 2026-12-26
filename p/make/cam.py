# pretend phone footage of the print on a fridge, with the true pose kept so the lock can be scored
import cv2,numpy as np,json,sys,os
W,H,F=720,1280,931.6;FPS=24
out,N,mode,art=sys.argv[1],int(sys.argv[2]),sys.argv[3],sys.argv[4];os.makedirs(out,exist_ok=True)
f=cv2.imread('src/s_mag.png');K=3.9
# clean door: fill the old print from the door around it, then extend top and bottom softly
h,w=f.shape[:2];x0,x1,y0,y1=350,790,140,660;L=cv2.GaussianBlur(f,(0,0),9)
a=np.linspace(0,1,x1-x0)[None,:,None];f[y0:y1,x0:x1]=(L[y0:y1,x0-8:x0-7]*(1-a)+L[y0:y1,x1+8:x1+9]*a);f[y0-20:y1+20,x0-20:x1+20]=cv2.GaussianBlur(f,(0,0),7)[y0-20:y1+20,x0-20:x1+20]
P=420;big=cv2.copyMakeBorder(f,P,P,0,300,cv2.BORDER_REFLECT);b2=cv2.GaussianBlur(big,(0,0),14);m=np.zeros(big.shape[:2],np.float32);m[P+30:P+h-30]=1;m=cv2.GaussianBlur(m,(0,0),20)[...,None];big=(big*m+b2*(1-m)).astype(np.uint8)
px,py=560,P+385 # where the print hangs, in door pixels
A=cv2.imread(art);A4={k:cv2.resize(A,None,fx=1/k,fy=1/k,interpolation=cv2.INTER_AREA) for k in(2,3,4,6)}
dot=cv2.imread('src/s_mag.png')[96:146,666:718]
rng=np.random.default_rng(5);ph=rng.uniform(0,6.28,12);key=[(0,(-34,34,430,4,-9,3)),(1.5,(-3,30,215,2,-5,1.5)),(3.6,(0,50,226,0,3,0)),(4.8,(0,50,224,0,2,0)),(6.4,(-8,50,226,-3,-25,-2)),(8.6,(8,50,226,2,25,2)),(9.8,(0,50,224,0,4,0)),(10.7,(-24,90,250,-2,-3,4)),(11.4,(-165,205,255,-3,-5,6)),(20,(-168,208,255,-3,-5,6))]
def at(t):
    for (a,p),(b,q) in zip(key,key[1:]):
        if a<=t<=b: s=(t-a)/(b-a);s=s*s*(3-2*s);return np.array(p)*(1-s)+np.array(q)*s
truth=[]
for i in range(N):
    t=i/FPS if mode!='still' else 1.5+i/FPS
    p=at(t).astype(float);j=lambda k,am:am*(np.sin(t*2.1+ph[k])+.6*np.sin(t*5.3+ph[k+6]))
    p+= [j(0,1.6),j(1,1.6),j(2,2.),j(3,.5),j(4,.5),j(5,.5)]
    R=cv2.Rodrigues(np.array([np.deg2rad(p[3]),0,0]))[0]@cv2.Rodrigues(np.array([0,np.deg2rad(p[4]),0]))[0]@cv2.Rodrigues(np.array([0,0,np.deg2rad(p[5])]))[0]
    T=np.array([p[0],p[1],p[2]])
    def Hm(sx,cx,cy): # texture px -> mm -> screen
        M=np.array([[1/sx,0,-cx/sx],[0,1/sx,-cy/sx],[0,0,1]]);C=np.array([[F,0,W/2],[0,F,H/2],[0,0,1]]);return C@np.c_[R[:,:2],T]@M
    o=cv2.warpPerspective(big,Hm(K,px,py),(W,H),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
    k=min((2,3,4,6),key=lambda k:abs(20/k-F/p[2]*1.4));im=A4[k];hh,ww=im.shape[:2];Hp=Hm(20/k,ww/2,hh/2)
    mk=cv2.warpPerspective(np.full((hh,ww),255,np.uint8),Hp,(W,H),flags=cv2.INTER_LINEAR)
    Hs=Hm(20/k,ww/2-1.2*20/k,hh/2-2.2*20/k);sh=cv2.warpPerspective(np.full((hh,ww),255,np.uint8),Hs,(W,H));sh=cv2.GaussianBlur(cv2.resize(sh,(W//2,H//2)),(0,0),5*250/p[2]/2);sh=cv2.resize(sh,(W,H))[...,None]/255.
    o=o*(1-.38*sh);a=mk[...,None]/255.;pr=cv2.warpPerspective(im,Hp,(W,H),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE);o=o*(1-a)+pr*np.array([.90,.95,.97])*a
    if mode=='dim':o*=.33
    if mode=='glare':
        gy,gx=np.mgrid[0:H:8,0:W:8];c=Hp@[ww*.4,hh*.35,1];c/=c[2];o+=cv2.resize((np.exp(-((gx-c[0]-30*np.sin(t))**2+(gy-c[1])**2)/(2*95**2))*150).astype(np.float32),(W,H))[...,None]
    o=cv2.GaussianBlur(o,(0,0),.7);n=rng.normal(0,1,(H,W)).astype(np.float32)[...,None];o+=n*(5 if mode=='dim' else 2)
    cv2.imwrite(f'{out}/{i:04d}.jpg',np.clip(o,0,255).astype(np.uint8),[1,92])
    q=Hp@np.array([[0,ww,ww,0],[0,0,hh,hh],[1,1,1,1]]);truth.append((q[:2]/q[2]).T.round(2).tolist())
json.dump(truth,open(out+'/truth.json','w'))
