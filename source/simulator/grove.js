import * as T from 'three'
import genera from './species.json'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const PI=Math.PI,V=T.Vector3
let state=617
function r(){return (state=state*16807%2147483647)/2147483647}
const tint=new T.Color()
// Each transparent spray is grown twig by twig. Branches are placed in 3D below.
export function spray(pine){
 const c=document.createElement('canvas');c.width=c.height=512
 const g=c.getContext('2d')
 g.lineCap='round'
 function branch(x,y,a,len,depth){
 const dx=Math.cos(a),dy=Math.sin(a),endX=x+dx*len,endY=y+dy*len
 g.strokeStyle=depth>1?'#685437':'#6a6639';g.lineWidth=.55+depth*depth*.55
 g.beginPath();g.moveTo(x,y);g.quadraticCurveTo((x+endX)/2+4,(y+endY)/2+5,endX,endY);g.stroke()
 if(depth>0){
 branch(endX,endY,a+(r()-.5)*.53,len*(.63+r()*.23),depth-1)
 for(const s of [-1,1]){
 const t=.35+r()*.53
 branch(x+t*dx*len,y+t*dy*len,a+s*(.38+r()*.78),len*(.45+r()*.39),depth-1)
 }
 }
 if(depth<=1){
 const lum=.46+.35*r()+.2*(1-y/512)
 for(let i=0;i<(pine?100:44);i++){
 const t=r(),a2=a+(i%2?1:-1)*(.22+r()*1.4)
 const w=(pine?12:4.5)+r()*5,x0=x+t*dx*len+Math.cos(a2)*r()*w*2,y0=y+t*dy*len+Math.sin(a2)*r()*w*2
 const val=lum*(.57+r()*.45)
 g.fillStyle='rgb('+[Math.floor(216*val),Math.floor(247*val),Math.floor(163*val)].join(',')+')'
 g.beginPath();g.ellipse(x0,y0,w,pine?1.15:w*.57,a2,0,PI*2);g.fill()
 }
 }
 }
 for(let j=0;j<7;j++)branch(256,419,-PI/2+(j-3)*.345,88+r()*22,4)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 return tex
}
function trunk(a,b,ra,rb,segments=5){
 const diff=b.clone().sub(a),g=new T.CylinderGeometry(rb,ra,diff.length(),segments,1,true)
 g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V(0,1,0),diff.normalize()))
 const cen=a.clone().lerp(b,.5);g.translate(cen.x,cen.y,cen.z)
 return g
}
function specimen(type,near){
 const pine=type===2||type===3,willow=type===1
 const branches=[],planes=[],uv=[],colors=[],norm=[]
 const spread=type===0?.49:type===1?.37:type===2?.242:.151
 const mid=new V(.022,.32,.005),top=new V(0,pine?.94:.83,.018)
 branches.push(trunk(new V(0,0,0),mid,.023,.016,near?10:5))
 if(near)branches.push(trunk(mid,top,.016,.003,7))
 function card(center,angle,pitch,w,h,light,roll){
 const ax=new V(Math.cos(angle),0,Math.sin(angle)),ay=new V(-Math.sin(angle)*Math.sin(pitch),Math.cos(pitch),Math.cos(angle)*Math.sin(pitch))
 const u=ax.clone().multiplyScalar(Math.cos(roll)).addScaledVector(ay,Math.sin(roll)),v=ay.clone().multiplyScalar(Math.cos(roll)).addScaledVector(ax,-Math.sin(roll))
 for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
 const pt=center.clone().addScaledVector(u,x*w*.5).addScaledVector(v,y*h*.5)
 const n=new V(pt.x,.14+.19*y,pt.z).normalize()
 planes.push(pt.x,pt.y,pt.z);norm.push(n.x,n.y,n.z)
 uv.push((x+1)*.5,(y+1)*.5)
 let lum=light*(1+.31*y);colors.push(lum,lum,lum)
 }
 }
 const n=near?(pine?31:20):9
 for(let i=0;i<n;i++){
 const f=i/(n-1),a=2.4*i+type*1.2,y=(pine?.22:.42)+f*(pine?.76:.47)
 const reach=spread*(pine?(1-f*.92):Math.sqrt(1-f*f)*.86)*(.72+r()*.3)
 const d=new V(Math.cos(a)*reach,y,Math.sin(a)*reach)
 const from=new V(.012,pine?y+.016:.235+f*.34,0),elbow=from.clone().lerp(d,.46)
 elbow.y-=.04
 if(near){
 branches.push(trunk(from,elbow,pine?.005:.011,.005))
 branches.push(trunk(elbow,d,.005,.0018))
 }
 const size=near?(pine?reach*1.4+.1:.33+r()*.16):(pine?reach*2.6+.16:.65)
 const center=d.clone();center.x*=.86;center.z*=.86
 const brightness=(.67+f*.44)*(.88+r()*.3)
 card(center,a+PI*.5,pine?1.13:.18+r()*.87,size,size*(willow?1.45:1.11),brightness,(r()-.5)*1.2)
 if(near){
 card(center,a+PI*.58,.1-r()*.44,size*.89,size*.88,brightness*.93,.5-r())
 card(center,a+PI*.21,1.25+r()*.59,size*.89,size*.95,brightness*1.07,.5-r())
 }else if(i%2===0)card(center,a,1.55,size,size,brightness,r())
 }
 const geo=new T.BufferGeometry()
 for(const [k,v,n] of [['position',planes,3],['normal',norm,3],['uv',uv,2],['color',colors,3]])geo.setAttribute(k,new T.Float32BufferAttribute(v,n))
 return [mergeGeometries(branches),geo]
}
export function plant(scene,t,bark){
 const branchMat=new T.MeshLambertMaterial({map:bark,color:'#968879'})
 const leaves=[false,true].map(pine=>{
 const mat=new T.MeshLambertMaterial({map:spray(pine),alphaTest:.295,side:T.DoubleSide,vertexColors:true})
 mat.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal *= gl_FrontFacing ? 1.0 : -1.0;')}
 return mat
 })
 const groups=new Map(),out=[]
 for(let i=0;i<t.length;i+=3){
 const x=t[i],z=t[i+1],species=genera[i/3]
 const type=['Sequoia','Cupressus','Calocedrus'].includes(species)?3:t[i+2]<0?2:['Quercus','Ulmus','Celtis','Pistacia','Platanus','Olea'].includes(species)?0:1
 const h=Math.abs(t[i+2])*(.96+.28*r())*(species==='Sequoia'?1.42:1.07)
 const key=[Math.floor(x/196),Math.floor(z/196),type].join(',')
 const palette=type===0?['#728045','#7e9146','#83934e','#969556','#6a854e']:type===1?['#a2a657','#698949','#86904d','#858c45','#9c9d5c']:['#42674e','#3d593e','#527650']
 const c=palette[Math.floor(r()*palette.length)]
 const w=h*(.83+.29*r())
 if(!groups.has(key))groups.set(key,[])
 groups.get(key).push([x,z,h,w,c,r()*PI*2,type])
 }
 const geos=[0,1,2,3].map(type=>[specimen(type,false),specimen(type,true)])
 const dummy=new T.Object3D()
 for(const group of groups.values()){
 const type=group[0][6],g=geos[type]
 const trunk=new T.InstancedMesh(g[0][0],branchMat,group.length),foliage=new T.InstancedMesh(g[0][1],leaves[type>=2?1:0],group.length)
 let x=0,z=0
 group.forEach(([px,pz,h,w,c,a],i)=>{
 x+=px;z+=pz;dummy.position.set(px,0,pz);dummy.scale.set(w,h,w);dummy.rotation.y=a;dummy.updateMatrix()
 for(const mesh of [trunk,foliage])mesh.setMatrixAt(i,dummy.matrix)
 foliage.setColorAt(i,tint.set(c).multiplyScalar(1.32))
 })
 trunk.castShadow=foliage.castShadow=true;trunk.receiveShadow=foliage.receiveShadow=true
 out.push([x/group.length,z/group.length,trunk,foliage,g])
 scene.add(trunk,foliage)
 }
 return cam=>{
 for(const [x,z,trunk,leaves,g] of out){
 const d=(x-cam.x)**2+(z-cam.z)**2
 trunk.visible=leaves.visible=d<1350**2
 const k=d<210**2&&cam.y<155?1:0
 trunk.geometry=g[k][0];leaves.geometry=g[k][1]
 }
 }
}
