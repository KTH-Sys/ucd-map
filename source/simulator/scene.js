import {prepareBuilding,pitchedRoofs,modeled} from './campus.js'
import lidar from './lidar.json'
import survey from './survey.json'
import {garden,bridgeObstacle} from './arboretum.js'
import {glazing,creek,reflectionTime,reflectionWeather} from './reflections.js'
import {bicycleParking} from './bikes.js'
import {lawn,surroundings} from './terrain.js'
import {plant} from './grove.js'
import {design,tower,surface} from './architecture.js'
import {details} from './details.js'
import * as T from 'three'
import data from '../map.json'
import posts from './fixtures.json'
import {art,placeArt,artLight} from './art.js'
import {buildLandmarks,landmarkLight,buildingProfile,farmFootprint} from './landmarks.js'
const lamps=posts.filter(([x,z])=>!art.some(a=>Math.hypot(a.x-x,a.z-z)<1.12))
export const {m,b,t}=data
export const scene=new T.Scene(),camera=new T.PerspectiveCamera(61,1,.09,3300)
export const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
document.getElementById('world').append(renderer.domElement)
const V=T.Vector3, C=T.Color, PI=Math.PI
// Phones and tablets: smaller textures, so the page fits in mobile Safari's per-tab memory limit.
const mobile=matchMedia('(pointer:coarse)').matches
function shrink(img,max){const k=max/Math.max(img.width,img.height);if(k>=1)return img
 const c=canvas(Math.round(img.width*k),Math.round(img.height*k));c.drawImage(img,0,0,c.canvas.width,c.canvas.height);return c.canvas}
