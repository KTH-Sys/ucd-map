import * as T from 'three'
import {scene,m} from './scene.js'
import {vehicle} from './models.js'
import timetable from './transit.json'
const $=id=>document.getElementById(id)
$('settings').insertAdjacentHTML('beforeend','<label>Simulated cars<input type="checkbox" id="cars" checked></label><label>Unitrans<select id="buses"><option value="clock">Timetable</option><option value="demo">Demo</option><option value="off">Off</option></select></label><p id="busInfo"></p><p id="roads"></p>')
$('about').insertAdjacentHTML('beforeend','<p>Cars are simulated. Red buses follow published Unitrans route shapes. Positions between scheduled stops are estimates. Use the clock panel to preview routes when service is over. The local launcher adds Caltrans incident reports.</p>')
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
 let i=1;while(i<p.length-1&&dist[i]<d)i++
 const a=p[i-1],b=p[i],r=(d-dist[i-1])/Math.max(.01,dist[i]-dist[i-1]),dx=b[0]-a[0],dz=b[1]-a[1],angle=Math.atan2(dx,-dz)
 o.position.set(a[0]+dx*r+side*Math.cos(angle),0,a[1]+dz*r+side*Math.sin(angle))
 o.rotation.y=-angle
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
 if($('buses').value==='demo'){
 active=[];const seen=new Set()
 for(const trip of trips){const [id,r,s,e,k]=trip;if(seen.has(r))continue
 if(!routes[patterns[k][0]].p.some(([x,z])=>Math.abs(x)<700&&Math.abs(z)<700))continue
 seen.add(r);active.push(trip)}
 }
 if($('buses').value==='off')active=[]
 usingGPS=!!tracked&&Date.now()<expiry&&$('buses').value==='clock'
 if(usingGPS)active=tracked
 $('buses').options[0].text=tracked&&Date.now()<expiry?'Live GPS':'Timetable'
 while(fleet.length<active.length){const o=vehicle(true,0xd02832);scene.add(o);fleet.push(o)}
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
 if(usingGPS){
 const v=active[i],o=fleet[i]
 o.position.set((v.lng+121.754)*87150,0,(38.54-v.lat)*111000);o.rotation.y=-(v.bearing||0)*Math.PI/180
 o.userData.line=v.route||'B';o.visible=Math.abs(o.position.x+350)<2080&&Math.abs(o.position.z-200)<1680
 if(o.visible)count++
 continue
 }
 const [,route,start,end,j]=active[i],o=fleet[i],[key,stops]=patterns[j],road=routes[key]
 const demo=$('buses').value==='demo'
 const time=demo?(now+i*8)%Math.max(1,end-start):sec+now-last-start
 let k=1;while(k<stops.length-1&&stops[k][0]<time)k++
 const [a,x]=stops[k-1],[b,y]=stops[k]
 const distance=T.MathUtils.lerp(road.dist[x],road.dist[y],T.MathUtils.clamp((time-a)/Math.max(.1,b-a),0,1))
 along(road,distance,o,1.4);o.userData.line=route
 o.visible=Math.abs(o.position.x+350)<2080&&Math.abs(o.position.z-200)<1680
 if(o.visible)count++
 }
 const msg=usingGPS?count+' buses in map area · Live GPS':$('buses').value==='demo'?'Demo · simulated bus service':$('buses').value==='off'?'Bus layer off':day>timetable.end?'Schedule expired · try Demo':count+' buses in map area · timetable estimates'
 const badge=usingGPS?'Unitrans · GPS':$('buses').value==='demo'?'Unitrans · Demo':$('buses').value==='off'?'':day>timetable.end?'Timetable expired':'Unitrans · Estimated'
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
