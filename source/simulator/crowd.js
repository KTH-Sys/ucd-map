import * as T from 'three'
import paths from './walkways.json'
// Animated figures on straight portions of the mapped pedestrian network.
export function pedestrians(scene,height){
 let seed=57391
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
 const pick=a=>a[Math.floor(rnd()*a.length)]
 const people=[]
 for(const [x,z,u,v] of paths){
  const len=Math.hypot(x-u,z-v),dx=(u-x)/len,dz=(v-z)/len
  let start=0,best=0,at=0
  for(let j=0;j<=len+1;j++){
   if(j>len||height(x+j*dx,z+j*dz)){
    if(j-start>best){best=j-start;at=start}
    start=j+1
   }
  }
  if(best<16)continue
  const count=best>70&&rnd()<.5?2:1
  for(let i=0;i<count;i++){
   people.push({x:x+(at+1)*dx,z:z+(at+1)*dz,dx,dz,l:best-2,
    speed:1.03+rnd()*.58,travel:rnd()*(best-2)*2,scale:.915+rnd()*.16,
    skin:pick([0xa66340,0xe2ad86,0xc8865f,0xefc59e,0x834b35,0x613f32]),
    hair:pick([0x211b18,0x38231a,0x15151a,0x7c573b,0x35251f,0xc39c68]),
    top:pick([0x27426a,0xe5e6e5,0xb35945,0x213757,0xefb943,0x507775,0x9b9897,0x384031,0x22242c,0xedd7bf,0x92839e]),
    pants:pick([0x334764,0x33343c,0x303037,0x50759a,0xb4a389,0x484846]),
    bag:pick([0x252631,0x382e2b,0x334a5f,0x703230,0x545749,0,0]),
    shoes:pick([0xe8e1d5,0x25252b,0xecece2]),cap:rnd()<.19,long:rnd()<.37,shorts:rnd()<.16})
  }
 }
 const cap=128,dummy=new T.Object3D(),color=new T.Color()
 function batch(geo,n,material=new T.MeshLambertMaterial()){
  const mesh=new T.InstancedMesh(geo,material,n*cap)
  mesh.frustumCulled=false;mesh.count=0;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.userData.live=true;scene.add(mesh);return mesh
 }
 const round=batch(new T.SphereGeometry(.5,10,8),17)
 const cloth=batch(new T.CylinderGeometry(.48,.52,1,10),13)
 const tip=batch(new T.CylinderGeometry(.54,.41,1,10),10)
 const shadow=batch(new T.CircleGeometry(.5,12),1,new T.MeshBasicMaterial({transparent:true,opacity:.29,depthWrite:false}))
 const meshes=[round,cloth,tip,shadow]
 const xaxis=new T.Vector3(),origin=new T.Vector3()
 let rot=0,size=1
 function put(mesh,c,x,y,z,w,h,d,r=0,s=0){
  dummy.position.set(x,y,z).multiplyScalar(size).applyAxisAngle(xaxis,rot).add(origin)
  dummy.rotation.set(r,rot,s,'YXZ');dummy.scale.set(w*size,h*size,d*size)
  dummy.updateMatrix();mesh.setMatrixAt(mesh.count,dummy.matrix);mesh.setColorAt(mesh.count++,color.set(c))
 }
 xaxis.set(0,1,0)
 function limb(mesh,c,x,y,z,l,w,a){
  put(mesh,c,x,y-.5*l*Math.cos(a),z-.5*l*Math.sin(a),w,l+.035,w,a)
 }
 return (dt,pos,enabled)=>{
  for(const m of meshes)m.count=0
  if(!enabled||pos.y>165)return
  const list=[]
  for(const p of people){
   p.travel=(p.travel+dt*p.speed)%(2*p.l)
   const t=Math.min(p.travel,2*p.l-p.travel)
   p.px=p.x+p.dx*t;p.pz=p.z+p.dz*t
   p.dist=(p.px-pos.x)**2+(p.pz-pos.z)**2
   if(p.dist<130**2&&p.dist>1.6)list.push(p)
  }
  list.sort((a,b)=>a.dist-b.dist)
  for(const p of list.slice(0,cap)){
   origin.set(p.px,.029,p.pz);size=p.scale
   const phase=p.travel*4.23/size,step=Math.sin(phase),y=.93+.028*Math.cos(phase*2)
   // Turn over the last metre at each end of the path.
   rot=Math.atan2(-p.dx,-p.dz)+Math.PI*(T.MathUtils.smoothstep(p.travel,p.l-.6,p.l+.6)+T.MathUtils.smoothstep(p.travel,2*p.l-1.2,2*p.l))
   const near=p.dist<55**2
   put(shadow,0x100f0e,0,.044,0,.58,1.05,1,-Math.PI/2)
   put(round,p.pants,0,y,0,.355,.244,.244)
   put(tip,p.top,0,y+.272,-.025,.415,.54,.261,-.081)
   put(round,p.top,0,y+.482,-.045,.441,.208,.26)
   put(cloth,p.skin,0,y+.59,-.058,.116,.132,.113)
   put(round,p.skin,0,y+.722,-.08,.207,.269,.228)
   put(round,p.hair,0,y+.787,-.057,.218,.175,.233)
   if(p.long)put(round,p.hair,0,y+.68,.014,.231,.367,.166)
   if(near){
    put(round,p.skin,0,y+.716,-.188,.044,.058,.043)
    for(const s of [-1,1])put(round,0x372b24,s*.042,y+.743,-.184,.017,.013,.012)
    if(p.cap){put(round,p.top,0,y+.822,-.075,.238,.125,.264);put(round,p.top,0,y+.8,-.205,.196,.024,.173)}
   }
   if(p.bag){
    put(round,p.bag,0,y+.32,.144,.347,.479,.236,.08)
    put(cloth,p.bag,0,y+.27,.151,.327,.302,.208,.08)
    if(near)put(round,p.bag,0,y+.229,.22,.29,.204,.163)
   }
   for(const s of [-1,1]){
    const upper=.38*step*s+.063,knee=upper-.105-.69*Math.max(0,Math.cos(phase)*s)
    const ky=y-.424*Math.cos(upper),kz=-.424*Math.sin(upper)
    limb(tip,p.pants,.093*s,y,0,.424,.166,upper)
    limb(tip,p.shorts?p.skin:p.pants,.093*s,ky,kz,.415,.126,knee)
    put(round,p.shoes,.093*s,Math.max(.055,ky-.415*Math.cos(knee)),kz-.415*Math.sin(knee)-.053,.144,.134,.284,knee*.26)
    const arm=-.35*step*s-.16,elbow=arm+.48,ay=y+.48-.3*Math.cos(arm),az=-.041-.3*Math.sin(arm)
    limb(cloth,p.top,s*.211,y+.48,-.041,.3,.124,arm)
    limb(tip,p.shorts?p.skin:p.top,s*.222,ay,az,.252,.094,elbow)
    put(round,p.skin,s*.222,ay-.3*Math.cos(elbow),az-.3*Math.sin(elbow),.084,.147,.1,elbow)
    if(near&&p.bag)put(cloth,p.bag,.128*s,y+.423,-.124,.049,.308,.063,-.37)
   }
  }
  for(const m of meshes){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
 }
}
