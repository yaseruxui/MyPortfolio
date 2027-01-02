import numpy as np
from PIL import Image
from scipy import ndimage as nd
W='/home/user/MyPortfolio/portfolio/public/images/'; O='site/'
im=Image.open(W+'yaser.webp').convert('RGB'); a=np.asarray(im)/255.
m=np.asarray(Image.open('/tmp/m/matte.png'))/255.; d=np.asarray(Image.open('/tmp/m/depth.png'))/255.
alb=np.clip(a*1.9,0,1)**.68
mb=np.clip((nd.gaussian_filter(m,2.2)-.38)/.4,0,1)
alb=np.concatenate([alb,mb[...,None]],2)
Image.fromarray((alb*255).astype('uint8'),'RGBA').save(O+'yaser.webp',quality=88)
# relief: a dome from the silhouette + the depth model + fine skin/fabric detail
dist=nd.distance_transform_edt(m>.5); dome=np.sqrt(np.clip(1-(1-np.clip(dist/260,0,1))**2,0,1))
hd=nd.gaussian_filter(np.where(m>.5,d,np.median(d[m>.5])),9)
lum=a.mean(2)**.5; fine=nd.gaussian_filter(lum,1.6)-nd.gaussian_filter(lum,14)
h=nd.gaussian_filter(dome,14)*150+hd*190+fine*26
gy,gx=np.gradient(h); n=np.stack([-gx,gy,np.full_like(h,1.0)],2); n/=np.linalg.norm(n,axis=2,keepdims=True)
Z=(nd.gaussian_filter(dome,14)*.6+hd*.6)*m
out=np.concatenate([n*.5+.5,np.clip(Z,0,1)[...,None]],2)
# depth travels separately: alpha would premultiply the normals away
Image.fromarray((out[...,:3]*255).astype('uint8')).resize((683,1024),3).save(O+'normal.webp',quality=92)
Image.fromarray((out[...,3]*255).astype('uint8')).resize((341,512),3).save(O+'depth.webp',quality=90)
B=W+'work/'
for s,n_,x0,y0,x1,y1 in(('sekaa','sekaa-app/06',741+41-1,20+36,741+399-1,20+811),('dhofar','dhofar-seasons/01',370+36,100+34,370+397,100+814),('silana','silana/07',380+38,120+26,380+401,120+815)):
    Image.open(B+n_+'.webp').convert('RGB').crop((x0,y0,x1,y1)).resize((540,1170),3).save(f'{O}{s}.webp',quality=90)
T=W+'try/'
for s,k in(('sekaa','sekaa-app'),('dhofar','dhofar-seasons')):
    for j,i in((1,3),(2,5 if s=='dhofar' else 2)): Image.open(f'{T}{k}-{i}.webp').convert('RGB').save(f'{O}{s}{j}.webp',quality=90)
for j,x0 in((1,1),(2,0)): pass
