import {doors} from './campus.js'
import * as T from 'three'
const PI=Math.PI
export function details(scene,buildings,height,lamps,rand){
 const cells=new Map(),dummy=new T.Object3D()
 function box(x,y,z,w,h,d,c,angle=0){
 const key=Math.floor(x/200)+','+Math.floor(z/200)
 if(!cells.has(key))cells.set(key,[])
 cells.get(key).push([x,y,z,w,h,d,c,angle])
 }
 doors(scene,buildings,box)
 for(const v of buildings){
 if(v.a<65||v.tower||v.custom||v.profile)continue
 const h=v.h,k=v.style
 let maxLen=0,mainAngle=0
 for(const poly of v.p)for(const r of poly){
 for(let j=0;j<r.length-2;j+=2){
 const x=r[j]/4,z=r[j+1]/4,dx=r[j+2]/4-x,dz=r[j+3]/4-z
 const len=Math.hypot(dx,dz),angle=-Math.atan2(dz,dx)
 if(len<1||v.n==='Shields Library'&&Math.max(x,x+dx)<380)continue
 if(len>maxLen){maxLen=len;mainAngle=angle}
 const mat=k===8?'#9a5036':k===1?'#b69d8f':k===7?'#9d9a8d':'#bcb5a7'
 box(x+dx/2,h+(v.pitchMesh?.044:.17),z+dz/2,len+.21,v.pitchMesh?.162:.53,v.pitchMesh?.63:.38,mat,angle)
 if(len<6||v.a<320)continue
 const f=v.stories
 for(let i=1;i<=f;i++)if([2,6,7,3,0,9].includes(k)||i===f)
 box(x+dx/2,h*i/f-.14,z+dz/2,len+.25,i===f?.34:.17,k===2||k===7?.94:.53,i===f?'#d6d0c7':mat,angle)
 const n=Math.max(1,Math.round(len/3.3))
 if(k===0||k===2||k===6||k===7||k===3||k===9){
 for(let j=0;j<=n;j+=(k===2||k===7?1:2)){
 const u=j/n;box(x+dx*u,h*.5,z+dz*u,k===0?.36:.21,h,k===2?.85:.52,mat,angle)
 }
 }

 }
 }
 if(!v.pitchMesh&&v.a>460&&k!==6&&k!==8){
 const count=Math.min(27,Math.ceil(v.a/270))
 for(let j=0;j<count;j++){
 const x=v.x+(rand()-.5)*Math.sqrt(v.a)*1.15,z=v.z+(rand()-.5)*Math.sqrt(v.a)*1.15
 if(![-2,0,2].every(o=>height(x+o,z)===Math.ceil(h)&&height(x,z+o)===Math.ceil(h)))continue
 const w=1.3+rand()*2.4,d=1.2+rand(),a=.6+rand()*.97
 box(x,h+.1,z,w+.23,.2,d+.23,'#4b504e',mainAngle)
 box(x,h+a*.5+.2,z,w,a,d,rand()<.5?'#abab9d':'#797e7e',mainAngle)
 box(x,h+a+.21,z,w+.09,.07,d+.09,'#c4c1b5',mainAngle)
 box(x,h+a+.29,z,.79,.09,.79,'#4a4b47',mainAngle)
 }
 }
 }
 // Benches along the Quad, aligned with its central path.
 for(let j=0;j<6;j++)for(const side of [-1,1]){
 const x=392+j*4.1+side*4.6,z=-175+19*j,angle=1.783
 for(let i=-2;i<=2;i++)box(x+i*.102,.51,z-i*.022,1.9,.061,.086,'#79593e',angle)
 for(let i=0;i<3;i++)box(x+side*.25,.7+i*.105,z-side*.052,1.9,.081,.064,'#765039',angle)
 for(let i of [-1,1]){
 box(x+.15*i,.26,z+.68*i,.1,.5,.43,'#353735',angle)
 box(x+.15*i+.25*side,.7,z+.68*i,.09,.45,.06,'#353735',angle)
 }
 }
 const geo=new T.BoxGeometry(),mat=new T.MeshLambertMaterial()
 for(const group of cells.values()){
 const mesh=new T.InstancedMesh(geo,mat,group.length)
 group.forEach(([x,y,z,w,h,d,c,a],i)=>{
 dummy.position.set(x,y,z);dummy.rotation.set(0,a,0);dummy.scale.set(w,h,d);dummy.updateMatrix()
 mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,new T.Color(c))
 })
 mesh.receiveShadow=mesh.castShadow=true;scene.add(mesh)
 }
}
