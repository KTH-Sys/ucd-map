import json,math
from shapely.geometry import Polygon,Point,LineString,box
from shapely.ops import unary_union
from shapely.prepared import prep
d=json.load(open('../map.json'))
def geom(p):
 a=[[(x/4,y/4) for x,y in zip(r[::2],r[1::2])] for r in p]
 return Polygon(a[0],a[1:]).buffer(0)
walls=unary_union([geom(p) for v in d['b'] for p in v['p']]+[geom(p) for p in d['m']['water']])
paths=unary_union([geom(p) for k in ('Street','Ped_Only','Shared_w/Bike') for p in d['m'][k]])
lamps=[];grid=set()
avoid=prep(walls.buffer(2))
for kind in ('Shared_w/Bike','Street','Ped_Only'):
 for area in d['m'][kind]:
  for r in area:
   path=LineString([(x/4,y/4) for x,y in zip(r[::2],r[1::2])])
   if path.length<28: continue
   n=round(path.length/(32 if kind!='Ped_Only' else 41))
   for i in range(n):
    pt=path.interpolate((i+.25)/n,normalized=True)
    x,y=round(pt.x),round(pt.y)
    if (x//17,y//17) in grid or avoid.contains(pt):continue
    grid.add((x//17,y//17));lamps.append([x,y])
print('lights',len(lamps))
json.dump(lamps,open('lights.json','w'),separators=(',',':'))
walls=prep(walls);paths=prep(paths)
for z in range(-220,-20,5):
 print(z,''.join('#' if walls.contains(Point(x,z)) else '.' if paths.contains(Point(x,z)) else ' ' for x in range(295,500,3)))
