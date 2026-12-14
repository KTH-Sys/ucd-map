import zipfile,csv,io,json,collections,math,sys
z=zipfile.ZipFile(sys.argv[1])
def read(n): return list(csv.DictReader(io.TextIOWrapper(z.open(n+'.txt'),encoding='utf-8-sig')))
def point(a,k):return [round((float(a[k+'_lon'])+121.754)*87150,1),round((38.54-float(a[k+'_lat']))*111000,1)]
def tm(s):
 h,m,f=map(int,s.split(':'));return h*3600+m*60+f
shapes=collections.defaultdict(list)
for a in read('shapes'):shapes[a['shape_id']].append(point(a,'shape_pt'))
stops={a['stop_id']:point(a,'stop') for a in read('stops')}
times=collections.defaultdict(list)
for a in read('stop_times'):
 if a['arrival_time']:times[a['trip_id']].append([tm(a['arrival_time']),tm(a['departure_time']),a['stop_id']])
trips=[]; patterns=[];idx={}
for a in read('trips'):
 k=a['shape_id']; t=times[a['trip_id']]
 if len(t)<2 or not shapes.get(k):continue
 start=t[0][1]; data=[(i-start,j-start,s) for i,j,s in t];key=(k,tuple(data))
 if key not in idx:
  p=shapes[k];pts=[];last=0
  for i,j,s in data:
   at=min(range(last,len(p)),key=lambda n:math.dist(p[n],stops[s]))
   pts.append([i,at])
   if j>i:pts.append([j,at])
   last=min(at+1,len(p)-1)
  idx[key]=len(patterns);patterns.append([k,pts])
 trips.append([a['service_id'],a['route_id'],start,t[-1][0],idx[key],a['trip_id']])
cal=read('calendar')
print(len(trips),len(patterns))
json.dump(dict(shapes=shapes,trips=trips,patterns=patterns,cal=cal,exceptions=read('calendar_dates'),end=read('feed_info')[0]['feed_end_date']),open('transit.json','w'),separators=(',',':'))
