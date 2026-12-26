import cv2,numpy as np,sys,os,glob
def kuwahara(im,r):
    im=im.astype(np.float32); g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY); k=(r+1,r+1); H,W=g.shape; out=np.zeros_like(im); best=np.full((H,W),1e9,np.float32)
    for ax,ay in ((r,r),(0,r),(r,0),(0,0)):
        m=cv2.blur(im,k,anchor=(ax,ay)); gm=cv2.blur(g,k,anchor=(ax,ay)); v=cv2.blur(g*g,k,anchor=(ax,ay))-gm*gm; b=v<best; best[b]=v[b]; out[b]=m[b]
    return out
def paint(src,dst,size=192,q=84):
    im=cv2.imread(src); im=cv2.resize(im,(512,512),interpolation=cv2.INTER_AREA if im.shape[0]>512 else cv2.INTER_CUBIC); f=im.astype(np.float32)
    k=kuwahara(im,5); k2=kuwahara(im,3); m=np.zeros((512,512),np.float32); cv2.ellipse(m,(262,262),(105,130),0,0,360,1,-1); m=cv2.GaussianBlur(m,(0,0),30)[...,None]
    f=k*(1-m)*.75+f*(1-m)*.25+(k2*.5+f*.5)*m
    # fırça dokusu: görüntü akışını izleyen gürültü
    g=cv2.GaussianBlur(cv2.cvtColor(f.astype(np.uint8),cv2.COLOR_BGR2GRAY).astype(np.float32),(0,0),5); gx,gy=cv2.Sobel(g,5,1,0),cv2.Sobel(g,5,0,1); n=np.random.default_rng(3).normal(0,1,(512,512)).astype(np.float32); an=np.arctan2(gx,-gy); L=np.zeros_like(n); X,Y=np.meshgrid(np.arange(512,dtype=np.float32),np.arange(512,dtype=np.float32))
    for t in range(-7,8): L+=cv2.remap(n,X+np.cos(an)*t,Y+np.sin(an)*t,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
    L/=L.std(); f=f*(1+.030*L[...,None])
    x=np.clip(f/255,0,1); x=np.clip((x-.015)*1.10,0,1)**.97; lum=x.mean(2,keepdims=True); x=lum+(x-lum)*1.14; sh=(1-lum)**2; x=x+sh*np.array([.012,.0,.010])+lum**2*np.array([-.045,-.004,.02])
    d=np.hypot((X-256)/300,(Y-236)/310)[...,None]; x=x*np.clip(1.12-.62*np.clip(d-.35,0,1)**1.25,0,1.1); x=np.clip(x,0,1)
    o=cv2.resize((x*255).astype(np.uint8),(size,size),interpolation=cv2.INTER_AREA); b=cv2.GaussianBlur(o,(0,0),.9); o=cv2.addWeighted(o,1.45,b,-.45,0); cv2.imwrite(dst,o,[cv2.IMWRITE_WEBP_QUALITY,q])
if __name__=='__main__':
    os.makedirs('out',exist_ok=True); tot=0
    for p in sorted(glob.glob('raw/*.png')):
        d='out/'+os.path.basename(p)[:-4]+'.webp'; paint(p,d); cv2.imwrite(d[:-4]+'png',cv2.imread(d)); tot+=os.path.getsize(d)
    print('toplam KB',tot//1024)
