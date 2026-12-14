import {bridgeHeight} from './arboretum.js'
import {pedestrians} from './crowd.js'
import {reference} from './references.js'
import {art,views} from './art.js'
import * as T from 'three'
import {scene,camera,renderer,b,t as treePoints,ready,skyFrame,mini,height} from './scene.js'
import {player,pose} from './models.js'
import {flow,transitMap} from './traffic.js'
import './weather.js'
import {photoInit,photoFrame,photoHud,toggle as photoToggle,street as streetToggle} from './photoreal.js'
const $=id=>document.getElementById(id),pi=Math.PI,clamp=T.MathUtils.clamp,V=T.Vector3,TAU=pi*2
const icons={info:'M12 11v5m0-9v.15M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0',search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0M16 16l5 5',down:'m5 9 7 7 7-7',up:'m5 15 7-7 7 7',x:'M6 6l12 12M6 18 18 6',plane:'M2 19 12 3l10 16-10-5zM12 14v6',walk:'M15 4a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0M5 13l2-4 5-2 4 5 4 1M12 7l-2 7 5 3 1 5m-6-8-2 5-4 2',bike:'M9 16a4 4 0 1 1-8 0 4 4 0 0 1 8 0M23 16a4 4 0 1 1-8 0 4 4 0 0 1 8 0M5 16l5-8h6l-5 8H5M19 16l-4-12h-3m-1 12L8 6H6',car:'M3 11 6 5h12l3 6v8h-3v-2H6v2H3zM3 11h18M6 14h2m8 0h2',height:'M3 20 11 5l5 9 2-3 5 9z',full:'M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5',tag:'M3 3h10l9 9-10 10-9-9ZM8 8h.1',home:'M3 10l9-8 9 8v10h-6v-7H9v7H3Z',drag:'M2 12h20m-4-4 4 4-4 4M6 8l-4 4 4 4M12 2v20m-4-4 4 4 4-4M8 6l4-4 4 4',race:'M5 22V3m0 1q4-3 8 0t8 0v10q-4 3-8 0t-8 0Z'}
function icon(id){return '<svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[id]+'"/></svg>'}
for(const el of document.querySelectorAll('[data-icon]')){el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon));if(el.title)el.setAttribute('aria-label',el.title)}
const pos=player.position,vel=new V(),dir=new V(),right=new V(),look=new V(),target=new V()
let mode='fly',yaw=-.97,pitch=-.315,carHeading=yaw,speed=0,turn=0,stick=[0,0],lift=0,scroll=0,dist=6.4,keys={},messageTimer,focus=null
let first=false,fullView=false
const camButton=$('camera')
let walkPaths
$('settings').insertAdjacentHTML('beforeend','<label>Simulated pedestrians<input type="checkbox" id="people" checked></label>')
camButton.setAttribute('aria-pressed',false)
function swapCamera(){first=!first;camButton.setAttribute('aria-pressed',first);notice(first?'First person':'Follow camera',1050)}
camButton.onclick=swapCamera
function toggleHUD(){fullView=!fullView;document.body.classList.toggle('cinema',fullView);$('hud').title=fullView?'Show controls (H)':'Hide controls (H)'}
$('hud').onclick=toggleHUD
const modes=['fly','walk','bike','cart']
function notice(msg,ms=2200){$('notice').textContent=msg;$('notice').hidden=false;clearTimeout(messageTimer);messageTimer=setTimeout(()=>$('notice').hidden=true,ms)}
photoInit(notice)
function free(x,z,rad=.52){
 if(height(x,z)>0)return false
 for(let a=0;a<TAU-.01;a+=pi/4)if(height(x+rad*Math.cos(a),z+rad*Math.sin(a))>0)return false
 return true
}
function land(x,z){
 for(let r=0;r<175;r+=1.25)for(let k=0;k<Math.max(1,r*5);k++){
 const a=k*2.4,px=x+r*Math.cos(a),pz=z+r*Math.sin(a)
 if(free(px,pz,mode==='cart'?1.4:.58))return [px,pz]
 }
 return [409,-109]
}
function reset(){
 raceStop();change('fly');pos.set(562,102,29);yaw=-.903;pitch=-.361;focus=null;dist=6.4;vel.setScalar(0)
}
function change(id){
 if(id!=='fly'&&racing)raceStop()
 mode=id;speed=0;vel.setScalar(0);carHeading=yaw;scroll=0
 const flying=mode==='fly'
 if(flying){pos.y=Math.max(pos.y,22);pitch=-.3}
 else {const [x,z]=land(pos.x,pos.z);pos.set(x,0,z);pitch=-.05}
 for(const m of modes){$(m).classList.toggle('on',m===mode);$(m).setAttribute('aria-pressed',m===mode)}
 $('lift').hidden=$('vertical').hidden=$('sep').hidden=!flying
}
for(const id of modes)$(id).onclick=()=>change(id)
$('home').onclick=reset
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{notice('Full screen unavailable in this browser')}}
$('status').onclick=()=>$('settings').hidden=!$('settings').hidden
$('help').onclick=()=>{$('about').showModal();keys={}}
$('showmap').onchange=()=>$('mini').hidden=!$('showmap').checked
$('tag').onclick=()=>{$('showlabels').checked=!$('showlabels').checked}
const extra=[{n:'Lake Spafford',x:530,z:288,s:'Spafford Lake'},{n:'Spafford Footbridge',x:501,z:403,s:'wooden bridge'},{n:'Redwood Grove',x:654,z:114,s:'T Elliot Weier Redwood Grove'},{n:'Mondavi Footbridge',x:323,z:574,s:'arch bridge'},{n:'Silo Terminal',s:'Unitrans bus buses bus station silo terminal',x:63,z:78},{n:'Memorial Union Terminal',s:'Unitrans bus station MU terminal London bus double decker G line',x:360,z:-393},{n:'The Quad',x:407,z:-111},{n:'UC Davis Arboretum',x:512,z:304,s:'arboretum arbotoreum arboretum waterway'},{n:'UC Davis Health Stadium',x:-764,z:380,s:'Aggie Stadium'},{n:'Hutchison Field',x:-494,z:-23},{n:'Russell Field',x:144,z:-596}]
for(const [name,alias] of Object.entries({'Activities and Recreation Center':'ARC','Memorial Union':'MU','Student Community Center':'SCC','Social Sciences & Humanities':'Death Star','Shields Library':'Shield Library','Teaching and Learning Complex':'TLC','Schaal Aquatic Center':'Schaal Aquatics Center swimming pool'})){
 for(const v of b)if(v.n===name)v.s=(v.s||'')+' '+alias
}
const all=[...extra,...art,...b.filter(v=>v.n)]
for(const place of all)place.photo=reference(place)
const names=['The Silo','Activities and Recreation Center','UC Davis Arboretum','Silo Terminal','Memorial Union Terminal','Bookhead','Shields Library','The Quad','Memorial Union',...art.slice(1).map(a=>a.n),'Kemper Hall','Mondavi Center','UC Davis Health Stadium','Mrak Hall','Tercero Community','Kerr Hall','Segundo Dining Commons','Manetti Shrem Museum','Student Community Center','King Hall','Bainer Hall','Hickey Gym','Hutchison Field','Pavilion Parking Structure','Teaching and Learning Complex','Tupper Hall','Russell Field']
for(const n in views)if(!names.includes(n))names.push(n)
names.push('Water Tower Domestic No. 1','Water Tower Utility No. 1');const anchors=names.map(n=>all.find(v=>v.n===n)).filter(Boolean)
// Find a clear approach to the path-facing wall and check the space
// behind the player too, since the third-person camera sits several metres back.
function walkView(v){
 const e=v.entry
 if(!e)return
 const trees=[],reach=Math.min(38,Math.max(12,v.h*1.76))
 for(let k=0;k<treePoints.length;k+=3){
  if(Math.abs(treePoints[k]-e.x)<reach+18&&Math.abs(treePoints[k+1]-e.z)<reach+18)
   trees.push([treePoints[k],treePoints[k+1],Math.min(5.1,Math.abs(treePoints[k+2])*.43)])
 }
 let best=null,score=-Infinity
 for(const r of [1,.76,1.15,.55,.36])for(const a of [0,.32,-.32,.59,-.59,.86,-.86]){
  const dx=e.nx*Math.cos(a)+e.nz*Math.sin(a),dz=e.nz*Math.cos(a)-e.nx*Math.sin(a)
  const len=reach*r,x=e.x+dx*len,z=e.z+dz*len
  if(!free(x,z,1.24))continue
  let value=-Math.abs(1-r)*32-Math.abs(a-.27)*4
  for(let d=1.55;d<len+6;d+=.58){
   const h=height(e.x+dx*d,e.z+dz*d)
   if(h>1&&h!==255&&h!==5){value-=180;break}
  }
  for(const [tx,tz,rad] of trees){
   const u=Math.min(len+5.7,Math.max(0,(tx-e.x)*dx+(tz-e.z)*dz))
   const dist=Math.hypot(tx-e.x-dx*u,tz-e.z-dz*u)
   if(dist<rad+1.55)value-=(rad+1.55-dist)*(u>len-1?7:1.6)
  }
  if(value>score){
   score=value
   best=[x,z,e.x,e.z,Math.min(.37,Math.atan2(v.h*.48-1,len))]
  }
 }
 return score> -160?best:null
}
function go(v){
 raceStop();closeSearch();focus=v;speed=0;vel.setScalar(0)
 const view=views[v.n]||(mode!=='fly'&&walkView(v))
 if(view){
  const [x,z,tx,tz,angle]=view
  change('walk')
  const [px,pz]=land(x,z)
  pos.set(px,0,pz);yaw=carHeading=Math.atan2(tx-px,pz-tz);pitch=angle
  notice(v.n,1400);return
 }
 const flyer=mode==='fly',back=flyer?Math.max(48,Math.sqrt(v.a||3000)*.98):Math.max(15,Math.sqrt(v.a||600)*.7)
 let x=v.x,z=v.z
 if(v.tower){x=v.x+54;z=v.z+39;yaw=Math.atan2(v.x-x,z-v.z)}else if(v.n==='The Quad'){x=409;z=-109;yaw=-.215}
 else{
 for(let i=0;i<32;i++){
 const a=pi+Math.floor((i+1)/2)*(i%2?1:-1)*.19635
 x=v.x+Math.sin(a)*back;z=v.z+Math.cos(a)*back
 if(flyer||free(x,z,1.4))break
 }
 if(!flyer)[x,z]=land(x,z)
 yaw=Math.atan2(v.x-x,z-v.z)
 }
 pos.set(x,flyer?v.tower?48:Math.max((v.h||16)+32,48):0,z);pitch=v.tower?flyer?-.14:.46:flyer?-.42:-.022;carHeading=yaw
 notice(v.n,1400)
}
const pins=new Map()
function marker(v){
 if(pins.has(v))return pins.get(v)
 const e=document.createElement('button');e.className='label';e.hidden=true;e.onclick=()=>go(v);$('labels').append(e);pins.set(v,e);return e
}
const q=$('q'),results=$('results')
let matches=[],idx=0
function closeSearch(){results.hidden=true;q.value='';q.blur()}
function find(){
 keys={};idx=0;const norm=s=>s.toLowerCase().replace(/[^a-z0-9]/g,''),query=norm(q.value)
 const preferred={
  stadium:'UC Davis Health Stadium',arboretum:'UC Davis Arboretum',arbotoreum:'UC Davis Arboretum',
  unitrans:'Silo Terminal',bus:'Silo Terminal',buses:'Silo Terminal',unitransbus:'Silo Terminal',
  silo:'The Silo',arc:'Activities and Recreation Center',mu:'Memorial Union',muterminal:'Memorial Union Terminal',
  scc:'Student Community Center'
 }[query]
 const rank=v=>v.n===preferred?-1:norm(v.n)===query||norm(v.s||'')===query?0:norm(v.n).startsWith(query)?1:2
 matches=query?all.filter(v=>norm(v.n).includes(query)||norm(v.s||'').includes(query)).sort((a,b)=>rank(a)-rank(b)).slice(0,35):anchors
 results.replaceChildren();results.hidden=false
 for(const [i,v] of matches.entries()){
 const el=document.createElement('button');if(!i)el.className='focus';el.textContent=v.n
 const span=document.createElement('span');span.textContent=Math.round(Math.hypot(v.x-pos.x,v.z-pos.z))+' m'
 el.append(span);el.onclick=()=>go(v);results.append(el)
 }
 if(!matches.length)results.textContent='No matching places'
}
q.onfocus=q.oninput=find
q.onkeydown=e=>{
 if(e.key==='Escape')closeSearch()
 if(e.key==='Enter'&&matches.length)go(matches[idx])
 if(e.key.startsWith('Arrow')&&matches.length){e.preventDefault();results.children[idx].className='';idx=(idx+(e.key==='ArrowUp'?-1:1)+matches.length)%matches.length;results.children[idx].className='focus';results.children[idx].scrollIntoView({block:'nearest'})}
 e.stopPropagation()
}
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#loc'))closeSearch();if(!e.target.closest('#sky'))$('settings').hidden=true})
window.onkeydown=e=>{
 if(e.metaKey||e.ctrlKey||e.altKey||$('about').open||e.target.tagName==='SELECT')return
 if(e.key==='/'){e.preventDefault();q.focus();return}
 if(e.key==='Escape'){$('settings').hidden=true;raceStop()}
 if(e.key==='Home')reset();if(e.code==='KeyC'&&!e.repeat)swapCamera();if(e.code==='KeyH'&&!e.repeat)toggleHUD()
 if(e.code==='KeyP'&&!e.repeat)photoToggle();if(e.code==='KeyV'&&!e.repeat)streetToggle()
 if(modes[+e.key-1])change(modes[+e.key-1])
 if(e.code==='Space'||e.key.startsWith('Arrow'))e.preventDefault()
 keys[e.code]=true
}
window.onkeyup=e=>delete keys[e.code]
window.onblur=()=>{keys={};stick=[0,0];lift=0}
const world=$('world')
let drag=null
world.onpointerdown=e=>{drag=e;world.setPointerCapture(e.pointerId);document.activeElement.blur()}
world.onpointermove=e=>{
 if(!drag||drag.pointerId!==e.pointerId)return
 yaw+=(e.clientX-drag.clientX)*.0046;pitch=clamp(pitch-(e.clientY-drag.clientY)*.0046,-1.4,1.17);drag=e
}
world.onpointerup=world.onpointercancel=()=>drag=null
world.onwheel=e=>{e.preventDefault();if(mode==='fly')scroll=clamp(scroll-e.deltaY*.07,-52,52);else dist=clamp(dist+e.deltaY*.01,2.8,11)}
world.oncontextmenu=e=>e.preventDefault()
const joystick=$('stick')
function steer(e){
 const r=joystick.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/(.32*r.width),y=(e.clientY-r.top-r.height/2)/(.32*r.height),scale=Math.max(1,Math.hypot(x,y))
 stick=[x/scale,-y/scale];$('knob').style.transform='translate('+stick[0]*.27*r.width+'px,'+(-stick[1]*.27*r.height)+'px)'
}
joystick.onpointerdown=e=>{joystick.setPointerCapture(e.pointerId);steer(e)}
joystick.onpointermove=e=>{if(joystick.hasPointerCapture(e.pointerId))steer(e)}
joystick.onlostpointercapture=()=>{stick=[0,0];$('knob').style.transform=''}
for(const k of ['up','down']){$(k).onpointerdown=e=>{$(k).setPointerCapture(e.pointerId);lift=k==='up'?1:-1};$(k).onlostpointercapture=()=>lift=0}
const course=[[405,55,-126],[382,52,-228],[220,63,-219],[110,52,-102],[78,40,143],[266,54,144],[452,59,36],[405,55,-126]].map(a=>new V(...a))
const hoop=new T.Mesh(new T.TorusGeometry(15,.68,9,64),new T.MeshBasicMaterial({color:0xffbe13}));hoop.userData.live=true;scene.add(hoop)
const inner=new T.Mesh(new T.TorusGeometry(14.25,.14,6,64),new T.MeshBasicMaterial({color:0xfffaad}));hoop.add(inner)
let racing=false,round=0,start=0
function raceStop(){racing=hoop.visible=false;$('target').hidden=true;$('race').classList.remove('playing');$('race').innerHTML=icon('race')+'Quad flight trial'}
function nextRing(){
 const a=course[round],last=round?course[round-1]:pos
 hoop.position.copy(a);hoop.lookAt(last);hoop.visible=true
}
$('race').onclick=()=>{
 if(racing){raceStop();return}
 change('fly');focus=null;pos.set(429,55,-20);yaw=-.22;pitch=-.04;racing=true;round=0;start=performance.now();nextRing()
 $('race').classList.add('playing');notice('Fly through 8 gold hoops · Q / E adjusts altitude',2500)
}
function raceFrame(now){
 if(!racing)return
 const t=((now-start)/1000).toFixed(1),v=course[round],distance=pos.distanceTo(v)
 $('race').textContent='Hoop '+(round+1)+'/8  ·  '+t+' s   ×'
 const bearing=Math.atan2(v.x-pos.x,pos.z-v.z)-yaw,angle=Math.atan2(Math.sin(bearing),Math.cos(bearing))
 $('target').hidden=false;$('target').textContent=(angle>.15?'↱ Right':angle<-.15?'↰ Left':'↑ Ahead')+' · '+Math.round(distance)+' m'+(Math.abs(pos.y-v.y)>8?(v.y>pos.y?' · Climb':' · Descend'):'')
 const local=hoop.worldToLocal(pos.clone())
 if(Math.abs(local.z)<3.5&&Math.hypot(local.x,local.y)<14.4){
 if(++round===course.length){
 let best=+t;try{best=Math.min(+localStorage.davisTime||Infinity,+t);localStorage.davisTime=best}catch{}
 notice('8/8 · '+t+' s · Personal best '+best+' s',6000);raceStop()
 }else nextRing()
 }
}
function move(dt,time){
 const walk=mode==='walk',fly=mode==='fly',vehicle=!fly&&!walk,boost=keys.ShiftLeft||keys.ShiftRight
 const forward=clamp(+(keys.KeyW||keys.ArrowUp||0)-(keys.KeyS||keys.ArrowDown||0)+stick[1],-1,1)
 const cross=clamp(+(keys.KeyD||keys.ArrowRight||0)-(keys.KeyA||keys.ArrowLeft||0)+stick[0],-1,1)
 const vertical=+(keys.KeyE||0)-(keys.KeyQ||0)+lift
 const blend=1-Math.exp(-dt*8)
 if(vehicle){
 const max=mode==='bike'?8:13
 speed=T.MathUtils.damp(speed,keys.Space?0:forward*max*(boost?1.55:1),keys.Space?10:2.4,dt)
 carHeading+=cross*dt*1.68*clamp(speed/2,-1,1)
 if(!drag&&Math.abs(speed)>.15)yaw+=Math.atan2(Math.sin(carHeading-yaw),Math.cos(carHeading-yaw))*blend
 vel.set(Math.sin(carHeading)*speed,0,-Math.cos(carHeading)*speed)
 }else{
 const magnitude=(fly?(boost?65:24):(boost?6:2.6))/Math.max(1,Math.hypot(cross,forward))
 let dy=fly?vertical*(boost?36:16)+scroll:0
 scroll*=Math.exp(-dt*6)
 vel.lerp(target.set((Math.sin(yaw)*forward+Math.cos(yaw)*cross)*magnitude,dy,(-Math.cos(yaw)*forward+Math.sin(yaw)*cross)*magnitude),blend)
 speed=vel.length()
 }
 if(fly){
 pos.addScaledVector(vel,dt);pos.x=clamp(pos.x,-2250,1540);pos.z=clamp(pos.z,-1290,1710)
 const h=height(pos.x,pos.z);pos.y=clamp(pos.y,h===255?3:Math.max(3,h+2.4),480)
 }else{
 const steps=Math.ceil(vel.length()*dt/.28)||1,rad=mode==='cart'?1.34:mode==='bike'?.72:.4
 for(let i=0;i<steps;i++){
 let x=pos.x+vel.x*dt/steps,z=pos.z+vel.z*dt/steps
 if(free(x,pos.z,rad))pos.x=x;else vel.x=0
 if(free(pos.x,z,rad))pos.z=z;else vel.z=0
 }
 if(vel.length()<.04)speed=0
 }
 if(!fly)pos.y=bridgeHeight(pos.x,pos.z)
 turn+=(cross-turn)*blend
 player.rotation.y=-(vehicle?carHeading:yaw)
 pose(mode,speed,turn,time,dt,pitch)
 dir.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch))
 player.visible=!first
 if(first){
 const eye=fly?0:walk?1.69:mode==='cart'?1.59:1.62
 camera.position.copy(pos);camera.position.y+=eye+(walk?.027*Math.sin(time*9)*Math.min(Math.abs(speed)/2,1):0)
 camera.lookAt(target.copy(camera.position).add(dir));camera.updateMatrixWorld();return
 }
 look.copy(pos);look.y+=fly?.36:walk?1.32:1.55
 const radius=fly?(innerWidth<650?7.2:5.8):dist*(walk?.79:1.04)
 camera.position.copy(look).addScaledVector(dir,-radius)
 camera.position.y+=fly?.57:1.14+Math.max(0,dir.y)*radius*.77
 const offset=fly?0:Math.min(1.69,radius*.145*camera.aspect)
 right.set(Math.cos(yaw),0,Math.sin(yaw))
 camera.position.addScaledVector(right,offset)
 for(let i=.75;i<radius;i+=.24){
 const a=i/radius,x=look.x+(camera.position.x-look.x)*a,z=look.z+(camera.position.z-look.z)*a,h=height(x,z)
 if(h>0&&h!==255&&h!==5&&h>look.y+(camera.position.y-look.y)*a){camera.position.lerp(look,1-Math.max(0,i-.28)/radius);break}
 }
 camera.position.y=Math.max(.48,camera.position.y)
 target.copy(look).addScaledVector(dir,4).addScaledVector(right,offset*.85)
 if(!fly)target.y-=.76+Math.max(0,dir.y)*1.4
 camera.lookAt(target);camera.updateMatrixWorld()
}
const radar=$('radar').getContext('2d'),tick=$('ticks').getContext('2d')
let mapScale=.7,lastUI=0
$('radar').onclick=e=>{
 const r=$('radar').getBoundingClientRect(),x=pos.x+((e.clientX-r.left)/r.width-.5)*420/mapScale,z=pos.z+((e.clientY-r.top)/r.height-.5)*294/mapScale
 raceStop();vel.setScalar(0);speed=0;focus=null;const [a,b]=land(clamp(x,-2250,1540),clamp(z,-1290,1710));pos.x=a;pos.z=b
}
function hud(now){
 const flying=mode==='fly'
 $('alt').textContent=(flying?Math.round(pos.y)+' m  ·  ':'')+Math.round(Math.abs(speed)*2.237)+' mph'
 const deg=(yaw*180/pi%360+360)%360
 const geo=(38.54-pos.z/111000).toFixed(6)+'%2C'+(-121.754+pos.x/87150).toFixed(6)
 $('street').href='https://www.google.com/maps/@?api=1&map_action=pano&viewpoint='+geo+'&heading='+Math.round(deg)+'&pitch='+Math.round((flying?0:pitch)*180/pi)+'&fov='+Math.round(clamp(360/pi*Math.atan(Math.tan(camera.fov*pi/360)*camera.aspect),15,120))
 
 photoHud(now,pos,yaw,pitch,flying)
 $('degree').textContent=String(Math.round(deg)%360).padStart(3,'0')+'°'
 tick.clearRect(0,0,570,70);tick.fillStyle='white';tick.textAlign='center';tick.font='700 23px DM';tick.shadowColor='#142237';tick.shadowBlur=4
 for(let i=Math.floor(deg/5)-11;i<=Math.floor(deg/5)+11;i++){
 const x=285+5.4*(5*i-deg)
 tick.fillStyle=i%9?'#fafcff':'#ffcf65'
 if(i%9===0)tick.fillText(['N','NE','E','SE','S','SW','W','NW'][(i/9+8)%8],x,23)
 tick.fillRect(x,35,2,i%3?9:17)
 }
 tick.fillStyle='#ffbf36';tick.fillRect(283,49,4,18)
 mapScale=flying?clamp(65/pos.y,.22,.85):1.46
 radar.setTransform(1,0,0,1,0,0);radar.fillStyle='#233940';radar.fillRect(0,0,420,294)
 radar.translate(210,147);radar.scale(mapScale,mapScale);radar.translate(-pos.x,-pos.z)
 radar.drawImage(mini.canvas,-2450,-1500,4200,3400)
 radar.fillStyle='#f7f1dc'
 for(const a of art){radar.beginPath();radar.ellipse(a.x,a.z,4/mapScale,5/mapScale,0,0,TAU);radar.fill()}
 transitMap(radar)
 if(racing){radar.strokeStyle='#ffbe27';radar.lineWidth=5;radar.beginPath();radar.arc(hoop.position.x,hoop.position.z,15,0,TAU);radar.stroke()}
 radar.setTransform(1,0,0,1,210,147);radar.rotate(yaw)
 radar.fillStyle='#ffca4437';radar.beginPath();radar.moveTo(0,0);radar.arc(0,0,97,-2.22,-.92);radar.fill()
 radar.fillStyle='#ffcc49';radar.strokeStyle='#132641';radar.lineWidth=3;radar.beginPath();radar.moveTo(0,-23);radar.lineTo(16,16);radar.lineTo(0,10);radar.lineTo(-16,16);radar.closePath();radar.fill();radar.stroke()
 let nearest=null,near=180
 for(const v of all){const d=Math.hypot(pos.x-v.x,pos.z-v.z);if(d<near){nearest=v;near=d}}
 const point=focus&&views[focus.n]
 const shown=point&&Math.hypot(pos.x-point[0],pos.z-point[1])<14?focus:nearest
 $('here').textContent=shown?.n||'Central Campus'
 const photo=$('photos')
 photo.hidden=!shown?.photo
 if(shown?.photo&&photo.href!==shown.photo){photo.href=shown.photo;photo.title='View reference for '+shown.n}
 for(const e of pins.values())e.hidden=true
 if(!$('showlabels').checked||racing||fullView)return
 const rects=[]
 for(const v of new Set(focus?[focus,...anchors]:anchors)){
 const d=Math.hypot(v.x-pos.x,v.z-pos.z)
 if(d<12||d>(flying?590:185))continue
 const p=new V(v.x,(v.h||0)+4,v.z).project(camera)
 if(p.z<=0||p.z>1||Math.abs(p.x)>.91||Math.abs(p.y)>.86)continue
 const x=(1+p.x)*innerWidth/2,y=(1-p.y)*innerHeight/2-22
 const name=v.tower?(v.x>0?'Arboretum Tower':'Touchdown Tower'):v.n==='Activities and Recreation Center'?'ARC':v.n
 const w=32+name.length*3.5
 if(y<104||x<w||x>innerWidth-w||y>innerHeight-142||x<320&&y<225||Math.abs(x-innerWidth*.5)<w+innerHeight*.112&&Math.abs(p.y)<.37||rects.some(r=>Math.abs(y-r.y)<53&&Math.abs(x-r.x)<r.w+w))continue
 const e=marker(v);e.hidden=false;e.textContent=name+' · '+Math.round(d)+' m';e.style.left=x+'px';e.style.top=y+'px';rects.push({x,y,w})
 if(rects.length>=5)break
 }
}
function size(){
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.55,Math.sqrt(2400000/(innerWidth*innerHeight))));renderer.setSize(innerWidth,innerHeight)
}
window.onresize=size
let previous=performance.now()
function animate(now){
 const dt=clamp((now-previous)/1000,0,.08);previous=now
 if(!$('about').open)move(dt,now/1000)
 walkPaths(dt,pos,$('people').checked);flow(now/1000,dt,pos);skyFrame(now/1000,dt);raceFrame(now)
 if(now-lastUI>65){hud(now);lastUI=now}
 photoFrame(now,pos);renderer.render(scene,camera);requestAnimationFrame(animate)
}
ready.then(()=>{walkPaths=pedestrians(scene,height);reset();size();const start=({'':'The Silo','#bookhead':'Bookhead','#shields':'Shields Library','#silo':'The Silo'})[location.hash];if(start)go(all.find(v=>v.n===start));$('wait').remove();requestAnimationFrame(animate)}).catch(e=>{$('wait').textContent=e.message})
