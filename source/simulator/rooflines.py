"""Create inferred hip roofs by insetting mapped eaves in the local metric grid."""
import json,re,numpy as np
from shapely.geometry import Polygon,MultiPolygon
from shapely.ops import triangulate
from shapely import get_parts
data=json.load(open('../map.json'))
fac=json.load(open('survey.json'))
out={}
for i,(b,s) in enumerate(zip(data['b'],fac)):
    if b['a']<32:continue
    if not (re.search('^(Russell Park|Primero Grove|La Rue Park|Colleges at La Rue|Regan |Davis 1440|The Grove|West Village Ramble|West Village Solstice|Dairy |Animal Resource|Animal Husbandry|Equestrian Center|South Campus Field|Swine |Poultry |Vet Med Pens)',b['n']) or s.get('style')=='Craftsman'):continue
    if re.search('Silo|Dutton|Shed|Barn|Storage|Mechanical|Trailer|Temp|Garage',b['n']) and b['n']!='The Barn':continue
    faces=[]
    for p in b['p']:
        poly=Polygon(np.array(p[0]).reshape(-1,2)/4,[np.array(h).reshape(-1,2)/4 for h in p[1:]]).buffer(0).simplify(.32)
        if poly.area<20:continue
        # Roofs use the exterior edge as a hard break. Subsequent insets form ridges.
        top=poly.buffer(.33,join_style=2,mitre_limit=1.7)
        pitch=.4 if b['n'].startswith(('Russell','Primero')) or s.get('style')=='Craftsman' else .245
        if b['n']=='Equestrian Center Covered Arena':pitch=.151
        rise=0
        for offset in [1.3,2.6,4.1,6,8.5,12,18,24,29]:
            nxt=poly.buffer(-offset,join_style=2).simplify(.09)
            if nxt.is_empty:break
            if (offset>8.5 and b['n']!='Equestrian Center Covered Arena'):break
            high=offset*pitch
            for seg in get_parts(top.difference(nxt)):
                for tri in triangulate(seg):
                    if not seg.covers(tri.representative_point()):continue
                    for x,z in list(tri.exterior.coords)[:3]:
                        h=high if nxt.boundary.distance(__import__('shapely').Point(x,z))<.02 else rise
                        faces.extend([round(10*(x-b['x'])),round(100*h),round(10*(z-b['z']))])
            top=nxt;rise=high
        for seg in get_parts(top):
            for tri in triangulate(seg):
                if seg.covers(tri.representative_point()):
                    for x,z in list(tri.exterior.coords)[:3]:
                        faces.extend([round(10*(x-b['x'])),round(100*rise),round(10*(z-b['z']))])
    if faces:out[i]=faces
print(len(out),'roof meshes')
json.dump(out,open('rooflines.json','w'),separators=(',',':'))
