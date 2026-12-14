import json,glob,collections,math
features=[p for f in glob.glob('/private/tmp/davis-bike-locations*.json') for p in json.load(open(f))['features']]
print(len(features),collections.Counter(p['attributes']['rack_status'] for p in features))
points=[]
for p in features:
 a=p['attributes'];g=p.get('geometry')
 if not g or a['rack_status']!='Existing':continue
 x,z=round((g['x']+121.754)*87150,1),round((38.54-g['y'])*111000,1)
 if -2180<x<1490 and -1120<z<1670:points.append([x,z,a.get('rack_spaces') or 4])
racks=[]
for x,z,n in sorted(points,key=lambda p:-p[2]):
 if any((x-i)**2+(z-j)**2<12.5 for i,j,k,a in racks):continue
 ds,ang=min([((x-i)**2+(z-j)**2,math.atan2(j-z,i-x)) for i,j,f in points if .2<(x-i)**2+(z-j)**2<22]+[(25,-.216)])
 racks.append([x,z,min(8,max(3,int(n/2))),round(ang,2)])
json.dump(racks,open('racks.json','w'),separators=(',',':'));print(len(racks));print([v for v in racks if 370<v[0]<460 and -200<v[1]<5][:12])
