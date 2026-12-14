// Original scale studies of the London RT and the three-axle modern bus.
// Both face local -Z. All opaque parts are batched by material.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
export function doubleDeck(vintage,print){
 const group=new T.Group(),parts=new Map(),pi=Math.PI
 const red=vintage?0xb61620:0xc42325,royal=red,cream=0xfaf1ce,white=0xf9f8f0
 const rubber=0x19191b,glass=0x233b4d,steel=0xb9bfc3,trim=vintage?cream:white
 const half=vintage?4.16:6.38,side=vintage?1.21:1.28
 function add(col,g,x,y,z){
  g.translate(x,y,z)
  if(!parts.has(col))parts.set(col,[])
  parts.get(col).push(g.index?g.toNonIndexed():g)
 }
 function box(c,x,y,z,w,h,d,r=0){
  add(c,r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),x,y,z)
 }
 function disk(c,x,y,z,r,w,front=false){
  const g=new T.CylinderGeometry(r,r,w,22)
  if(front)g.rotateX(pi/2);else g.rotateZ(pi/2)
  add(c,g,x,y,z)
 }
 function label(name,text,x,y,z,w,h,a=0){
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),print(text,!!name))
  mesh.name=name;mesh.position.set(x,y,z);mesh.rotation.y=a;group.add(mesh)
 }
 function pane(x,y,z,w,h,a){
  const depth=.036,nx=Math.sin(a),nz=Math.cos(a)
  for(const [i,c] of [rubber,glass].entries()){
   const g=new T.BoxGeometry(w-i*.065,h-i*.065,depth).rotateY(a)
   add(c,g,x+nx*i*.018,y,z+nz*i*.018)
  }
  add(steel,new T.BoxGeometry(w-.04,.024,.01).rotateY(a),x+nx*.04,y+h*.29,z+nz*.04)
 }
 if(vintage){
  // Short bonnet, right-hand half cab, inset rear platform and rounded crown.
  box(red,0,1.45,.12,2.42,2.31,6.45,.095)
  box(red,0,3.31,0,2.43,2.44,8.32,.18)
  box(red,0,4.44,0,2.31,.35,8.01,.17)
  box(red,.66,1.48,-3.54,1.06,2.1,1.24,.095)
  box(red,-.26,.94,-3.55,.9,1.23,1.18,.14)
  box(rubber,-.26,.97,-4.155,.8,1.25,.13,.055)
  box(steel,-.26,.96,-4.225,.688,1.09,.03)
  for(let i=-7;i<=7;i++)box(rubber,-.26+i*.043,.96,-4.25,.034,1.04,.02)
  box(rubber,0,.37,-4.15,2.39,.15,.18)
  pane(.66,1.85,-4.164,.92,.9,pi)
  pane(1.19,1.85,-3.54,1.05,.9,pi/2)
  box(red,0,.45,3.67,2.35,.19,.99)
  box(red,.97,1.42,3.64,.44,2.1,1.04)
  box(red,0,1.36,4.08,2.32,1.98,.14)
  for(const x of [-1.1,.3])box(cream,x,1.38,3.86,.045,1.93,.045)
  for(let i=0;i<5;i++)box(rubber,.43,.51+i*.23,3.12+.18*i,.68,.085,.24)
  for(const s of [-1,1]){
   box(red,s*.98,.838,-3.5,.49,.24,1.22,.11)
   disk(steel,s*.926,.88,-4.118,.147,.125,true)
   disk(0xffedbd,s*.926,.88,-4.193,.111,.062,true)
   pane(s*.538,3.62,-4.163,1.01,1.13,pi)
   pane(s*.53,3.62,4.163,1.02,1.11,0)
   for(const y of [2.26,2.96,4.24])box(cream,s*1.217,y,0,.023,.055,7.99)
   box(cream,s*1.218,1.142,.116,.022,.051,6.29)
   for(let i=0;i<7;i++)pane(1.219*s,3.62,(i-3)*1.115,1.03,1.105,s*pi/2)
   for(let i=0;i<5;i++)pane(1.213*s,1.704,(i-2)*1.237+.094,1.138,.962,s*pi/2)
   label('','UNITRANS',s*1.228,.91,.18,2.53,.314,s*pi/2)
   label('','CITY OF DAVIS',s*1.228,2.62,.31,3.24,.43,s*pi/2)
  }
  box(rubber,0,2.664,-4.164,2.11,.627,.068)
  label('led','',0,2.657,-4.205,1.98,.516,pi)
  label('side','',1.23,2.62,-2.73,1.89,.46,pi/2)
 }else{
  box(red,0,1.33,0,2.56,2.14,12.76,.105)
  box(red,0,1.72,0,2.566,1.88,12.72,.07)
  box(royal,0,3.386,0,2.572,2.066,12.76,.14)
  box(white,0,4.36,0,2.51,.14,12.61,.066)
  box(royal,0,2.12,6.368,2.44,3.76,.055)
  for(let j=0;j<12;j++)box(rubber,0,1.27+.08*j,6.407,1.88,.043,.036)
  pane(0,3.635,-6.38,2.37,1.24,pi)
  pane(0,1.689,-6.39,2.33,1.48,pi)
  for(const s of [-1,1]){
   disk(0xffedbd,s*.97,.697,-6.4,.112,.05,true)
   box(white,s*1.29,2.449,0,.019,.247,12.44)
   for(let i=0;i<9;i++){
    const z=(i-4)*1.356
    pane(s*1.29,3.66,z,1.33,1.164,s*pi/2)
    if(i<8)pane(s*1.287,1.76,z,1.31,1.062,s*pi/2)
   }
   label('','UNITRANS',s*1.306,.972,-1.068,2.42,.341,s*pi/2)
   box(red,s*1.31,2.617,1.04,.02,.093,10.26)
   box(royal,s*1.316,2.483,-4.916,.024,.74,2.62)
  }
  for(const z of [-5.45,.71]){
   box(rubber,1.337,1.411,z,.035,2.247,1.283)
   for(const s of [-1,1])pane(1.362,1.428,z+s*.312,.576,1.985,pi/2)
  }
  label('led','',0,2.748,-6.412,2.22,.49,pi)
  label('side','',1.353,2.69,-4.36,1.89,.348,pi/2)
 }
 for(const s of [-1,1]){
  for(const z of vintage?[-2.61,2.12]:[-3.73,2.79,4.37]){
   disk(rubber,s*(side-.096),.512,z,.515,.36)
   disk(vintage?red:steel,s*(side+.094),.512,z,.317,.043)
   disk(rubber,s*(side+.125),.512,z,.161,.036)
   for(let k=0;k<8;k++)disk(steel,s*(side+.128),.512+.205*Math.sin(k*pi/4),z+.205*Math.cos(k*pi/4),.021,.02)
  }
  box(rubber,s*(side+.07),2.365,-half+.23,.36,.049,.05)
  box(rubber,s*(side+.245),2.165,-half+.23,.117,.393,.146)
  box(0xff4838,s*.992,.842,half+.022,.156,.427,.064)
 }
 for(const [c,list] of parts){
  const mat=new T.MeshLambertMaterial({color:c,emissive:c,emissiveIntensity:c===0xffedbd||c===0xff4838?1:.071})
  const mesh=new T.Mesh(mergeGeometries(list),mat)
  mesh.receiveShadow=true;group.add(mesh)
 }
 const shade=new T.Mesh(new T.PlaneGeometry(side*2+.2,2*half),new T.MeshBasicMaterial({color:0x10111e,transparent:true,opacity:.37,depthWrite:false}))
 shade.rotation.x=-pi/2;shade.position.y=.04;group.add(shade)
 return group
}
