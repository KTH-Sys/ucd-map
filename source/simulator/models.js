import * as T from 'three'
import {scene} from './scene.js'
import {bridgeHeight} from './arboretum.js'
const PI=Math.PI,navy='#183b70',blue='#3361ae',gold='#ffbb20',dark='#242536',white='#fffbef',pink='#f3978e'
const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(.5,18,14),tire=new T.CylinderGeometry(.5,.5,1,22),mats=new Map()
function group(parent,x=0,y=0,z=0){const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g}
function add(p,geo,c,x,y,z,w,h,d){
 if(!mats.has(c))mats.set(c,new T.MeshLambertMaterial({color:c,emissive:c,emissiveIntensity:c==='#fffecc'||c==='#ff3627'?1:.055}))
 const o=new T.Mesh(geo,mats.get(c));o.position.set(x,y,z);o.scale.set(w,h,d);p.add(o);return o
}
const box=(p,c,...a)=>add(p,cube,c,...a),oval=(p,c,...a)=>add(p,ball,c,...a)
function rod(p,c,a,b,r=.03){
 const v=new T.Vector3(...a),w=new T.Vector3(...b),m=v.clone().lerp(w,.5)
 const mesh=add(p,tire,c,m.x,m.y,m.z,r,v.distanceTo(w),r)
 mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),w.sub(v).normalize())
 return mesh
}
export const player=group(scene),body=group(player),head=group(body,0,1.46,-.055),arms=[],feet=[],wings=[],wheels=[]
oval(body,white,0,.78,0,.62,.66,.52)
oval(body,navy,0,1,0,.71,.74,.59)
oval(body,gold,0,1.26,0,.69,.17,.65)
oval(head,white,0,.11,0,.89,.79,.78)
oval(head,dark,-.21,.18,.271,.38,.45,.18)
oval(head,dark,.16,.32,.226,.23,.19,.21)
oval(head,pink,0,-.016,-.331,.65,.38,.33)
const tail=group(body,0,.73,.19)
rod(tail,white,[0,0,0],[0,-.22,.25],.065);oval(tail,dark,0,-.246,.268,.11,.16,.11)
const cloth=group(body,.28,1.235,.13)
box(cloth,gold,0,0,.29,.18,.048,.6);box(cloth,navy,0,0,.521,.184,.052,.045)
for(const s of [-1,1]){
 oval(head,dark,s*.43,.226,0,.31,.19,.17).rotation.z=.28*s
 oval(head,pink,s*.48,.226,-.057,.17,.107,.08)
 let horn=add(head,new T.ConeGeometry(.082,.265,12),'#ffe1a0',s*.264,.481,.02,1,1,1);horn.rotation.z=-s*.39
 oval(head,dark,s*.218,.181,-.313,.105,.151,.087)
 oval(head,'white',s*.21,.209,-.35,.035,.046,.037)
 oval(head,'#813f43',s*.118,.006,-.484,.057,.067,.022)
 const arm=group(body,s*.296,1.16,0);arms.push(arm)
 oval(arm,navy,0,-.17,0,.198,.435,.217);oval(arm,gold,0,-.342,0,.195,.08,.204);oval(arm,dark,0,-.428,0,.17,.192,.182)
 const leg=group(body,s*.174,.637,0);feet.push(leg)
 oval(leg,white,0,-.21,.0,.22,.54,.225);oval(leg,dark,0,-.509,-.025,.243,.25,.297)
 const wing=group(body,s*.19,1.071,.18);wings.push(wing)
 for(let i=0;i<4;i++){
 const feather=oval(wing,i===0?gold:i===3?blue:white,s*(.74-i*.093),-.048*i,.01+i*.081,1.52-i*.15,.136,.268)
 feather.rotation.y=s*(.09-i*.093);feather.rotation.z=s*.14
 }
}
// Navy jersey with curved gold and white lettering on front and back.
const label=document.createElement('canvas');label.width=768;label.height=384
const ctx=label.getContext('2d')
ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#ffffff'
ctx.font='bold 79px Arial';ctx.fillText('U C   D A V I S',384,70,605)
ctx.font='900 182px Georgia';ctx.lineWidth=14;ctx.strokeStyle='#fffcf2'
ctx.strokeText('AGGIES',384,218,695);ctx.fillStyle='#ffbd22';ctx.fillText('AGGIES',384,218,695)
ctx.fillRect(110,330,548,11)
const logo=new T.CanvasTexture(label);logo.colorSpace=T.SRGBColorSpace;logo.anisotropy=8
const print=new T.MeshBasicMaterial({map:logo,transparent:true,depthWrite:false,side:T.DoubleSide})
for(const side of [1,-1]){
 const g=new T.PlaneGeometry(1,1,36,14),p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)*.558,y=p.getY(i)*.27+.026
  p.setXYZ(i,x*side,1+y,side*(.297*Math.sqrt(1-(x/.355)**2-(y/.37)**2)+.002))
 }
 body.add(new T.Mesh(g,print))
}
const bike=group(player)
for(const z of [-.65,.65]){
 const w=group(bike,0,.36,z);wheels.push(w)
 add(w,new T.TorusGeometry(.335,.041,8,28),dark,0,0,0,1,1,1).rotation.y=PI/2
 for(let i=0;i<6;i++){const a=i*PI/6;rod(w,'#b7c3d0',[0,.32*Math.cos(a),.32*Math.sin(a)],[0,-.32*Math.cos(a),-.32*Math.sin(a)],.011)}
}
for(const [a,b] of [[[.36,.65],[.38,.07]],[[.38,.07],[.9,.25]],[[.9,.25],[.36,.65]],[[.84,.225],[.88,-.41]],[[.88,-.41],[.38,.07]],[[.36,-.65],[1.19,-.32]]])rod(bike,gold,[0,...a],[0,...b],.065)
rod(bike,dark,[-.39,1.18,-.32],[.39,1.18,-.32],.045);oval(bike,navy,0,.928,.24,.35,.118,.378)
const cart=group(player)
box(cart,navy,0,.46,0,1.62,.34,2.52);box(cart,gold,0,.75,-.95,1.65,.41,.65);box(cart,navy,0,.82,1,1.65,.55,.51)
box(cart,'#66554c',0,.75,.24,1.37,.22,.64);box(cart,'#765c46',0,1.03,.54,1.32,.61,.16)
box(cart,gold,0,2.16,0,1.83,.125,2.3)
for(const s of [-1,1]){
 for(const z of [-.88,.88]){
 rod(cart,navy,[s*.73,.68,z],[s*.73,2.16,z],.062)
 const w=group(cart,s*.78,.32,z);wheels.push(w)
 add(w,tire,dark,0,0,0,.609,.25,.609).rotation.z=PI/2
 add(w,tire,'#cfd5dc',s*.13,0,0,.356,.024,.356).rotation.z=PI/2
 }
 box(cart,'#ff3627',s*.61,.886,1.27,.24,.18,.06);box(cart,'#fffecc',s*.59,.78,-1.29,.31,.16,.04)
}

