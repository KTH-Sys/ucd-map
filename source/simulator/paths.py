"""Select walkable paths inside the UC Davis GIS pedestrian and shared pavement."""
import numpy as np, shapely as s, json
from shapely.geometry import Polygon
d=json.load(open('../map.json'))
def shapes(pp):
    return [Polygon(np.array(p[0]).reshape(-1,2)/4,[np.array(r).reshape(-1,2)/4 for r in p[1:]]).buffer(0) for p in pp]
m=d['m']
walk=s.union_all(shapes(m['Ped_Only']+m['Shared_w/Bike']))
water=s.union_all(shapes(m['water']))
houses=s.union_all(shapes([p for b in d['b'] for p in b['p']]))
safe=walk.difference(houses.buffer(.6)).difference(water.buffer(.8)).buffer(-.36)
s.prepare(safe)
x0,z0=-1850,-810
mask=s.contains_xy(safe,np.arange(x0,1030)[None,:],np.arange(z0,1450)[:,None])
for x,z,*rest in np.array(d['t']).reshape(-1,3).tolist()+json.load(open('fixtures.json'))+[[356,30],[403,254],[431,396],[522,-207],[528,88]]:
    if x0<x<1030 and z0<z<1450:mask[round(z)-z0-1:round(z)-z0+2,round(x)-x0-1:round(x)-x0+2]=False
def diagram(x,z,w,h,step=3):
    xx=np.arange(x,x+w,step)[None,:]
    zz=np.arange(z,z+h,step)[:,None]
    a=np.full((zz.shape[0],xx.shape[1]),' ')
    for obj,char in [(walk,'.'),(s.union_all(shapes(m['Street'])),'='),(water,'~'),(houses,'#')]:
        s.prepare(obj);a[s.contains_xy(obj,xx,zz)]=char
    for tx,tz,l in np.array(d['t']).reshape(-1,3):
        i,j=round((tz-z)/step),round((tx-x)/step)
        if 0<=i<len(a) and 0<=j<len(a[0]):a[i,j]='T'
    for i,row in enumerate(a):print(z+i*step,''.join(row))
if __name__=='__main__':
    rng=np.random.default_rng(135)
    z,x=np.where(mask)
    weights=1.+4*((x+x0>-610)&(x+x0<680)&(z+z0>-530)&(z+z0<600))
    ix=rng.choice(len(z),14000,p=weights/weights.sum())
    x=x[ix];z=z[ix]
    # Vectorised ray casts from points on paths. Choose the longest traversable leg.
    best=np.zeros(len(x));ends=np.zeros((len(x),2,2))
    for a in np.arange(36)*np.pi/36:
        dx,dz=np.cos(a),np.sin(a)
        runs=[]
        for direction in [-1,1]:
            run=np.zeros(len(x),int)
            for j in range(1,86):
                ii=np.flatnonzero(run==j-1)
                xx=x[ii]+round(j*dx*direction);zz=z[ii]+round(j*dz*direction)
                ok=(xx>0)&(xx<mask.shape[1])&(zz>0)&(zz<mask.shape[0])
                run[ii[ok][mask[zz[ok],xx[ok]]]]=j
            runs.append(run)
        size=sum(runs)
        take=size>best;best[take]=size[take]
        for k in [0,1]:
            ends[take,k,0]=x0+x[take]+runs[k][take]*dx*(2*k-1)
            ends[take,k,1]=z0+z[take]+runs[k][take]*dz*(2*k-1)
    routes=[];used=set()
    for i in np.flatnonzero(best>22):
        pair=np.round(ends[i],1)
        if not safe.covers(s.LineString(pair)):continue
        mid=np.mean(pair,axis=0);cell=tuple((mid//8).astype(int))
        if cell in used:continue
        used.add(cell);routes.append(pair.flatten().tolist())
    print(len(routes));json.dump(routes,open('walkways.json','w'),separators=(',',':'))
