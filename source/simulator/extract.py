import glob,json,math,collections
maps={}
for filename in glob.glob('../data/treepts*.json'):
 for i in json.load(open(filename))['features']:
  a=i['attributes'];g=i.get('geometry')
  if not g or a['Status']!='Alive':continue
  x=round(round((g['x']+121.754)*87150,1));z=round(round((38.54-g['y'])*111000,1))
  maps[x,z]=a.get('Genus','')
t=json.load(open('../map.json'))['t'];species=[maps.get((x,z),'') for x,z in zip(t[::3],t[1::3])]
print(collections.Counter(species).most_common(30))
print(collections.Counter(maps[x,z] for x,z in maps if 300<x<480 and -203<z<-46))
json.dump(species,open('species.json','w'),separators=(',',':'))