const fill=new T.PointLight(0xffebcf,8.6,6,1.3)
player.add(fill);fill.position.set(1.2,2.45,2.7)
const shadow=new T.Mesh(new T.CircleGeometry(1,24),new T.MeshBasicMaterial({color:0x050b1d,transparent:true,opacity:.41,depthWrite:false}))
shadow.rotation.x=-PI/2;scene.add(shadow)
player.userData.live=shadow.userData.live=true
let phase=0
export function pose(mode,speed,turn,time,dt,lean){
 const flying=mode==='fly',riding=mode==='bike',drive=mode==='cart'
 bike.visible=riding;cart.visible=drive
 phase+=dt*speed*(riding?2.95:2.3)
 body.scale.setScalar(drive?.81:1);body.position.set(0,flying?-.98+Math.sin(time*3)*.055:drive?.345:riding?.315:.034*Math.abs(Math.sin(phase)),riding?.13:drive?.01:0)
 body.rotation.x=flying?-.56+lean*.26:riding?-.19:0;body.rotation.z=-turn*(flying?.25:riding?.09:.035)
 head.rotation.x=flying?.38:riding?.14:0;head.rotation.y=.08*Math.sin(time*1.6)
 cloth.rotation.x=(flying?-.02:-.64)+Math.sin(time*7)*.12;cloth.rotation.y=.18*Math.sin(time*4)
 tail.rotation.z=Math.sin(time*4)*.45
 for(let i=0;i<2;i++){
 const s=i?1:-1
 wings[i].visible=flying;wings[i].rotation.z=s*(.12+Math.sin(time*6)*.24)
 arms[i].rotation.z=flying?s*1.28:s*.12
 arms[i].rotation.x=drive||riding?1.01:flying?.1:-s*Math.sin(phase)*Math.min(.65,Math.abs(speed)*.22)
 feet[i].rotation.x=drive?1.16:riding?.14+.43*s*Math.sin(phase):flying?-.41:s*Math.sin(phase)*Math.min(.72,Math.abs(speed)*.24)
 feet[i].position.y=riding?.6+s*.116*Math.cos(phase):.637
 }
 for(const w of wheels)w.rotation.x=-phase
 shadow.visible=!flying&&player.visible;shadow.position.set(player.position.x,.079+bridgeHeight(player.position.x,player.position.z),player.position.z);shadow.scale.set(drive?1:.48,drive?1.58:riding?1:.48,1)
}
export function vehicle(bus,color){
 const p=new T.Group(),w=bus?2.52:1.77,h=bus?3.12:1.43,d=bus?11.5:4.3
 box(p,color,0,h*.37,0,w,h*.53,d);box(p,0x233345,0,h*.745,0,w*.97,h*.32,d*(bus?.98:.62));box(p,bus?0xeeeae0:color,0,h*.927,0,w*.99,.13,d*(bus?1:.61))
 for(const s of [-1,1]){
 box(p,0xff3627,w*s*.36,h*.41,d*.503,.29,.23,.06);box(p,0xfffecc,w*s*.36,h*.41,-d*.503,.29,.23,.06)
 for(const j of [-1,1])add(p,tire,dark,w*.44*s,bus?.48:.32,d*.32*j,bus?.95:.61,.31,bus?.95:.61).rotation.z=PI/2
 }
 if(bus){box(p,0xfff6ec,0,1.44,0,2.56,.24,11.53);for(let z=-5;z<6;z+=1.78)box(p,color,0,2.39,z,2.48,1,.118)}
 p.userData.live=true
 return p
}
