import {busModel} from './unitrans.js'
import * as T from 'three'
import {scene,m} from './scene.js'
import {vehicle} from './models.js'
import timetable from './transit.json'
const $=id=>document.getElementById(id)
$('settings').insertAdjacentHTML('beforeend','<label>Simulated cars<input type="checkbox" id="cars" checked></label><label>Unitrans<select id="buses"><option value="clock">Timetable</option><option value="demo" selected>Simulation</option><option value="off">Off</option></select></label><p id="busInfo"></p><p id="roads"></p>')
$('about').insertAdjacentHTML('beforeend','<p>Cars are simulated. Single-deck buses, a vintage London double-decker on G and modern double-deckers on G, J and V follow published Unitrans route shapes. Positions between scheduled stops are estimates. Simulation repeats shortened inbound and outbound runs throughout the day. Select Timetable in the clock panel for scheduled service. The local launcher adds Caltrans incident reports.</p>')
const {trips,patterns,cal,exceptions,shapes}=timetable
const pacific=new Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23',minute:'2-digit',second:'2-digit',weekday:'long'})
export function parts(){return Object.fromEntries(pacific.formatToParts(new Date()).map(({type,value})=>[type,value]))}
function line(p){
 const dist=[0]
 for(let i=1;i<p.length;i++)dist.push(dist[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]))
 return {p,dist,len:dist.at(-1)}
}
const routes=Object.fromEntries(Object.entries(shapes).map(([k,p])=>[k,line(p)]))
function along(route,d,o,side=0){
 const {p,dist}=route
 let i=1,hi=p.length-1
 while(i<hi){
  const mid=(i+hi)>>1
  if(dist[mid]<d)i=mid+1
  else hi=mid
 }
 const a=p[i-1],b=p[i],r=(d-dist[i-1])/Math.max(.01,dist[i]-dist[i-1]),dx=b[0]-a[0],dz=b[1]-a[1],angle=Math.atan2(dx,-dz)
 o.position.set(a[0]+dx*r+side*Math.cos(angle),0,a[1]+dz*r+side*Math.sin(angle))
 o.rotation.y=-angle
}
// Sample the published centerline at both axles. This lets the bus turn
// over its wheelbase instead of swinging the entire body at a route vertex.
const front={position:new T.Vector3(),rotation:{}},rear={position:new T.Vector3(),rotation:{}}
function driveBus(route,d,o,side){
 along(route,d+3.57,front)
 along(route,d-3.57,rear)
 const dx=front.position.x-rear.position.x,dz=front.position.z-rear.position.z
 const angle=Math.atan2(dx,-dz)
 o.position.lerpVectors(rear.position,front.position,.5)
 o.position.x+=side*Math.cos(angle)
 o.position.z+=side*Math.sin(angle)
 o.rotation.y=-angle
}
// Round tight corners in the repeating simulation. Keep the common
// approach and departure tangents at the berth, and leave GTFS data intact.
function drivingLine(points,arrival){
 const p=[points[0]]
 for(let i=1;i<points.length-1;i++){
  const [x,z]=points[i]
  if(arrival&&i===points.length-2){p.push(points[i]);continue}
  const controls=[points[i-1],points[i+1]].map(([a,b])=>{
   const f=Math.min(.46,9/Math.max(.01,Math.hypot(a-x,b-z)))
   return [(a-x)*f,(b-z)*f]
  })
  const [[ax,az],[bx,bz]]=controls
  for(let j=0;j<=8;j++){
   const t=j/8,u=1-t
   p.push([x+ax*u*u+bx*t*t,z+az*u*u+bz*t*t])
  }
 }
 return line([...p,points.at(-1)])
}
// Time-offset services on the campus portion of published GTFS shapes.
// Pair inbound and outbound at the terminal. Only reset at the outer ends.
const services=[]
for(const [i,r] of ['W','B','V','M','A','F','D','R','C','Z','J','G'].entries()){
 const shape=dir=>routes[r+'_'+dir+'_2026']||routes[r+'_'+dir]
 const arrival=shape('inbound'),departure=shape('outbound')
 if(!arrival||!departure)continue
 const outbound=drivingLine(departure.p,false)
 // GTFS endpoints can differ by a bus length. Use one berth for the pause
 // and align the arriving bus with its departure lane over the last few metres.
 const [x,z]=outbound.p[0],[bx,bz]=outbound.p[1]
 const approach=arrival.p.slice(0,-1)
 while(approach.length>1&&Math.hypot(approach.at(-1)[0]-x,approach.at(-1)[1]-z)<5)approach.pop()
 const scale=4/Math.max(.01,Math.hypot(bx-x,bz-z))
 const inbound=drivingLine([...approach,[x+(x-bx)*scale,z+(z-bz)*scale],[x,z]],true)
 const terminal=i%2?'MU':'SILO'
 const offset={G:99,J:88,C:68,D:46,V:25}[r]??(Math.floor(i/2)*22+(i%2)*9+4)
 for(let j=0;j<2;j++){
  const kind=r==='G'&&!j?'london':['G','J','V'].includes(r)?'modern':'single'
  services.push({r,inbound,outbound,terminal,kind,phase:(offset+j*110)%220})
 }
}
function runDemo(s,now,o){
 const {r,inbound,outbound,terminal}=s
 const t=(now+s.phase)%220-110
 const arriving=t<0,route=arriving?inbound:outbound
 const u=Math.max(0,Math.abs(t)-6)
 const dist=u<12?u*u*.25:u<30?36+(u-12)*6:144+(u-30)*11
 const d=arriving?route.len-dist:dist
 if(d<0||d>route.len){o.visible=false;return}
 driveBus(route,d,o,1.19)
 o.visible=true
 o.userData.setSign(r,arriving?terminal:'UNITRANS')
}
const traffic=[],fleet=[],palette=[0x42648a,0x973d38,0x455367,0xc0b6a0,0xf3f5f7,0x74767a]
for(const k of ['secondary','motorway','tertiary']){
 for(const r of m[k]){
 const p=[];for(let i=0;i<r.length;i+=2)p.push([r[i]/4,r[i+1]/4])
 const road=line(p)
 if(road.len<136)continue
 for(let j=0;j<Math.ceil(road.len/(k==='motorway'?78:190));j++){
 const o=vehicle(false,palette[traffic.length%palette.length]);scene.add(o)
 traffic.push({o,road,d:j*road.len/Math.ceil(road.len/(k==='motorway'?78:190)),speed:k==='motorway'?26:10,side:k==='motorway'?0:2})
 }
 }
}
let usingGPS=false,active=[],next=0,sec=0,day='',last=0
$('buses').onchange=()=>next=0
function updateTrips(now){
 const u=parts(),date=u.year+u.month+u.day
 sec=+u.hour*3600+ +u.minute*60+ +u.second;last=now
 let ids=new Set(cal.filter(c=>date>=c.start_date&&date<=c.end_date&&c[u.weekday.toLowerCase()]==='1').map(c=>c.service_id))
 for(let e of exceptions)if(e.date===date)ids[e.exception_type==='1'?'add':'delete'](e.service_id)
 active=trips.filter(([id,r,s,e])=>ids.has(id)&&sec>=s&&sec<e)
 day=date
 if($('buses').value==='demo')active=services
 if($('buses').value==='off')active=[]
 usingGPS=!!tracked&&Date.now()<expiry&&$('buses').value==='clock'
 if(usingGPS)active=tracked
 $('buses').options[0].text=tracked&&Date.now()<expiry?'Live GPS':'Timetable'
 for(let i=0;i<active.length;i++){
  const line=usingGPS?active[i].route:active[i][1]
  const kind=active[i].kind||(['G','J','V'].includes(line)?'modern':'single')
  if(fleet[i]?.userData.kind===kind)continue
  if(fleet[i])scene.remove(fleet[i])
  fleet[i]=busModel(kind);scene.add(fleet[i])
 }
 fleet.forEach(o=>o.visible=false)
 next=now+10
}
let reports=[]
async function incidents(){
 $('roads').innerHTML='<a href="https://quickmap.dot.ca.gov/" target="_blank" rel="noopener">Caltrans live traffic ↗</a>'
 if(location.protocol==='file:')return
 try{
 const r=await fetch('/incidents',{cache:'no-store'});if(!r.ok)throw Error()
 reports=await r.json()
 $('roads').innerHTML=reports.length+' nearby CHP incidents · <a href="https://quickmap.dot.ca.gov/" target="_blank" rel="noopener">QuickMap ↗</a>'
 }catch{reports=[];$('roads').prepend('Reports offline · ')}
}
incidents();setInterval(incidents,180000)
export function flow(now,dt,pos){
 if(now>=next)updateTrips(now)
 for(const car of traffic){
 car.d=(car.d+car.speed*dt)%car.road.len
 along(car.road,car.d,car.o,car.side)
 car.o.visible=$('cars').checked&&pos.distanceToSquared(car.o.position)<600000
 }
 let count=0
 for(let i=0;i<active.length;i++){
 if($('buses').value==='demo'){
  runDemo(active[i],now,fleet[i])
  if(fleet[i].visible)count++
  continue
 }
 if(usingGPS){
 const v=active[i],o=fleet[i]
 o.position.set((v.lng+121.754)*87150,0,(38.54-v.lat)*111000);o.rotation.y=-(v.bearing||0)*Math.PI/180
 o.userData.setSign(v.route||'', 'UNITRANS');o.visible=Math.abs(o.position.x+350)<2080&&Math.abs(o.position.z-200)<1680
 if(o.visible)count++
 continue
 }
 const [,route,start,end,j]=active[i],o=fleet[i],[key,stops]=patterns[j],road=routes[key]
 const time=sec+now-last-start
 let k=1;while(k<stops.length-1&&stops[k][0]<time)k++
 const [a,x]=stops[k-1],[b,y]=stops[k]
 const distance=T.MathUtils.lerp(road.dist[x],road.dist[y],T.MathUtils.clamp((time-a)/Math.max(.1,b-a),0,1))
 driveBus(road,distance,o,1.4);o.userData.setSign(route,'UNITRANS')
 o.visible=Math.abs(o.position.x+350)<2080&&Math.abs(o.position.z-200)<1680
 if(o.visible)count++
 }
 const msg=usingGPS?count+' buses in map area · Live GPS':$('buses').value==='demo'?'Simulation · single & double-deckers':$('buses').value==='off'?'Bus layer off':day>timetable.end?'Schedule expired · try Simulation':count+' buses in map area · timetable estimates'
 const badge=usingGPS?'Unitrans · GPS':$('buses').value==='demo'?'Unitrans · Simulated':$('buses').value==='off'?'':day>timetable.end?'Timetable expired':'Unitrans · Estimated'
 if($('source').textContent!==badge)$('source').textContent=badge
 if($('busInfo').textContent!==msg)$('busInfo').textContent=msg
}
export function transitMap(ctx){
 ctx.font='bold 20px DM';ctx.textAlign='center'
 for(const o of fleet)if(o.visible){
 const {x,z}=o.position;ctx.fillStyle='#e64945';ctx.beginPath();ctx.arc(x,z,14,0,Math.PI*2);ctx.fill();ctx.fillStyle='white';ctx.fillText(o.userData.line,x,z+6)
 }
 for(const [x,z] of reports){ctx.fillStyle='#ffa52e';ctx.fillRect(x-11,z-11,22,22);ctx.fillStyle='#241f18';ctx.fillText('!',x,z+7)}
}
import {positions} from './bus.js'
let tracked=null,expiry=0
async function liveVehicles(){
 if(location.protocol==='file:')return
 try{
 const r=await fetch('/vehicles',{signal:AbortSignal.timeout(12000)})
 if(r.status===204)return
 if(!r.ok)throw Error()
 tracked=positions(new Uint8Array(await r.arrayBuffer()))
 expiry=Date.now()+60000
 }catch{tracked=null}
 next=0;setTimeout(liveVehicles,30000)
}
liveVehicles()
