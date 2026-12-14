import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import racks from './racks.json'
// Additional illustrative parking along the outside of the Silo patio.
const locations=[[88.8,117.7,10,0],[80.5,117.7,10,0],...racks]
const PI=Math.PI,V=T.Vector3
function rod(a,b,d=.02){
 const axis=new V(...b).sub(new V(...a)),g=new T.CylinderGeometry(d,d,axis.length(),6)
 g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V(0,1,0),axis.normalize()))
 g.translate(...new V(...a).lerp(new V(...b),.5).toArray());return g
}
function frame(){
 const r=[],A=[0,.29,.04],B=[0,.81,.17],C=[0,.78,-.4],D=[0,.33,-.57],E=[0,.33,.57],F=[0,.94,-.33]
 for(const [a,b] of [[A,B],[A,C],[C,B],[F,D],[B,E],[A,E]])r.push(rod(a,b,.022))
 return mergeGeometries(r)
}
function gear(){
 const r=[rod([-.27,.94,-.33],[.27,.94,-.33],.023),rod([0,.81,.17],[0,.94,.19]),new T.BoxGeometry(.2,.07,.28).translate(0,.95,.19)]
 for(const z of [-.57,.57]){
 r.push(new T.TorusGeometry(.32,.025,5,20).rotateY(PI*.5).translate(0,.34,z))
 for(let j=0;j<4;j++){
 const y=Math.cos(PI*j/4)*.32,w=Math.sin(PI*j/4)*.32
 r.push(rod([0,.34-y,z-w],[0,.34+y,z+w],.004))
 }
 }
 return mergeGeometries(r)
}
function rack(){
 const g=[rod([0,.69,-.32],[0,.69,.32],.03)]
 for(const s of [-1,1])g.push(rod([0,0,.32*s],[0,.69,.32*s],.03))
 return mergeGeometries(g)
}
export function bicycleParking(scene,height){
 const capacity=1400
 const models=[rack(),gear(),frame()].map((geo,i)=>{
 const mesh=new T.InstancedMesh(geo,new T.MeshLambertMaterial({color:[0x969796,0x1b2023,0xffffff][i]}),capacity)
 mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.count=0
 scene.add(mesh);return mesh
 })
 const dummy=new T.Object3D(),color=new T.Color(),last=new V(1e4,0,0)
 const paint=[0x35353c,0x842922,0x315380,0x55565b,0xc8cbd0,0x272b35,0x177060,0xdeb557]
 function place(i,x,z,a,s,p){
 dummy.position.set(x,0,z);dummy.rotation.y=-a;dummy.scale.setScalar(s);dummy.updateMatrix()
 const mesh=models[i];mesh.setMatrixAt(mesh.count,dummy.matrix)
 if(i===2)mesh.setColorAt(mesh.count,color.set(p));mesh.count++
 }
 return pos=>{
 if(pos.distanceToSquared(last)<36)return
 last.copy(pos)
 for(const mesh of models)mesh.count=0
 if(pos.y>127)return
 for(const [x,z,n,a] of locations){
 if((x-pos.x)**2+(z-pos.z)**2>145**2||models[0].count>capacity-12)continue
 let seed=Math.abs(Math.round((x+20)*713+z*231))
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let j=0;j<n;j++){
 const px=x+(j-n/2)*Math.cos(a)*.71,pz=z+(j-n/2)*Math.sin(a)*.71
 if(height(px,pz))continue
 place(0,px,pz,a,1)
 if(rand()<.31)continue
 const dx=px+.205*Math.cos(a),dz=pz+.205*Math.sin(a),angle=a+rand()*.22-.11+(rand()<.5?0:PI),scale=.85+rand()*.17
 place(1,dx,dz,angle,scale);place(2,dx,dz,angle,scale,paint[Math.floor(rand()*paint.length)])
 }
 }
 for(const mesh of models){mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true}
 }
}
