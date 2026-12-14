import {spray} from './grove.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Centerlines join the mapped pavement edges where the GIS water polygons split.
export const spans=[
 [585,158,600,165,3.12,'concrete'],
 [491.5,397.6,511,408.4,2.45,'wood'],
 [319,565.9,327.4,581.4,2.11,'arch'],
 [43.4,730.2,55.2,744.5,2.45,'wood'],
 [-258.4,865,-251,881,2.98,'wood'],
 [-441,936,-428,951,2.26,'wood']
]
export function bridgeHeight(x,z){
 for(const [a,b,c,d,width,type] of spans){
  if(Math.abs(x-a)>25||Math.abs(z-b)>25)continue
  const len=Math.hypot(c-a,d-b),t=((x-a)*(c-a)+(z-b)*(d-b))/(len*len)
  if(t<0||t>1||Math.abs((x-a)*(d-b)-(z-b)*(c-a))/len>width*.54)continue
  return .062+Math.sin(t*Math.PI)*(type==='arch'?1.41:.24)
 }
 return 0
}
// A one-metre raster can close a diagonal path between the railings.
// Use the deck dimensions directly and join each end to the pavement.
const decks=spans.map(([a,b,c,d,w])=>{
 const length=Math.hypot(c-a,d-b)
 return {a,b,length,dx:(c-a)/length,dz:(d-b)/length,half:w/2}
})
export function bridgeObstacle(x,z){
 for(const {a,b,length,dx,dz,half} of decks){
  if(Math.abs(x-a)>25||Math.abs(z-b)>25)continue
  const along=(x-a)*dx+(z-b)*dz,side=Math.abs((x-a)*dz-(z-b)*dx)
  if(along< -1.25||along>length+1.25||side>half+.14)continue
  if(side<half-.08)return 0
  if(along>=0&&along<=length)return 2
 }
}
export function garden(scene,water){
 let seed=86401
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const pi=Math.PI,buckets=new Map()
 function rail(group,x,y,z,w,h,d,col,a=0){
  if(!buckets.has(col))buckets.set(col,[])
  const g=new T.BoxGeometry(w,h,d)
  g.rotateZ(a);g.translate(x,y,z);buckets.get(col).push(g)
 }
 for(const [a,b,c,d,w,kind] of spans){
  const dx=c-a,dz=d-b,angle=Math.atan2(dz,dx),len=Math.hypot(dx,dz),arch=kind==='arch',wood=kind==='wood'
  const group=new T.Group();group.position.set(a,0,b);group.rotation.y=-angle
  const brown=wood?'#634634':arch?'#643e34':'#797e7c'
  const deck=t=>.062+Math.sin(t*pi)*(arch?1.41:.24)
  const n=wood?Math.ceil(len/.225):28
  for(let i=0;i<n;i++){
   const t=(i+.5)/n,rise=deck(t),slope=Math.atan2(deck((i+1)/n)-deck(i/n),len/n)
   rail(group,len*t,rise-.09,0,len/n*(arch?1.05:1)+.004,.169,w,wood?['#947966','#8d7862','#9e8671'][i%3]:'#b2aca1',slope)
   for(const side of [-1,1]){
    const z=side*(w/2-.045)
    for(let h of [.28,.66,1.12])rail(group,len*t,rise+h,z,len/n*1.055,h>1?.1:.053,.08,brown,slope)
    rail(group,len*t,rise-.185,z,len/n*1.052,.33,.166,brown,slope)
   }
  }
  for(const side of [-1,1])for(let i=0;i<=10;i++)
   rail(group,i*len/10,deck(i/10)+.574,side*(w/2-.047),.124,1.185,.11,brown)
  for(const [color,parts] of buckets){
   const mesh=new T.Mesh(mergeGeometries(parts),new T.MeshLambertMaterial({color}))
   mesh.castShadow=mesh.receiveShadow=true;group.add(mesh)
  }
  buckets.clear();scene.add(group)

 }
 // Stone edges, riparian bunchgrass, rushes, small flowers and native shrubs.
 const chunks=new Map(),color=new T.Color()
 function cell(x,z){
  const key=Math.floor(x/118)+','+Math.floor(z/118)
  if(!chunks.has(key))chunks.set(key,{stones:[],shrubs:[],p:[],c:[],x,z})
  return chunks.get(key)
 }
 const stones=[0x837770,0x9c907d,0xa59685,0x6c6659,0x948476]
 const greens=[0x6f8034,0x758b48,0x516633,0x87964d,0x8d8849,0x9b9143]
 const bloom=[0xf8c345,0xb1a1d6,0xeadaad]
 for(let index=18;index<=26;index++){
  const r=water[index][0]
  let area=0
  for(let j=2;j<r.length;j+=2)area+=r[j-2]*r[j+1]-r[j-1]*r[j]
  for(let j=2;j<r.length;j+=2){
   const x=r[j-2]/4,z=r[j-1]/4,dx=r[j]/4-x,dz=r[j+1]/4-z,len=Math.hypot(dx,dz)
   const nx=Math.sign(area)*dz/len,nz=-Math.sign(area)*dx/len
   for(let u=0;u<len;u+=.28+rand()*.32){
    const px=x+dx*u/len,pz=z+dz*u/len
    if(spans.some(([a,b,c,d])=>Math.hypot((a+c)/2-px,(b+d)/2-pz)<6.9))continue
    const bucket=cell(px,pz),size=.24+rand()*.54
    bucket.stones.push([px,.027,pz,size,.14+rand()*.36,size*.81,stones[Math.floor(rand()*stones.length)]])
    const thick=Math.sin(px*.14+pz*.064)+.5*Math.sin(pz*.51)
    if(rand()>.67+thick*.3)continue
    const off=rand()*1.44-.23,bx=px+nx*off,bz=pz+nz*off
    const h=.36+rand()*.86,flower=rand()<.22
    const hue=greens[Math.floor(rand()*greens.length)]
    if(rand()<.26&&thick>-.25){
     for(let n=0;n<5;n++)bucket.shrubs.push([px+nx*1.63+rand()-.5,.29,pz+nz*1.63+rand()-.5,1.34,h*1.45,1.27,hue])
    }
    for(let i=0;i<23;i++){
     const theta=rand()*pi*2,c=Math.cos(theta),s=Math.sin(theta),rad=rand()*.49
     const w=.026+rand()*.046,by=h*(.47+rand()*.5),tipx=bx+c*(rad+.26),tipz=bz+s*(rad+.26)
     const ax=bx+c*rad,az=bz+s*rad
     const k=.59+rand()*.62
     color.set(hue).multiplyScalar(k)
     const {r:red,g,b:blue}=color
     bucket.p.push(ax-s*w,0,az+c*w,ax+s*w,0,az-c*w,tipx,by,tipz)
     bucket.c.push(red*.42,g*.47,blue*.38,red*.61,g*.55,blue*.61,red*1.64,g*1.6,blue*1.21)
     if(flower&&i%4===0)bucket.stones.push([tipx,by,tipz,.095,.143,.095,bloom[Math.floor(rand()*bloom.length)]])
    }
   }
  }
 }
 const obj=new T.Object3D(),rough=new T.IcosahedronGeometry(.5,0),round=mergeGeometries([0,1,2].map(i=>new T.PlaneGeometry(1.45,1.53).rotateX(-.21).rotateY(i*Math.PI/3))),solid=new T.MeshLambertMaterial()
 const thicket=new T.MeshLambertMaterial({map:spray(false),side:T.DoubleSide,alphaTest:.27})
 const grassy=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,emissive:0x121309})
 for(const v of chunks.values()){
  const group=new T.Group()
  for(const [items,geo] of [[v.stones,rough],[v.shrubs,round]]){
   if(!items.length)continue
   const mesh=new T.InstancedMesh(geo,geo===round?thicket:solid,items.length)
   items.forEach(([x,y,z,w,h,d,c],i)=>{
    obj.position.set(x,y,z);obj.rotation.set(rand()*.34,rand()*pi,rand()*.29);obj.scale.set(w,h,d);obj.updateMatrix()
    mesh.setMatrixAt(i,obj.matrix);mesh.setColorAt(i,color.set(c).multiplyScalar((geo===round?1.68:.7)+rand()*.65))
   })
   mesh.castShadow=mesh.receiveShadow=true;group.add(mesh)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(v.p,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(v.c,3));geo.computeVertexNormals()
  const grass=new T.Mesh(geo,grassy);grass.receiveShadow=true;group.add(grass)
  scene.add(group);v.group=group;v.c=v.p=v.stones=v.shrubs=null
 }
 return camera=>{for(const v of chunks.values())v.group.visible=(camera.x-v.x)**2+(camera.z-v.z)**2<390**2}
}
