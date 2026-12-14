import {doubleDeck} from './decks.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const PI=Math.PI,red=0xc0222b,black=0x1b2026,glazing=0x243847,white=0xfff9ed
const paint=new Map()
function print(str,led=false){
 const key=str+led
 if(paint.has(key))return paint.get(key)
 const canvas=document.createElement('canvas');canvas.width=640;canvas.height=104
 const ctx=canvas.getContext('2d')
 ctx.fillStyle=led?'#120f0e':'#fff9ed';ctx.fillRect(0,0,640,104)
 ctx.fillStyle=led?'#ffb239':'#202732';ctx.textBaseline='middle';ctx.textAlign='center'
 ctx.font=led?'bold 84px monospace':'bold 94px Georgia'
 ctx.fillText(str,320,55,615)
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const material=led?new T.MeshBasicMaterial({map}):new T.MeshLambertMaterial({map,emissive:0x181818})
 paint.set(key,material);return material
}
function prototype(){
 const group=new T.Group(),batches=new Map()
 function shape(color,geo,x,y,z,angle=0){
  geo.rotateY(angle);geo.translate(x,y,z)
  if(!batches.has(color))batches.set(color,[])
  batches.get(color).push(geo)
 }
 const box=(c,x,y,z,w,h,d)=>shape(c,new T.BoxGeometry(w,h,d),x,y,z)
 box(red,0,.94,0,2.51,1.35,11.86)
 box(black,0,2.18,0,2.49,1.41,11.82)
 box(red,0,2.94,0,2.54,.19,11.94)
 box(white,0,3.064,0,2.5,.082,11.93)
 box(0xbdc0c1,0,3.24,1.13,1.91,.29,6.4)
 box(white,0,1.045,0,2.535,.38,11.91)
 box(black,0,.39,0,2.58,.21,12.04)
 box(glazing,0,1.92,-5.94,2.31,1.24,.055)
 box(black,0,1.92,-5.98,.065,1.28,.054)
 box(0x333339,0,2.03,5.931,2.31,1.09,.055)
 for(let j=0;j<8;j++)box(black,0,1.44+j*.077,5.98,1.85,.044,.064)
 for(const s of [-1,1]){
  for(let j=0;j<9;j++)box(glazing,s*1.251,2.118,-5.18+j*1.295,.035,1.086,1.204)
  box(0x657680,s*1.275,2.295,0,.018,.04,11.34)
  box(black,s*1.312,2.47,-5.56,.29,.049,.064)
  box(black,s*1.466,2.25,-5.56,.19,.43,.12)
  for(const z of [-3.42,3.72]){
   shape(black,new T.CylinderGeometry(.505,.505,.33,22).rotateZ(PI/2),s*1.15,.515,z)
   shape(0xc0c0b8,new T.CylinderGeometry(.294,.294,.043,18).rotateZ(PI/2),s*1.322,.515,z)
   shape(0x434850,new T.CylinderGeometry(.154,.154,.064,16).rotateZ(PI/2),s*1.33,.515,z)
  }
  for(let i=0;i<3;i++)box(i===1?0xfe9932:0xf54837,s*1.097,.685+i*.256,5.969,.171,.157,.08)
  box(0xfff1b4,s*.934,.668,-5.98,.412,.177,.086)
  box(0xffbc43,s*1.08,2.948,-5.978,.098,.051,.03)
  box(black,s*.698,1.441,-6.009,.835,.042,.034)
 }
 for(const z of [-5.02,1.345]){
  box(black,1.287,1.49,z,.075,2.39,1.245)
  for(const d of [-.293,.293])box(glazing,1.333,1.51,z+d,.019,2.139,.491)
 }
 for(const [c,items] of batches){
  const mat=new T.MeshLambertMaterial({color:c,emissive:c,emissiveIntensity:c===0xfff1b4||c===0xf54837?1.4:.075})
  const mesh=new T.Mesh(mergeGeometries(items),mat)
  mesh.receiveShadow=true;group.add(mesh)
 }
 function decal(str,x,y,z,w,h,angle,name){
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),print(str,!!name))
  mesh.name=name||'';mesh.position.set(x,y,z);mesh.rotation.y=angle;group.add(mesh)
 }
 decal('UNITRANS',0,1.04,-5.976,1.67,.32,PI)
 decal('UNITRANS',0,1.04,5.976,1.67,.32,0)
 for(const s of [-1,1])decal('UNITRANS',s*1.276,1.04,-.76,2.16,.365,s*PI/2)
 decal('',0,2.697,-5.974,2.18,.321,PI,'led')
 decal('',1.28,2.493,-3.37,1.53,.262,PI/2,'side')
 const shadow=new T.Mesh(new T.PlaneGeometry(2.76,12.1),new T.MeshBasicMaterial({color:0x121318,transparent:true,opacity:.36,depthWrite:false}))
 shadow.rotation.x=-PI/2;shadow.position.y=.036;group.add(shadow)
 return group
}
const models=new Map()
export function busModel(kind='single'){
 if(!models.has(kind))models.set(kind,kind==='single'?prototype():doubleDeck(kind==='london',print))
 const o=models.get(kind).clone(),front=o.getObjectByName('led'),side=o.getObjectByName('side')
 o.userData.kind=kind;o.userData.live=true
 o.userData.setSign=(line,terminal)=>{
  const label=line+'  '+terminal
  if(o.userData.label===label)return
  o.userData.label=label;o.userData.line=line
  front.material=side.material=print(label,true)
 }
 return o
}
