from inspectdata import *
import re,random,math
from shapely.geometry import shape
from shapely.ops import transform,unary_union
from shapely.prepared import prep
random.seed(4)
bounds=box(-2450,-1500,1750,1900)
def pieces(p):
 if p.is_empty: return
 if p.geom_type in ('Polygon','LineString'):yield p
 elif hasattr(p,'geoms'):
  for part in p.geoms:yield from pieces(part)
def ring(r):
 return [round(t*4) for pt in r.coords for t in pt]
def flat(p):
 return [ring(p.exterior)]+[ring(h) for h in p.interiors if Polygon(h).area>3]
def poly(g):
 outer=[];inner=[]
 for r in g['rings']:
  if len(r)<4:continue
  p=Polygon(list(map(xy,r)))
  if not p.intersects(bounds):continue
  (outer if p.exterior.is_ccw else inner).append(p if p.is_valid else p.buffer(0))
 if not outer:return Polygon()
 res=unary_union(outer).intersection(bounds)
 if inner:res=res.difference(unary_union(inner))
 return res
m=collections.defaultdict(list)
def add(k,p,t=.4):
 for s in pieces(p.simplify(t)):
  if s.geom_type=='Polygon' and s.area>2:m[k].append(flat(s))
  elif s.geom_type=='LineString' and s.length>.8:m[k].append(ring(s))
campus=unary_union([poly(g) for a,g in read("boundary")])
add("campus",campus)
city=json.load(open("city.json"))
for key in ['landcover','landuse','water','transportation','building']:
 for c,g in city[key]:
  if key=='landuse' and c not in ['pitch','track','stadium']:continue
  if key=='water' and c!='swimming_pool':continue
  if c in ('service','path','pier','bridge','track') and key=='transportation':continue
  p=transform(lambda x,y:xy((x,y)),shape(g))
  if not p.is_valid:p=p.buffer(0)
  if not p.intersects(bounds):continue
  p=p.intersection(bounds)
  if key=='building':
   for part in pieces(p):
    if part.area>14 and not campus.contains(part.centroid):add('city',part,.8)
  elif key=='transportation':
   if c in ['minor','tertiary']:p=p.difference(campus.buffer(-5))
   add(c,p,1)
  else:add(c,p,.7)
for a,g in read('roads'):add(a['TYPE'],poly(g),.28)
for a,g in read('water'):add('water',poly(g),.35)
for a,g in read('sports'):
 for line in g['paths']:add('lines',LineString(list(map(xy,line))),.35)
trees=[]
for a,g in read('treepts'):
 x,z=xy([g['x'],g['y']])
 if not bounds.contains(Point(x,z)) or a['Status']!='Alive':continue
 h={'< 16 Feet':4,'16 - 33 Feet':7,'34 - 50 Feet':10,'51 - 66 Feet':12,'67 - 85 Feet':14}.get(a['Height_ft'],15 if a['Height_ft'] else 6)
 trees.extend([round(x),round(z),-h if a['Genus'] in ['Pinus','Sequoia','Cedrus','Cupressus','Picea'] else h])
buildings=[]
for a,g in read("b"):
 p=poly(g).simplify(.32)
 if p.area<6:continue
 name=(a['NAME_LC'] or '').strip()
 if not name or '*' in name:name=(a['Building_Name'] or name or '').strip().rstrip('*')
 use=a['Building_U']
 cat={'Academic & Administration':0,'Housing':1,'Faculty/Staff Housing':1,'Athletics & Recreation':4}.get(use,5)
 if re.search(r'Library|Dining Commons|Memorial Union|^Silo|Student (Health|Community|Services|Affairs)|Tercero Community|Segundo Services|Buehler Alumni|Coffee House|University Hotel|International Center|Dutton Hall|North Hall|South Hall|Conference Center|Freeborn Hall',name):cat=2
 if re.search(r'^Art |Shrem|Music|CFA Mondavi|Wyatt Pavilion|Pitzer Center|Wright Hall|Museum|Theatre|Design Center',name):cat=3
 if 'Stadium' in name:cat=4
 aliases={'CFA Mondavi':'Mondavi Center','Shrem Museum of Art':'Manetti Shrem Museum','Activities and Recreation Center':'Activities and Recreation Center','Silo':'The Silo','University Hotel':'Hyatt Place UC Davis'}
 short={'Activities and Recreation Center':'ARC','Memorial Union':'MU','Teaching and Learning Complex':'TLC','Student Community Center':'SCC','Social Sciences & Humanities':'Death Star SSH','University Credit Union Center':'Pavilion UCC','King Hall':'Law School','Silo':'Silo Union','Mrak Hall':'Administration','Shields Library':'Peter J. Shields Library','Katherine Esau Science Hall':'Sciences Lecture Hall','UC Davis Health Stadium North':'Aggie Stadium','Shrem Museum of Art':'Jan Shrem and Maria Manetti Shrem Museum of Art'}
 n=aliases.get(name,name)
 h=a['height3'] or a['height2'] or (a['LEVELS'] or a['Floors'] or (3 if p.area>800 else 1))*12
 year=(a['Constructed'] or '')[-4:]
 if not year.isdigit() or int(year)<1850 or int(year)>2026:year=''
 pt=max(pieces(p),key=lambda b:b.area).centroid
 buildings.append(dict(n=n,c=cat,h=round(min(125,max(9,h))*.3048,1),x=round(pt.x),z=round(pt.y),p=[flat(part) for part in pieces(p) if part.area>2],a=round(p.area),y=year,s=short.get(name,''),r=a['Campus'] or '',l=a['Levels'] if 'Levels' in a else a['LEVELS'] or 0))
buildings.sort(key=lambda b:-b['a'])
print(len(buildings),len(trees)//3,collections.Counter(b['c'] for b in buildings),{k:len(v) for k,v in m.items()})
json.dump(dict(m=m,b=buildings,t=trees),open('../map.json','w'),separators=(',',':'))
