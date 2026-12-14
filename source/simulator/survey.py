"""Register UC Davis facilities records, pedestrian approaches and USGS roof returns."""
import json, sys, math
from pathlib import Path
import numpy as np, laspy, shapely as sh
from shapely.geometry import Polygon,Point
sys.path.insert(0,'../data')
from inspectdata import xy
data=json.load(open('../map.json'))
def polygon(p):
    return Polygon(np.array(p[0]).reshape(-1,2)/4,[np.array(h).reshape(-1,2)/4 for h in p[1:]]).buffer(0)
def cloud(cache):
    # Local east/south coordinates use the same scale as prepare.py.
    for path in sorted(Path(cache).glob('*.laz')):
        las=laspy.read(path)
        x=(np.degrees(np.array(las.x)/6378137)+121.754)*87150
        z=(38.54-np.degrees(np.arctan(np.sinh(np.array(las.y)/6378137))))*111000
        c=np.asarray(las.classification)
        ok=(abs(x+350)<2220)&(abs(z-200)<1820)&((c==1)|(c==2)|(c==6))
        yield np.column_stack((x[ok],z[ok],np.array(las.z)[ok],c[ok])).astype('f')
P=np.concatenate(list(cloud(sys.argv[1])))
def key(x,y):return np.floor(x/100).astype(int)*1000+np.floor(y/100).astype(int)
keys=key(*P.T[:2]);idx=np.argsort(keys);P=P[idx];keys=keys[idx]
def roof(poly):
    x,z,X,Z=poly.bounds
    if Z<730:return
    cells=[]
    for a in range(math.floor((x-22)/100),math.floor((X+22)/100)+1):
        for b in range(math.floor((z-22)/100),math.floor((Z+22)/100)+1):
            i=a*1000+b
            cells.append(P[keys.searchsorted(i):keys.searchsorted(i+1)])
    px,pz,y,c=np.concatenate(cells).T
    if len(y)<32:return
    ground=y[(c==2)&sh.contains_xy(poly.buffer(21),px,pz)]
    inside=sh.contains_xy(poly.buffer(-.8),px,pz)
    if ground.size<20 or inside.sum()<max(15,poly.area*.13):return
    above=y[inside]-np.median(ground)
    low,h,hi=np.percentile(above,[20,53,85])
    if not 2.3<h<40 or low<1.7 or hi-low>max(h*.65,3.7):return
    return [round(float(n),2) for n in (low,h,hi)]
raw=json.load(open('../data/Community_Basemap_Buildings2_MapServer_0.json'))['features']
records=[];centers=[]
for item in raw:
    rings=item.get('geometry',{}).get('rings',[])
    if not rings:continue
    pol=max((Polygon(list(map(xy,r))) for r in rings if len(r)>=4),key=lambda p:p.area)
    if pol.is_empty:continue
    records.append({k.split('.')[-1]:v for k,v in item['attributes'].items()})
    centers.append(pol.centroid)
tree=sh.STRtree(centers)
pavement=[polygon(p) for k in ('Ped_Only','Shared_w/Bike') for p in data['m'][k]]
paths=sh.STRtree(pavement)
out=[]
for v in data['b']:
    pol=max(map(polygon,v['p']),key=lambda p:p.area)
    rec={}
    center=Point(v['x'],v['z']);i=tree.nearest(center)
    if centers[i].distance(center)<2:
        r=records[i]
        for k,field in [('levels','Floors'),('style','Style'),('use','Building_U'),('ft','Height')]:
            if r.get(field) and r[field]!='0':rec[k]=r[field]
    lidar=roof(pol)
    if lidar:rec['roof']=lidar
    if v['a']>=45:
        # Rank candidate doors by distance to mapped paths. Reject interior courts.
        candidates=[]
        for part in v['p']:
            ring=part[0]
            for j in range(2,len(ring),2):
                x,z,X,Z=[q/4 for q in ring[j-2:j+2]]
                length=math.hypot(X-x,Z-z)
                if length<3:continue
                for u in ([.25,.5,.75] if length>14 else [.5]):
                    point=Point(x+(X-x)*u,z+(Z-z)*u)
                    dist=pavement[paths.nearest(point)].distance(point)
                    candidates.append((dist+abs(u-.5)*3+11/length,round(x*4),round(z*4),u))
        if candidates:rec['door']=min(candidates)[1:]
    out.append(rec)
json.dump(out,open('survey.json','w'),separators=(',',':'))
for k in ['roof','door','levels','style','use']:print(k,sum(k in a for a in out))
for a,v in list(zip(out,data['b']))[:210]:
    if 'roof' in a:print(v['n'],v['h'],a['roof'])
