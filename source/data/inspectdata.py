import json,glob,collections
from shapely.geometry import Polygon,LineString,Point,MultiPolygon,box
def xy(pt):return (round((pt[0]+121.754)*87150,1),round((38.54-pt[1])*111000,1))
def read(k):
 for f in glob.glob(k+'[0-9]*.json') if k!='b' else ['Community_Basemap_Buildings2_MapServer_0.json']:
  for d in json.load(open(f))['features']:
   a={n.split('.')[-1]:v for n,v in d['attributes'].items()}
   g=d.get('geometry',{})
   if g:yield a,g
if __name__=="__main__":
 for a,g in read('b'):
  p=Polygon(list(map(xy,g['rings'][0])))
  n=(a['NAME_LC'] or '').strip()
  if -1500<p.centroid.x<1000 and -800<p.centroid.y<1200 and (p.area>1300 or any(w in n.lower() for w in ['hall','union','library','silo','center','stadium'])):
   print('%5s %5s %4s %2s %2s %2s %-4s'%(int(p.centroid.x),int(p.centroid.y),int(p.area),a['height3'],a['Height'],a['Floors'],a['Building_U'][:4]),n,'|',a['Building_Name'])