let seed=2301
const rand=()=>((seed=seed*16807%2147483647)/2147483647)
function canvas(w,h=w){const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d',{willReadFrequently:false})}
function texture(ctx,srgb=true){let t=new T.CanvasTexture(ctx.canvas);if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
export const obstacle=canvas(4200,3400),mini=canvas(2100,1700)
function path(ctx,pp,fill,stroke,width=1){
 ctx.fillStyle=fill;ctx.strokeStyle=stroke||fill;ctx.lineWidth=width
 for(const p of pp){ctx.beginPath();for(const r of p){ctx.moveTo(r[0]/4,r[1]/4);for(let i=2;i<r.length;i+=2)ctx.lineTo(r[i]/4,r[i+1]/4);ctx.closePath()}
 ctx.fill('evenodd');if(stroke)ctx.stroke()}
}
// Taller blocks measured by LiDAR become unnamed volumes inside their parent footprint.
for(const [i,h,p] of lidar.tiers){
 const parent=b[i]
 if(modeled.has(parent.n)||parent.n.includes('Water Tower')||(survey[i]||{}).roof)continue
 const r=p[0];let a=0,cx=0,cz=0
 for(let j=2;j<r.length;j+=2){const c=r[j-2]*r[j+1]-r[j]*r[j-1];a+=c;cx+=(r[j-2]+r[j])*c;cz+=(r[j-1]+r[j+1])*c}
 b.push({n:'',tier:parent,c:parent.c,h,x:Math.round(cx/(3*a)/4),z:Math.round(cz/(3*a)/4),p:[p],a:Math.round(Math.abs(a)/32),y:parent.y,s:'',r:parent.r,l:0})
}
for(const [i,v] of b.entries()){
 prepareBuilding(v,i)
 if(v.tier){
 const top=v.tier
 v.style=top.style;v.profile=top.profile;v.lidar=true
 v.stories=Math.max(1,Math.round(v.h/(top.h/top.stories)))
 if(top.custom||top.tower){v.custom=true;v.h=Math.min(v.h,top.h)}
 continue
 }
 if(v.n.includes('Water Tower')){
 v.h=v.x>0?47.24:45.11;v.tower=true
 v.s=v.x>0?'Arboretum water tower':'Touchdown tower'
 }
 v.farm=farmFootprint(v)
 v.custom=!!v.farm||v.n==='The Silo'||v.n==='Silo South'||['Mrak Hall','Memorial Union','Mondavi Center','Manetti Shrem Museum'].includes(v.n)
 v.profile=buildingProfile(v)
 v.style=design(v)
}
obstacle.translate(2450,1500)
path(obstacle,m.water,'#ff0000','#ff0000',1)
for(const v of b){const red='rgb('+Math.ceil(v.h)+',0,0)';path(obstacle,v.p,red,red,1.1)}
for(let i=0;i<t.length;i+=3){obstacle.fillStyle='#050000';obstacle.fillRect(t[i]-.37,t[i+1]-.37,.74,.74)}
obstacle.fillStyle='#100000';obstacle.beginPath();obstacle.arc(99.4,126.65,3.35,0,2*PI);obstacle.fill()
// Keep one byte per meter (the height, or 0 where the cell is open) instead of the 57 MB RGBA copy.
let heights
function readHeights(){const d=obstacle.getImageData(0,0,4200,3400).data,h=new Uint8Array(4200*3400)
 for(let i=0;i<h.length;i++)if(d[i*4+3]>105)h[i]=d[i*4]
 heights=h}
readHeights()
export function height(x,z){if(x< -2260||x>1550||z< -1300||z>1720)return 500
return bridgeObstacle(x,z)??heights[Math.floor(x+2450)+Math.floor(z+1500)*4200]}
mini.scale(.5,.5);mini.translate(2450,1500);mini.fillStyle='#2d454e';mini.fillRect(-2450,-1500,4200,3400)
for(const [k,c] of Object.entries({campus:'#284d46',grass:'#3a7252',pitch:'#498456',water:'#3d90b9',Parking:'#405562',Street:'#9aaab0','Shared_w/Bike':'#839b9b',Ped_Only:'#648384'}))path(mini,m[k],c)
for(const v of b)path(mini,v.p,'#8998a6','#182e42',1.6)
const packed='BUNDLE_HERE',asset={},wait=[]
for(const [name,value] of Object.entries(packed)){
 const i=new Image();i.src='data:image/jpeg;base64,'+value
 const a=new T.Texture(i);a.colorSpace=T.SRGBColorSpace;a.anisotropy=4;a.wrapS=a.wrapT=T.RepeatWrapping
 asset[name]=a;wait.push(i.decode().then(()=>{if(mobile){a.image=shrink(i,2048);if(a.image!==i)i.src=''}a.needsUpdate=true}))
}
const image=new Image();image.src='data:image/jpeg;base64,PHOTO_HERE'
const arc=b.find(v=>v.n==='Activities and Recreation Center')
const perimeter=arc.p[0][0]
arc.p=[[perimeter.slice(0,146).concat([-452.5*4,-317*4,-439*4,-317*4],perimeter.slice(154))]]
const updateGarden=garden(scene,m.water)
buildLandmarks(scene,obstacle,b,asset.treesky,lamps)
creek(scene,m.water,asset.treesky)
// The sculptures are the last obstacles drawn; after them the canvas is no longer needed.
wait.push(placeArt(scene,obstacle).then(()=>{readHeights();obstacle.canvas.width=obstacle.canvas.height=1}))
export const ready=Promise.all([...wait,image.decode()])
// Phones and tablets: once a static vertex array is on the GPU, drop the JavaScript copy (about 150 MB).
// Nothing reads campus geometry back after loading; only the rain and instance matrices change, and they are skipped.
// Without those copies a lost WebGL context can't be rebuilt, so reload the page instead.
if(mobile)ready.then(()=>{
 const free=function(){this.array=null}
 scene.traverse(o=>{const g=o.geometry;if(!g?.isBufferGeometry)return
  // Culling and instanced meshes need bounds later; compute them while the vertices are still here.
  if(!g.boundingSphere)g.computeBoundingSphere();if(!g.boundingBox)g.computeBoundingBox()
  for(const a of [...Object.values(g.attributes),g.index])if(a&&a.usage===T.StaticDrawUsage&&!a.isInstancedBufferAttribute&&!a.isInterleavedBufferAttribute)a.onUpload(free)})
 renderer.domElement.addEventListener('webglcontextrestored',()=>location.reload())
})
const photo=new T.Texture(image);photo.colorSpace=T.SRGBColorSpace;photo.anisotropy=8;ready.then(()=>{if(mobile)photo.image=shrink(image,2048);photo.needsUpdate=true})
const lightSize=mobile?1024:2048,lightmap=canvas(lightSize)
lightmap.scale(lightSize/4200,lightSize/4200);lightmap.translate(2450,1900)
lightmap.fillStyle='black';lightmap.fillRect(-2450,-1900,4200,4200)
const halo=canvas(64)
let g=halo.createRadialGradient(32,32,0,32,32,32)
g.addColorStop(0,'#fff7dc');g.addColorStop(.26,'#ffdd9890');g.addColorStop(.65,'#ffae4b32');g.addColorStop(1,'#ffb45100')
halo.fillStyle=g;halo.fillRect(0,0,64,64)
for(const [x,z,h] of lamps){
 const r=Math.min(20,3+h*1.62)
 lightmap.drawImage(halo.canvas,x-r,z-r,2*r,2*r)
}
const baseSize=mobile?2048:3840,base=canvas(baseSize)
base.scale(baseSize/4200,baseSize/4200);base.translate(2450,1900)
ready.then(()=>{
 base.drawImage(photo.image,-2450,-1900,4200,4200)
 if(photo.image!==image)image.src=''
 path(base,m.campus,'#79836718')
 path(base,m.grass,'#728b44aa');path(base,m.pitch,'#7d934d81');path(base,m.water,'#344f50b8')
 path(base,m.Street,'#656765ab','#c4bda8',.7)
 path(base,m['Shared_w/Bike'],'#ada99972');path(base,m.Ped_Only,'#c5bda748')
 base.strokeStyle='#f9f3da';base.lineWidth=.65;for(let r of m.lines){base.beginPath();for(let i=0;i<r.length;i+=2)base.lineTo(r[i]/4,r[i+1]/4);base.stroke()}
 base.fillStyle='#161d157d'
 for(let i=0;i<t.length;i+=3){const r=Math.abs(t[i+2])*.42;base.beginPath();base.arc(t[i],t[i+1],r,0,PI*2);base.fill()}
 for(const v of b)path(base,v.p,'#433f35','#2a211933',5)
 groundMat.map.needsUpdate=true
})
const groundMat=new T.MeshLambertMaterial({map:texture(base),emissiveMap:texture(lightmap,false),emissive:0xffd0a3})
groundMat.onBeforeCompile=s=>{
 s.uniforms.grain={value:asset.grass_ground};s.uniforms.dirt={value:asset.leafy_grass}
 s.fragmentShader='uniform sampler2D grain,dirt;\n'+s.fragmentShader.replace('#include <map_fragment>',`
 #include <map_fragment>
 vec2 world=vMapUv*4200.;
 vec3 grass=texture2D(grain,world/2.6).rgb;
 vec3 weeds=texture2D(dirt,world/3.8).rgb;
 float sf=1.-smoothstep(22.,145.,length(vViewPosition));
 vec3 coarse=texture2D(grain,world/19.).rgb;
 vec3 original=diffuseColor.rgb;
 float green=smoothstep(-.021,.04,original.g-original.b);
 vec3 lawn=(grass*vec3(.45,1.25,.59)+weeds*vec3(.13,.26,.18))*mix(.75,1.15,coarse.g*6.);
 diffuseColor.rgb=mix(original*1.05,lawn*clamp(original.g*3.7,.4,1.35),green*sf*.93);
 diffuseColor.rgb*=mix(vec3(1.),clamp((grass.ggg*4.+weeds.ggg*2.2),vec3(.6),vec3(1.57)),sf*.66);
 `)
 s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 totalEmissiveRadiance*=diffuseColor.rgb*1.6+.08;`)
}
const pathMaterials=[];
const floor=new T.Mesh(new T.PlaneGeometry(4200,4200),groundMat);floor.rotation.x=-PI/2;floor.position.set(-350,0,200);floor.receiveShadow=true;scene.add(floor)
const outer=new T.Mesh(new T.PlaneGeometry(12000,12000),new T.MeshLambertMaterial({color:'#65734a'}));outer.rotation.x=-PI/2;outer.position.y=-1;scene.add(outer)
// Vary the city lights along the real street polylines.
const dots=[]
for(const k of ['secondary','tertiary','motorway','minor'])for(const r of m[k]){
 for(let j=2;j<r.length;j+=2){
 const x=r[j-2]/4,z=r[j-1]/4,dx=r[j]/4-x,dz=r[j+1]/4-z
 const n=Math.floor(Math.hypot(dx,dz)/(k==='minor'?43:28))
 for(let i=0;i<n;i++)dots.push(new V(x+dx*i/n,5.8,z+dz*i/n))
 }
}
const distantMat=new T.PointsMaterial({color:'#ffdb9c',size:5,map:texture(halo),transparent:true,depthWrite:false,blending:T.AdditiveBlending})
scene.add(new T.Points(new T.BufferGeometry().setFromPoints(dots),distantMat))
const poleMaterial=new T.MeshLambertMaterial({color:0x393e42}),bulbMat=new T.MeshBasicMaterial({color:0xffe9b0})
const dummy=new T.Object3D()
function batch(geo,mat,items){
 const cells=new Map()
 for(const p of items){const key=Math.floor(p[0]/240)+','+Math.floor(p[2]/240);if(!cells.has(key))cells.set(key,[]);cells.get(key).push(p)}
 for(const list of cells.values()){
 const mesh=new T.InstancedMesh(geo,mat,list.length)
 list.forEach(([x,y,z,w,h,d,c,rot=0],i)=>{dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(0,rot,0);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);if(c)mesh.setColorAt(i,new C(c))})
 mesh.castShadow=true;scene.add(mesh)
 }
}
const stems=[],hoods=[],round=[],rect=[],arms=[],bulbs=[]
for(const [x,z,h,kind,num] of lamps){
 const thick=kind===3?.145:h>8?.092:.057
 if(kind!==4)stems.push([x,h/2,z,thick,h,thick])
 if(kind===1||kind===3||kind===4){
  const w=kind===4?.54:kind===3?.14:.247
  round.push([x,h,z,w,kind===1?.26:.14,w]);bulbs.push(new V(x,h,z));continue
 }
 for(let i=0;i<num;i++){
  const a=i*PI*2/num+(x>150?.219:0),r=kind===2?1.56:.41
  const dx=Math.cos(a)*r,dz=-Math.sin(a)*r
  arms.push([x+dx*.5,h-.12,z+dz*.5,r,.075,.082,null,a])
  hoods.push([x+dx,h-.096,z+dz,.72,.226,.38,null,a])
  rect.push([x+dx,h-.222,z+dz,.61,.038,.34,null,a])
  bulbs.push(new V(x+dx,h-.24,z+dz))
 }
}
batch(new T.CylinderGeometry(.78,1,1,7),poleMaterial,stems)
batch(new T.BoxGeometry(),poleMaterial,arms.concat(hoods))
batch(new T.BoxGeometry(),bulbMat,rect)
batch(new T.SphereGeometry(1,10,7),bulbMat,round)
const lp=new T.BufferGeometry().setFromPoints(bulbs)
const glowMat=new T.PointsMaterial({size:2.45,map:texture(halo),color:'#ffda95',depthWrite:false,transparent:true,blending:T.AdditiveBlending})
scene.add(new T.Points(lp,glowMat))
surroundings(scene,m.city,rand,photo);const updateLawn=lawn(scene,canvas,path,m,rand)
const parkBikes=bicycleParking(scene,height)
const updateTrees=plant(scene,t,asset.bark_platanus)
const wallMats=Array.from({length:10},(_,k)=>{
 const mat=surface(k,canvas,rand,texture)
 mat.onBeforeCompile=s=>{
 glazing(s,asset.treesky,'windowFactor*.72')
 s.uniforms.wallTex={value:k===1||k===4?asset.brick_wall_08:asset.concrete_wall_003}
 s.fragmentShader='uniform sampler2D wallTex;\n'+s.fragmentShader.replace('#include <map_fragment>',`
 #include <map_fragment>
 vec3 gr=texture2D(wallTex,vMapUv*vec2(10.,6.)).rgb;
 float windowFactor=smoothstep(.002,.035,diffuseColor.b-diffuseColor.r);
 diffuseColor.rgb*=mix(clamp(.45+gr*4.,.55,1.2),vec3(1.),windowFactor);
 `)
 s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`
 #include <emissivemap_fragment>
 vec2 pane=floor(vMapUv*vec2(8.,4.));
 float room=fract(sin(dot(pane,vec2(13.3123,47.11)))*14753.78);
 totalEmissiveRadiance*=mix(.12,1.25,step(.39,room));
 `)
 }
 return mat
})
const roofMat=new T.MeshLambertMaterial({map:photo,side:T.DoubleSide})
roofMat.onBeforeCompile=s=>{
 s.uniforms.mainQuad={value:asset.core};s.uniforms.tile={value:asset.brushed_concrete}
 s.fragmentShader='uniform sampler2D mainQuad,tile;\n'+s.fragmentShader.replace('#include <map_fragment>',`
 #include <map_fragment>
 vec2 world=vMapUv*4200.-vec2(2450.,2300.);
 vec2 coord=(world-vec2(40.,0.))/2048.+.5;
 vec3 closeup=texture2D(mainQuad,coord).rgb;
 vec2 f=abs(coord-.5);
 vec3 color=mix(diffuseColor.rgb,closeup,1.-smoothstep(.475,.5,max(f.x,f.y)));
 float weathered=texture2D(tile,world/6.).g;
 float stripes=abs(fract(world.x*.37+world.y*.081)-.5);
 float joint=(1.-smoothstep(.006,.014,stripes))*(1.-smoothstep(.015,.046,fwidth(world.x)));
 diffuseColor.rgb=mix(color,vec3(.36,.354,.33),.3)*(.72+weathered*1.48)*(1.-.23*joint);
 `)
}
const batches=new Map(),edges=[]
function section(k){if(!batches.has(k))batches.set(k,{pos:[],uv:[]});return batches.get(k)}
for(const building of b){
 if(building.custom)continue
 if(building.tower){tower(scene,building);continue}
 const {h,x,z}=building,cell=Math.floor(x/350)+','+Math.floor(z/350)
 const wall=section(cell+':'+building.style),roof=section(cell+':10')
 const floors=building.stories
 for(const poly of building.p){
 const rings=poly.map(r=>{const a=[];for(let i=0;i<r.length-2;i+=2)a.push(new T.Vector2(r[i]/4,r[i+1]/4));return a}).filter(r=>r.length>2)
 if(!rings.length)continue
 const faces=T.ShapeUtils.triangulateShape(rings[0],rings.slice(1)),pts=rings.flat()
 for(const f of faces)for(const i of f.reverse()){const a=pts[i];roof.pos.push(a.x,h,a.y);roof.uv.push((a.x+2450)/4200,1-(a.y+1900)/4200)}
 if(building.profile)continue
 for(const ring of rings)for(let i=0;i<ring.length;i++){
 const a=ring[i],d=ring[(i+1)%ring.length],l=a.distanceTo(d)
 if(l<.05||building.n==='Shields Library'&&Math.max(a.x,d.x)<380)continue
 let count=l<1.25?0:Math.round(l/3.3)||1,u=Math.floor(rand()*180)/8,v=Math.floor(rand()*80)/4
 function vertex(p,y){wall.pos.push(p.x,y,p.y);wall.uv.push(u+(p===d?count/8:0),v+(y?floors/4:0))}
 vertex(a,h);vertex(d,h);vertex(a,0);vertex(d,h);vertex(d,0);vertex(a,0)
 if(!building.pitchMesh)edges.push(a.x,h+.06,a.y,d.x,h+.06,d.y)
 }
 }
}
for(const [key,{pos,uv}] of batches){
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals()
 const mesh=new T.Mesh(geo,wallMats[Number(key.split(':')[1])]||roofMat);mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh)
}
pitchedRoofs(scene,b)
details(scene,b,height,lamps,rand)
const rimGeo=new T.BufferGeometry();rimGeo.setAttribute('position',new T.Float32BufferAttribute(edges,3))
const rimMat=new T.LineBasicMaterial({color:'#acafa9'});scene.add(new T.LineSegments(rimGeo,rimMat))
const sun=new T.DirectionalLight(0xffefcf,2),ambient=new T.HemisphereLight(0xddedff,0xf2d6ae,1.4)
scene.add(sun,ambient,sun.target)
sun.target.userData.live=true
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
sun.castShadow=true;sun.shadow.mapSize.setScalar(mobile?1024:2048)
sun.shadow.camera.near=5;sun.shadow.camera.far=1400;sun.shadow.bias=-.00042;sun.shadow.normalBias=.138
sun.shadow.radius=1.45;sun.shadow.autoUpdate=false
let previousPos=new V(1e5,1e5,1e5),lightDir=new V(),extent=0
function shadows(){
 const next=camera.position.y<24?100:camera.position.y<135?305:515
 const point=camera.getWorldDirection(new V());point.y=0;point.multiplyScalar(next*.52).add(camera.position);point.y=0
 if(point.distanceTo(previousPos)>next*.23||extent!==next){
 extent=next;previousPos.copy(point);sun.position.copy(lightDir).multiplyScalar(680).add(point);sun.target.position.copy(point)
 const c=sun.shadow.camera;c.left=c.bottom=-next;c.right=c.top=next;c.updateProjectionMatrix();sun.shadow.needsUpdate=true
 }
}

scene.fog=new T.FogExp2(0xc1d9eb,.00145)
const skyMat=new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,
 uniforms:{dayTex:{value:asset.kloofendal_48d_partly_cloudy_puresky},nightTex:{value:asset.qwantani_night_puresky},eveningTex:{value:asset.qwantani_sunset_puresky},sky:{value:new C()},horizon:{value:new C()},sun:{value:new V()},cloud:{value:0},day:{value:0},tick:{value:0},wind:{value:new T.Vector2()}},
 vertexShader:'varying vec3 ray; void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`
 uniform sampler2D dayTex,nightTex,eveningTex;varying vec3 ray; uniform vec3 sky,horizon,sun; uniform float day,tick,cloud;uniform vec2 wind;
 float hash(vec2 p){return fract(sin(dot(p,vec2(47.31,253.8)))*16745.235);}
 float noise(vec2 p){vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);}
 void main(){
 vec3 d=normalize(ray);float y=max(0.,d.y),sd=max(0.,dot(d,sun));
 vec3 col=mix(horizon,sky,smoothstep(-.05,.7,pow(y,.63)));
 vec2 uv=d.xz/(.035+y)*2.+tick*wind;
 float n=noise(uv)*.53+noise(uv*2.6)*.25+noise(uv*6.)*.15+noise(uv*13.)*.07;
 float clouds=smoothstep(.67-cloud*.61,.89-cloud*.54,n)*smoothstep(.0,.09,y);
 float dusk=1.-smoothstep(.01,.19,abs(sun.y));
 float azimuth=atan(d.z,d.x)-atan(sun.z,sun.x);
 vec2 st=vec2(azimuth/6.283185+.58,asin(clamp(y,0.,1.))/3.141593+.5);
 vec3 noon=textureGrad(dayTex,st+vec2(.015,tick*.000025),clamp(dFdx(st),-.002,.002),clamp(dFdy(st),-.002,.002)).rgb;
 vec3 evening=textureGrad(eveningTex,st,clamp(dFdx(st),-.002,.002),clamp(dFdy(st),-.002,.002)).rgb;
 vec3 night=textureGrad(nightTex,st+vec2(.32,0.),clamp(dFdx(st),-.002,.002),clamp(dFdy(st),-.002,.002)).rgb*vec3(.045,.105,.21);
 float skyMix=smoothstep(-.02,.2,y);
 vec3 real=mix(night,noon*1.01,day);
 real=mix(real,evening*vec3(1.04,.86,.72),dusk);
 col=mix(horizon,real,skyMix);
 col=mix(col,mix(sky,horizon,.48+.39*n),clouds*cloud*.97);
 col+=vec3(1.,.67,.3)*(pow(sd,50.)*.32+pow(sd,680.)*.76+smoothstep(.99993,.99997,sd)*2.)*smoothstep(-.15,.03,sun.y)*(1.-cloud);
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`})
const sky=new T.Mesh(new T.SphereGeometry(2600,36,24),skyMat);sky.renderOrder=-2;sky.userData.live=true;scene.add(sky)
const rainGeo=new T.BufferGeometry(),drops=new Float32Array(2400*6)
for(let i=0;i<drops.length;i+=6){drops[i]=rand()*50-25;drops[i+1]=rand()*40-16;drops[i+2]=rand()*50-25}
rainGeo.setAttribute('position',new T.BufferAttribute(drops,3).setUsage(T.DynamicDrawUsage))
const rain=new T.LineSegments(rainGeo,new T.LineBasicMaterial({color:0xb3d6ff,transparent:true,opacity:.44,depthWrite:false}));rain.frustumCulled=false;rain.userData.live=true;scene.add(rain)
const U=skyMat.uniforms
// Shared with the photorealistic tiles, which carry baked daylight.
export const daylight={f:1,cloud:0,dark:0,sun:new C(1,1,1),sky:new C(1,1,1)}
export function lighting(time,weather){
 const day=new Date(),n=(Date.UTC(day.getUTCFullYear(),day.getUTCMonth(),day.getUTCDate())-Date.UTC(day.getUTCFullYear(),0,0))/86400000
 const lat=38.54*PI/180,dec=.4091*Math.sin(2*PI*(n-81)/365),angle=2*PI*(n-81)/364
 const correction=(9.87*Math.sin(2*angle)-7.53*Math.cos(angle)-1.5*Math.sin(angle))/60
 const hr=day.getUTCHours()+day.getUTCMinutes()/60+day.getUTCSeconds()/3600-121.754/15+correction
 const a=time==='day'?.3:time==='night'?PI:time==='sunset'?Math.acos(-Math.tan(lat)*Math.tan(dec))-.055:(hr-12)*PI/12
 const dir=U.sun.value.set(-Math.cos(dec)*Math.sin(a),Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(a),Math.sin(lat)*Math.cos(dec)*Math.cos(a)-Math.cos(lat)*Math.sin(dec))
 const f=T.MathUtils.smoothstep(dir.y,-.16,.21),dusk=1-T.MathUtils.smoothstep(Math.abs(dir.y),.02,.2),cloud=weather.cloud
 const horizon=U.horizon.value.set('#37445d').lerp(new C('#c2d1db'),f).lerp(new C('#f5b37d'),dusk*.91).lerp(new C(f>.5?'#b8c8d4':'#354458'),cloud*.8)
 U.sky.value.set('#06112c').lerp(new C('#418cd6'),f).lerp(new C('#4f5895'),dusk*.74).lerp(new C(f>.5?'#91a5b8':'#11203a'),cloud*.82)
 U.cloud.value=cloud;U.day.value=f
 U.wind.value.set(Math.sin(weather.windDir),-Math.cos(weather.windDir)).multiplyScalar(.002+weather.wind*.00075)
 scene.fog.color.copy(horizon);scene.fog.density=(weather.fog?.0045:weather.rain?.00245:.00105)
 lightDir.copy(dir)
 if(dir.y<0)lightDir.set(.27,.78,-.35).normalize()
 if(lightDir.y<.14)lightDir.y=.14
 extent=0
 sun.color.set('#aec8ff').lerp(new C('#fff0d6'),f).lerp(new C('#ff9b52'),dusk)
 sun.intensity=(.22+f*3.24)*(1-cloud*.72)
 ambient.intensity=.47+f*.81+.56*f*cloud;ambient.color.set('#adcbfd').lerp(new C('#ebf7ff'),f)
 ambient.groundColor.set('#788ec9').lerp(new C('#f5d9b9'),f)
 const dark=1-T.MathUtils.smoothstep(dir.y,-.08,.18)
 Object.assign(daylight,{f,cloud,dark});daylight.sun.copy(sun.color);daylight.sky.copy(ambient.color)
 reflectionWeather(f,weather.wind);artLight(dark);landmarkLight(dark)
 distantMat.opacity=dark*.88;groundMat.emissiveIntensity=dark*.57;for(const mat of pathMaterials)mat.emissiveIntensity=dark*.57;glowMat.opacity=.93*dark;rimMat.color.set('#334358').lerp(new C('#bab7b0'),f)
 for(const mat of wallMats)mat.emissiveIntensity=2.36*dark
 rain.visible=weather.rain;bulbMat.color.set(dark>.2?'#fff4d0':'#c8c5ba')
}
export function skyFrame(now,dt){
 updateGarden(camera.position);reflectionTime(now);parkBikes(camera.position);updateLawn(camera.position);updateTrees(camera.position);shadows();sky.position.copy(camera.position);U.tick.value=now
 if(!rain.visible)return
 rain.position.copy(camera.position)
 for(let i=0;i<drops.length;i+=6){
 drops[i+1]-=dt*18;if(drops[i+1]<-16)drops[i+1]+=40
 drops[i+3]=drops[i]+U.wind.value.x*12;drops[i+4]=drops[i+1]+.58;drops[i+5]=drops[i+2]+U.wind.value.y*12
 }
 rainGeo.attributes.position.needsUpdate=true
}

// Path edges are drawn as meshes so they stay sharp at eye level.
for(const kind of ['Street','Shared_w/Bike','Ped_Only']){
 const pos=[],uv=[]
 for(const poly of m[kind]){
 const rings=poly.map(r=>{const a=[];for(let i=0;i<r.length-2;i+=2)a.push(new T.Vector2(r[i]/4,r[i+1]/4));return a}).filter(r=>r.length>2)
 if(!rings.length)continue
 const faces=T.ShapeUtils.triangulateShape(rings[0],rings.slice(1)),pts=rings.flat()
 for(const f of faces)for(const i of f){
 const a=pts[i];pos.push(a.x,.018,a.y);uv.push((a.x+2450)/4200,1-(a.y+1900)/4200)
 }
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals()
 const mat=new T.MeshLambertMaterial({color:kind==='Street'?0x747575:kind==='Ped_Only'?0xc5bda9:0xa6a391,side:T.DoubleSide,emissive:groundMat.emissive,emissiveMap:groundMat.emissiveMap})
 mat.onBeforeCompile=s=>{
 s.uniforms.grain={value:kind==='Street'?asset.asphalt_03:kind==='Ped_Only'?asset.concrete_pavement:asset.brushed_concrete};s.uniforms.kind={value:kind==='Street'?0:kind==='Ped_Only'?1:2}
 s.fragmentShader='uniform float kind;uniform sampler2D grain;\n'+s.fragmentShader.replace('#include <map_fragment>',`
 vec2 wp=vEmissiveMapUv*4200.;
 vec2 f=abs(fract(wp*.42)-.5)/max(fwidth(wp*.42),vec2(.00001));
 float seams=(1.-smoothstep(.0,.9,min(f.x,f.y)))*(1.-smoothstep(.025,.15,length(fwidth(wp))));
 vec3 texel=texture2D(grain,wp*.27).rgb;
 float grey=dot(texel,vec3(.25,.6,.15));
 vec3 concrete=mix(texel,vec3(grey),.64)*vec3(1.82,1.86,1.87);
 float field=texture2D(grain,wp/31.).g;
 diffuseColor.rgb=mix(concrete*(1.-.23*seams),vec3(grey*1.65),1.-step(.5,kind))*(.84+field*1.18);
 
 `)
 }
 mat.customProgramCacheKey=()=>'pavement';pathMaterials.push(mat)
 const mesh=new T.Mesh(geo,mat);mesh.renderOrder=-1;scene.add(mesh)
}
