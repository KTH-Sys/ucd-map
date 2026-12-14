import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import book from './art/bookhead.glb'
import eye from './art/eyeonmrak.glb'
import star from './art/stargazer.glb'
import see from './art/seenoevil.glb'
import yin from './art/yinyang.glb'

// UC Davis Public Art layer 26, projected to the simulator's east/south grid.
// Each pair is a single installation. Preserve the two meshes' relative positions.
export const art=[
 {n:'Bookhead',x:356,z:30.6,s:'Egghead Eggheads Shields Library',file:book,rotation:2.33,view:[352.55,28.45,356.7,30.24,-.21]},
 {n:'Eye on Mrak',x:403.2,z:254.4,s:'Egghead Fatal Laff',file:eye,rotation:Math.PI,view:[403,250.8,403.2,254.4,-.2]},
 {n:'See No Evil / Hear No Evil',x:431.4,z:395.6,s:'Egghead King Hall',file:see,rotation:0,view:[432.1,400,431.4,395.6,-.16]},
 {n:'Stargazer',x:521.5,z:-207.2,s:'Egghead Star Gazer',file:star,rotation:0,view:[520,-204.5,521.5,-207.2,-.21]},
 {n:'Yin & Yang',x:528.3,z:87.8,s:'Egghead Yin and Yang Wright Hall',file:yin,rotation:0,view:[524,88.2,528.3,87.8,-.16]}
]
export const views={
 'University Credit Union Center':[-440,-250,-466,-236,.21],
 'UC Davis Arboretum':[561.35,268.9,516,304,.034],
 'Lake Spafford':[505,281.6,538,261,.034],
 'Spafford Footbridge':[495,399.55,511,408.4,.055],
 'Mondavi Footbridge':[323.2,573.65,327.4,581.4,.02],
 'Redwood Grove':[651,114,637,123,.04],
 'Silo Terminal':[51,83,67,73,.055],
 'Memorial Union Terminal':[356,-395,371,-396,.064],
 'The Silo':[110,88,98,126,.18],
 'UC Davis Health Stadium':[-764,423,-764,346,.058],
 'Schaal Aquatic Center':[-676,595,-655,549,.047],
 'Teaching and Learning Complex':[-14,191.5,-5,157,.227],
 'Mrak Hall':[402,262,416,311,.16],
 'Shields Library':[346,23.4,365,38,.157],
 'Kemper Hall':[-78.5,352.8,-84,345,.214],
 'Student Community Center':[220,88,216,70,.155],
 'Activities and Recreation Center':[-407,-284,-438,-318,.234],
 'Bainer Hall':[164,289,147,282,.182],
 'Hart Hall':[309,-48,301,-54,.315],
 'Walker Hall':[277,6.5,279.5,16,.22],
 'Dutton Hall':[513,-171,535,-172,.155],
 'Wellman Hall':[217,-178,220,-167,.194],
 'Memorial Union':[385,-297,381,-269,.212],
 'Mondavi Center':[492,637,458,612,.249],
 'Manetti Shrem Museum':[503,696,532,717,.15],
 ...Object.fromEntries(art.map(a=>[a.n,a.view]))
}
const bronze=[]
export function artLight(dark){
 for(const m of bronze)m.emissiveIntensity=.085+dark*.32
}
export async function placeArt(scene,obstacle){
 const loader=new GLTFLoader()
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128
 const c=canvas.getContext('2d'),g=c.createRadialGradient(64,64,0,64,64,64)
 g.addColorStop(0,'#000d');g.addColorStop(.53,'#0008');g.addColorStop(1,'#0000')
 c.fillStyle=g;c.fillRect(0,0,128,128)
 const shade=new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false})
 await Promise.all(art.map(async a=>{
  const {scene:group}=await loader.parseAsync(a.file.buffer,'')
  group.name=a.n
  group.scale.setScalar(1.5);group.rotation.y=a.rotation
  const bounds=new T.Box3().setFromObject(group,true),center=bounds.getCenter(new T.Vector3())
  const base=a.file===book?.065:.033
  group.position.set(a.x-center.x,base-bounds.min.y-(a.file===book?.034:.027),a.z-center.z)
  group.updateMatrixWorld()
  group.traverse(obj=>{
   if(!obj.isMesh)return
   obj.castShadow=obj.receiveShadow=true
   const mat=obj.material
   if(a.file===book)mat.color.setRGB(.91,1.02,1.31)
   mat.metalness=0;mat.roughness=.62
   mat.emissiveMap=mat.map;mat.emissive.set(0xf4f8ff);bronze.push(mat)
   const b=new T.Box3().setFromObject(obj,true),p=b.getCenter(new T.Vector3()),sz=b.getSize(new T.Vector3())
   const shadow=new T.Mesh(new T.PlaneGeometry(sz.x*1.18,sz.z*1.16),shade)
   shadow.rotation.x=-Math.PI/2;shadow.position.set(p.x,base-.002,p.z);scene.add(shadow)
   obstacle.fillStyle='#020000';obstacle.beginPath()
   obstacle.ellipse(p.x,p.z,sz.x*.53,sz.z*.53,0,0,Math.PI*2);obstacle.fill()
  })
  scene.add(group)
 }))
}
