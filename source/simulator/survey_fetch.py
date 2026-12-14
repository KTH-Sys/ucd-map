"""Cache the USGS EPT tiles intersecting the UC Davis footprints, through depth 9."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import sys,json,math,subprocess
root='https://s3-us-west-2.amazonaws.com/usgs-lidar-public/CA_SolanoCounty_1_A23/'
cache=Path(sys.argv[1]);cache.mkdir(exist_ok=True)
def get(key):
    name=cache/key.split('/')[-1]
    if not name.exists():
        tmp=name.with_suffix('.part')
        subprocess.run(['curl','-fsSL','--max-time','45','--retry','2',root+key,'-o',str(tmp)],check=True)
        tmp.replace(name)
    return name
bounds=json.loads(get('ept.json').read_text())['bounds']
targets=[]
def merc(x,z):
    return (6378137*math.radians(x/87150-121.754),6378137*math.asinh(math.tan(math.radians(38.54-z/111000))))
for b in json.load(open('../map.json'))['b']:
    for p in b['p']:
        x,z=p[0][::2],p[0][1::2]
        targets.append((*merc(min(x)/4-28,max(z)/4+28),*merc(max(x)/4+28,min(z)/4-28)))
limit=int(sys.argv[2]) if len(sys.argv)>2 else 9
def needed(key):
    d,a,b,c=map(int,key.split('-'))
    if d>limit:return False
    w=(bounds[3]-bounds[0])/(2**d)
    x,y,z=bounds[0]+a*w,bounds[1]+b*w,bounds[2]+c*w
    return z<96 and z+w>0 and any(x<=r and x+w>=l and y<=t and y+w>=s for l,s,r,t in targets)
tiles={}
def visit(key):
    for k,count in json.loads(get('ept-hierarchy/'+key+'.json').read_text()).items():
        if needed(k):
            if count==-1:visit(k)
            else:tiles[k]=count
visit('0-0-0-0')
print(len(tiles),'tiles',sum(tiles.values()),'points',flush=True)
with ThreadPoolExecutor(5) as pool:
    for i,path in enumerate(pool.map(get,['ept-data/'+k+'.laz' for k in sorted(tiles)])):
        if i%100==0:print(i,path.name,flush=True)
