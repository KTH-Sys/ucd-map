import * as T from 'three'
import survey from './survey.json'
import roofs from './rooflines.json'
import lidar from './lidar.json'

// Individually modeled structures keep the heights their geometry was drawn for.
export const modeled=new Set(['The Silo','Silo South','Mrak Hall','Memorial Union','Mondavi Center','Manetti Shrem Museum','Activities and Recreation Center'])
export function prepareBuilding(v,i){
 const rec=v.record=survey[i]||{}
 v.pitchMesh=roofs[i]
 const [low,mid,high]=rec.roof||[]
 if(mid)v.h=v.pitchMesh?low:/barn|shed/i.test(v.n)?high:mid
 // 2018 USGS LiDAR for footprints outside the 2023 Solano survey: [main roof, eave, coverage].
 const measured=!mid&&!modeled.has(v.n)&&!v.n.includes('Water Tower')&&lidar.h[i]
 if(measured){v.h=v.pitchMesh?Math.max(2.4,measured[1]):measured[0];v.lidar=true}
 // The GIS footprint layer gives some lecture and assembly halls a one-story default.
 if(!measured&&v.n==='California Hall')v.h=7.15
 if(!measured&&v.n==='Katherine Esau Science Hall'&&rec.ft===64)v.h=19.5
 const reported=rec.levels||v.l
 v.stories=reported&&v.h/reported>=2.44&&v.h/reported<6.1?reported:Math.max(1,Math.round(v.h/3.85))
 if(v.n.startsWith('Russell Park '))v.stories=2
 if(!rec.door)return
 const [ax,az,t]=rec.door
 for(const p of v.p){
  const r=p[0]
  let area=0
  for(let j=2;j<r.length;j+=2)area+=r[j-2]*r[j+1]-r[j]*r[j-1]
  for(let j=2;j<r.length;j+=2)if(r[j-2]===ax&&r[j-1]===az){
   const dx=(r[j]-ax)/4,dz=(r[j+1]-az)/4,len=Math.hypot(dx,dz)
   if(len<2)continue
   const s=area>0?1:-1
   v.entry={x:ax/4+dx*t,z:az/4+dz*t,nx:s*dz/len,nz:-s*dx/len,width:len*Math.min(t,1-t)*2}
   return
  }
 }
}

export function pitchedRoofs(scene,buildings){
 const cells=new Map()
 for(const v of buildings){
  if(!v.pitchMesh||v.custom)continue
  const k=Math.floor(v.x/280)+','+Math.floor(v.z/280)
  if(!cells.has(k))cells.set(k,{pos:[],colors:[]})
  const {pos,colors}=cells.get(k)
  const base=new T.Color(v.record.style==='Craftsman'?'#5c5044':v.c===1?v.n.startsWith('Russell')?'#696861':'#747169':'#a5a49a')
  for(let i=0;i<v.pitchMesh.length;i+=3){
   const x=v.x+v.pitchMesh[i]/10,z=v.z+v.pitchMesh[i+2]/10
   pos.push(x,v.h+.15+v.pitchMesh[i+1]/100,z)
   colors.push(base.r,base.g,base.b)
  }
 }
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 mat.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 roof;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nroof=position;')
  s.fragmentShader='varying vec3 roof;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 shingle=floor(roof.xz*vec2(2.1,4.3));
    float grain=fract(sin(dot(shingle,vec2(13.28,38.54)))*4231.74);
    diffuseColor.rgb*=mix(1.,.84+.32*grain,1.-smoothstep(34.,99.,length(vViewPosition)));
  `)
 }
 for(const {pos,colors} of cells.values()){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.computeVertexNormals()
  const mesh=new T.Mesh(g,mat);mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh)
 }
}

// A single atlas keeps building names legible at walking distance without
// making a separate draw call and texture for each of the entrances.
export function doors(scene,buildings,box){
 const entrances=buildings.filter(v=>v.entry&&!v.tower&&!v.profile&&!v.custom&&v.style!==6&&v.n!=='Shields Library'&&v.a>66)
 const labels=entrances.filter(v=>v.n&&v.a>175&&v.style!==5)
 const atlas=document.createElement('canvas')
 const cols=6,rows=Math.max(1,Math.ceil(labels.length/cols))
 atlas.width=cols*384;atlas.height=rows*64
 const c=atlas.getContext('2d'),pos=[],uv=[]
 c.fillStyle='#142e51';c.fillRect(0,0,atlas.width,atlas.height)
 for(const v of entrances){
  const {x,z,nx,nz,width}=v.entry,angle=Math.atan2(nx,nz)
  const w=Math.min(width-.41,v.style===5?3.2:v.a<520?1.59:3.18),h=Math.min(2.8,v.h*.73)
  const wall=(u,y,l,a,b,d,col)=>box(x+nz*u+nx*l,y,z-nx*u+nz*l,a,b,d,col,angle)
  const trim='#afb1aa',dark='#2d3d41'
  wall(0,h/2,.12,w+.22,h+.24,.52,dark)
  if(v.style===5){
   wall(0,h/2,.42,w,h,.14,'#92958e')
   for(let j=.39;j<h;j+=.35)wall(0,j,.494,w,.023,.023,'#535d5d')
   continue
  }
  const panes=w>2?4:2
  for(let j=0;j<panes;j++){
   const u=((j+.5)/panes-.5)*w
   wall(u,h*.46,.41,w/panes-.066,h*.86,.071,'#3f5a61')
   wall(u,h*.953,.41,w/panes-.066,h*.106,.07,'#6b888c')
  }
  for(let j=0;j<=panes;j++)wall((j/panes-.5)*w,h*.5,.47,.061,h,.078,trim)
  for(const j of [-1,1])wall(j*.12,1.03,.538,.044,.51,.075,'#dce0d7')
  wall(0,h*.89,.47,w,.064,.082,trim)
  wall(0,.058,.71,w+.59,.109,1.42,'#bfbdb8')
  wall(0,h+.21,.77,w+.83,.18,2.01,dark)
  const idx=labels.indexOf(v)
  if(idx<0)continue
  const i=idx%cols,j=Math.floor(idx/cols)
  c.fillStyle='#efb935';c.fillRect(i*384,j*64,384,6)
  c.fillStyle='#fff';c.textAlign='center';c.font='bold 31px Arial'
  c.fillText(v.n,i*384+192,j*64+45,354)
  const length=Math.min(w+.79,Math.max(1.71,v.n.length*.16))
  for(const [a,b] of [[0,0],[1,0],[1,1],[1,1],[0,1],[0,0]]){
   const u=(a-.5)*length
   pos.push(x+nz*u+nx*1.79,h+.22+(b-.5)*.41,z-nx*u+nz*1.79)
   uv.push((i+a*.995+.002)/cols,1-(j+1-b*.968-.016)/rows)
  }
 }
 const tex=new T.CanvasTexture(atlas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 scene.add(new T.Mesh(g,new T.MeshBasicMaterial({map:tex})))
}
