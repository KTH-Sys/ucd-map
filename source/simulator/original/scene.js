import * as T from 'three'
import data from '../map.json'
import lamps from './lights.json'
export const {m,b,t}=data
export const scene=new T.Scene(),camera=new T.PerspectiveCamera(65,1,.09,3300)
export const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
document.getElementById('world').append(renderer.domElement)
const V=T.Vector3, C=T.Color, PI=Math.PI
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
obstacle.translate(2450,1500)
path(obstacle,m.water,'#ff0000','#ff0000',1)
for(const v of b){const red='rgb('+Math.ceil(v.h)+',0,0)';path(obstacle,v.p,red,red,1.1)}
for(let i=0;i<t.length;i+=3){obstacle.fillStyle='#050000';obstacle.fillRect(t[i]-.37,t[i+1]-.37,.74,.74)}
const heights=obstacle.getImageData(0,0,4200,3400).data
export function height(x,z){if(x< -2260||x>1550||z< -1300||z>1720)return 500
const i=(Math.floor(x+2450)+Math.floor(z+1500)*4200)*4
return heights[i+3]>105?heights[i]:0}
mini.scale(.5,.5);mini.translate(2450,1500);mini.fillStyle='#2d454e';mini.fillRect(-2450,-1500,4200,3400)
for(const [k,c] of Object.entries({campus:'#284d46',grass:'#3a7252',pitch:'#498456',water:'#3d90b9',Parking:'#405562',Street:'#9aaab0','Shared_w/Bike':'#839b9b',Ped_Only:'#648384'}))path(mini,m[k],c)
for(const v of b)path(mini,v.p,'#8998a6','#182e42',1.6)
const image=new Image();image.src='data:image/jpeg;base64,PHOTO_HERE'
export const ready=image.decode()
const photo=new T.Texture(image);photo.colorSpace=T.SRGBColorSpace;photo.anisotropy=8;ready.then(()=>photo.needsUpdate=true)
const lightmap=canvas(2048)
lightmap.scale(2048/4200,2048/4200);lightmap.translate(2450,1900)
lightmap.fillStyle='black';lightmap.fillRect(-2450,-1900,4200,4200)
const halo=canvas(64)
let g=halo.createRadialGradient(32,32,0,32,32,32)
g.addColorStop(0,'#fff7dc');g.addColorStop(.26,'#ffdd9890');g.addColorStop(.65,'#ffae4b32');g.addColorStop(1,'#ffb45100')
halo.fillStyle=g;halo.fillRect(0,0,64,64)
for(const [x,z] of lamps)lightmap.drawImage(halo.canvas,x-14,z-14,28,28)
const base=canvas(3840)
base.scale(3840/4200,3840/4200);base.translate(2450,1900)
ready.then(()=>{
 base.drawImage(image,-2450,-1900,4200,4200)
 path(base,m.campus,'#7190484f')
 path(base,m.grass,'#689743c4');path(base,m.pitch,'#719448b0');path(base,m.water,'#387d8de6')
 path(base,m.Street,'#656765ab','#c4bda8',.7)
 path(base,m['Shared_w/Bike'],'#ada99972');path(base,m.Ped_Only,'#c5bda748')
 base.strokeStyle='#f9f3da';base.lineWidth=.65;for(let r of m.lines){base.beginPath();for(let i=0;i<r.length;i+=2)base.lineTo(r[i]/4,r[i+1]/4);base.stroke()}
 base.fillStyle='#112b1a44'
 for(let i=0;i<t.length;i+=3){const r=Math.abs(t[i+2])*.34;base.beginPath();base.arc(t[i],t[i+1],r,0,PI*2);base.fill()}
 for(const v of b)path(base,v.p,'#433f35','#2a211933',5)
 groundMat.map.needsUpdate=true
})
const grain=canvas(512);const pix=grain.createImageData(512,512)
for(let i=0;i<pix.data.length;i+=4){let l=177+rand()*78;pix.data.set([l,l,l,255],i)}
grain.putImageData(pix,0,0)
const grainTex=texture(grain,false);grainTex.wrapS=grainTex.wrapT=T.RepeatWrapping
const groundMat=new T.MeshLambertMaterial({map:texture(base),emissiveMap:texture(lightmap,false),emissive:0xffcd8c})
groundMat.onBeforeCompile=s=>{s.uniforms.grain={value:grainTex};s.fragmentShader='uniform sampler2D grain;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb *= texture2D(grain,vMapUv*620.).rgb*1.13;')}
const pathMaterials=[];
const floor=new T.Mesh(new T.PlaneGeometry(4200,4200),groundMat);floor.rotation.x=-PI/2;floor.position.set(-350,0,200);scene.add(floor)
const outer=new T.Mesh(new T.PlaneGeometry(12000,12000),new T.MeshLambertMaterial({color:'#65734a'}));outer.rotation.x=-PI/2;outer.position.y=-1;scene.add(outer)
const poleMaterial=new T.MeshLambertMaterial({color:0x393e42}),bulbMat=new T.MeshBasicMaterial({color:0xffe9b0})
const dummy=new T.Object3D()
function batch(geo,mat,items){
 const cells=new Map()
 for(const p of items){const key=Math.floor(p[0]/240)+','+Math.floor(p[2]/240);if(!cells.has(key))cells.set(key,[]);cells.get(key).push(p)}
 for(const list of cells.values()){
 const mesh=new T.InstancedMesh(geo,mat,list.length)
 list.forEach(([x,y,z,w,h,d,c,rot=0],i)=>{dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(0,rot,0);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);if(c)mesh.setColorAt(i,new C(c))})
 scene.add(mesh)
 }
}
batch(new T.CylinderGeometry(.054,.083,1,5),poleMaterial,lamps.map(([x,z])=>[x,2.08,z,1,4.16,1]))
batch(new T.SphereGeometry(1,6,4),bulbMat,lamps.map(([x,z])=>[x,4.22,z,.25,.21,.25]))
const lp=new T.BufferGeometry().setFromPoints(lamps.map(([x,z])=>new V(x,4.22,z)))
const glowMat=new T.PointsMaterial({size:4,map:texture(halo),color:'#ffda95',depthWrite:false,transparent:true,blending:T.AdditiveBlending})
scene.add(new T.Points(lp,glowMat))
const crowns=[],pines=[],trunks=[],palette=['#446a33','#577f3c','#6e8834','#4b722d','#6e8c43','#386249','#739149']
for(let i=0;i<t.length;i+=3){
 const h=Math.abs(t[i+2])*(.92+.27*rand()),w=h*(.26+rand()*.14),x=t[i],z=t[i+1],c=palette[Math.floor(rand()*palette.length)]
 trunks.push([x,h*.31,z,h*.022,h*.62,h*.022])
 if(t[i+2]<0){pines.push([x,h*.58,z,w*.76,h*.97,w*.76,'#2f6141']);continue}
 crowns.push([x,h*.705,z,w,h*.365,w,c,rand()*PI])
 if(h>=7)for(let j=0;j<2;j++){const a=rand()*PI*2;crowns.push([x+Math.cos(a)*w*.67,h*(.51+.17*rand()),z+Math.sin(a)*w*.67,w*.63,h*.23,w*.67,c,a])}
}
batch(new T.CylinderGeometry(.55,1,1,6),new T.MeshLambertMaterial({color:'#694e3a'}),trunks)
const leaves=new T.MeshLambertMaterial({flatShading:true})
batch(new T.IcosahedronGeometry(1,0),leaves,crowns);batch(new T.ConeGeometry(1,1,8),leaves,pines)
// Repeat glazed bays at a scale set by each wall length and floor count.
const wallMats=[]
function facade(k){
 const day=canvas(1024,512),lit=canvas(1024,512)
 day.fillStyle=['#d7c9ac','#a15d46','#c3ac8e','#e6e0cf','#c3b295','#bca799'][k];day.fillRect(0,0,1024,512)
 lit.fillStyle='#000';lit.fillRect(0,0,1024,512)
 for(let z=0;z<512;z+=128){
 day.fillStyle='#44332777';day.fillRect(0,z,1024,6)
 if(k===1){for(let a=z;a<z+128;a+=6){day.fillStyle='#53393342';day.fillRect(0,a,1024,1);for(let j=(a%12)*2;j<1024;j+=20)day.fillRect(j,a,1,6)}}
 for(let x=0;x<1024;x+=128){
 const w=[84,69,107,116,90,72][k],a=x+64-w/2
 day.fillStyle='#352c2e7c';day.fillRect(a-3,z+25,w+6,72)
 day.fillStyle=['#466375','#354c5e','#4d6877','#5f7d8b'][Math.floor(rand()*4)];day.fillRect(a,z+29,w,64)
 day.fillStyle='#ffffff32';day.fillRect(a,z+29,w,17)
 day.fillStyle='#262c31';day.fillRect(x+62,z+29,4,64);day.fillRect(a,z+47,w,3)
 day.fillStyle='#eee0c9';day.fillRect(a-5,z+96,w+10,4)
 if(rand()<.55){lit.fillStyle=['#ffe0a4','#ffcf83','#fff2d7','#bdcfea','#ffb95d'][Math.floor(rand()*5)];lit.fillRect(a,z+29,w,64);lit.fillStyle='#0b0c10';lit.fillRect(x+62,z+29,4,64);lit.fillRect(a,z+47,w,3)}
 }
 }
 const mat=new T.MeshLambertMaterial({map:texture(day),emissiveMap:texture(lit),emissive:0xffebcc,side:T.DoubleSide})
 for(const t of [mat.map,mat.emissiveMap])t.wrapS=t.wrapT=T.RepeatWrapping
 wallMats.push(mat);return mat
}
for(let i=0;i<6;i++)facade(i)
const roofMat=new T.MeshLambertMaterial({map:photo,side:T.DoubleSide})
const batches=new Map(),edges=[]
function section(k){if(!batches.has(k))batches.set(k,{pos:[],uv:[]});return batches.get(k)}
for(const building of b){
 const {h,x,z}=building,cell=Math.floor(x/350)+','+Math.floor(z/350)
 const wall=section(cell+':'+building.c),roof=section(cell+':6')
 const floors=Math.max(1,Math.round(h/3.85))
 for(const poly of building.p){
 const rings=poly.map(r=>{const a=[];for(let i=0;i<r.length-2;i+=2)a.push(new T.Vector2(r[i]/4,r[i+1]/4));return a}).filter(r=>r.length>2)
 if(!rings.length)continue
 const faces=T.ShapeUtils.triangulateShape(rings[0],rings.slice(1)),pts=rings.flat()
 for(const f of faces)for(const i of f){const a=pts[i];roof.pos.push(a.x,h,a.y);roof.uv.push((a.x+2450)/4200,1-(a.y+1900)/4200)}
 for(const ring of rings)for(let i=0;i<ring.length;i++){
 const a=ring[i],d=ring[(i+1)%ring.length],l=a.distanceTo(d)
 if(l<.05)continue
 let count=l<1.25?0:Math.round(l/3.3)||1,u=Math.floor(rand()*8)/8,v=Math.floor(rand()*4)/4
 function vertex(p,y){wall.pos.push(p.x,y,p.y);wall.uv.push(u+(p===d?count/8:0),v+(y?floors/4:0))}
 vertex(a,h);vertex(d,h);vertex(a,0);vertex(d,h);vertex(d,0);vertex(a,0)
 edges.push(a.x,h+.06,a.y,d.x,h+.06,d.y)
 }
 }
}
for(const [key,{pos,uv}] of batches){
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals()
 scene.add(new T.Mesh(geo,wallMats[Number(key.split(':')[1])]||roofMat))
}
const rimGeo=new T.BufferGeometry();rimGeo.setAttribute('position',new T.Float32BufferAttribute(edges,3))
const rimMat=new T.LineBasicMaterial({color:'#acafa9'});scene.add(new T.LineSegments(rimGeo,rimMat))
const sun=new T.DirectionalLight(0xffefcf,2),ambient=new T.HemisphereLight(0xddedff,0xf2d6ae,1.4)
scene.add(sun,ambient)
scene.fog=new T.FogExp2(0xc1d9eb,.00145)
const skyMat=new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,
 uniforms:{sky:{value:new C()},horizon:{value:new C()},sun:{value:new V()},cloud:{value:0},day:{value:0},tick:{value:0},wind:{value:new T.Vector2()}},
 vertexShader:'varying vec3 ray; void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`
 varying vec3 ray; uniform vec3 sky,horizon,sun; uniform float day,tick,cloud;uniform vec2 wind;
 float hash(vec2 p){return fract(sin(dot(p,vec2(47.31,253.8)))*16745.235);}
 float noise(vec2 p){vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);}
 void main(){
 vec3 d=normalize(ray);float y=max(0.,d.y),sd=max(0.,dot(d,sun));
 vec3 col=mix(horizon,sky,smoothstep(-.05,.7,pow(y,.63)));
 vec2 uv=d.xz/(.035+y)*2.+tick*wind;
 float n=noise(uv)*.53+noise(uv*2.6)*.25+noise(uv*6.)*.15+noise(uv*13.)*.07;
 float clouds=smoothstep(.67-cloud*.61,.89-cloud*.54,n)*smoothstep(.0,.09,y);
 float stars=step(.997,hash(floor(d.xz/(y+.8)*850.)))*smoothstep(.035,.26,y);
 col+=vec3(.85,.9,1.)*stars*(1.-day)*.82;
 col+=vec3(1.,.69,.35)*(pow(sd,22.)*.41+pow(sd,440.)*.65+smoothstep(.99979,.99986,sd)*2.)*smoothstep(-.2,.03,sun.y);
 col=mix(col,mix(sky,horizon,.52)+vec3(.24,.24,.25)*n*day,clouds*.94);
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`})
const sky=new T.Mesh(new T.SphereGeometry(2600,36,24),skyMat);sky.renderOrder=-2;scene.add(sky)
const rainGeo=new T.BufferGeometry(),drops=new Float32Array(2400*6)
for(let i=0;i<drops.length;i+=6){drops[i]=rand()*50-25;drops[i+1]=rand()*40-16;drops[i+2]=rand()*50-25}
rainGeo.setAttribute('position',new T.BufferAttribute(drops,3))
const rain=new T.LineSegments(rainGeo,new T.LineBasicMaterial({color:0xb3d6ff,transparent:true,opacity:.44,depthWrite:false}));rain.frustumCulled=false;scene.add(rain)
const U=skyMat.uniforms
export function lighting(time,weather){
 const day=new Date(),n=(Date.UTC(day.getUTCFullYear(),day.getUTCMonth(),day.getUTCDate())-Date.UTC(day.getUTCFullYear(),0,0))/86400000
 const lat=38.54*PI/180,dec=.4091*Math.sin(2*PI*(n-81)/365),angle=2*PI*(n-81)/364
 const correction=(9.87*Math.sin(2*angle)-7.53*Math.cos(angle)-1.5*Math.sin(angle))/60
 const hr=day.getUTCHours()+day.getUTCMinutes()/60+day.getUTCSeconds()/3600-121.754/15+correction
 const a=time==='day'?.3:time==='night'?PI:time==='sunset'?Math.acos(-Math.tan(lat)*Math.tan(dec))-.055:(hr-12)*PI/12
 const dir=U.sun.value.set(-Math.cos(dec)*Math.sin(a),Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(a),Math.sin(lat)*Math.cos(dec)*Math.cos(a)-Math.cos(lat)*Math.sin(dec))
 const f=T.MathUtils.smoothstep(dir.y,-.16,.21),dusk=1-T.MathUtils.smoothstep(Math.abs(dir.y),.02,.2),cloud=weather.cloud
 const horizon=U.horizon.value.set('#304560').lerp(new C('#c3e4f9'),f).lerp(new C('#ffad78'),dusk*.91).lerp(new C(f>.5?'#b8c8d4':'#354458'),cloud*.8)
 U.sky.value.set('#060e25').lerp(new C('#418cd6'),f).lerp(new C('#4f5895'),dusk*.74).lerp(new C(f>.5?'#91a5b8':'#11203a'),cloud*.82)
 U.cloud.value=cloud;U.day.value=f
 U.wind.value.set(Math.sin(weather.windDir),-Math.cos(weather.windDir)).multiplyScalar(.002+weather.wind*.00075)
 scene.fog.color.copy(horizon);scene.fog.density=(weather.fog?.0045:weather.rain?.00245:.0013)
 sun.position.copy(dir).multiplyScalar(150)
 if(dir.y<0)sun.position.set(30,70,-50)
 sun.color.set('#aec8ff').lerp(new C('#fff0d6'),f).lerp(new C('#ff9b52'),dusk)
 sun.intensity=(.37+f*1.94)*(1-cloud*.72)
 ambient.intensity=.42+f*1.45;ambient.color.set('#94bffe').lerp(new C('#ebf7ff'),f)
 ambient.groundColor.set('#788ec9').lerp(new C('#f5d9b9'),f)
 const dark=1-T.MathUtils.smoothstep(dir.y,-.08,.18)
 groundMat.emissiveIntensity=dark*.48;for(const mat of pathMaterials)mat.emissiveIntensity=dark*.48;glowMat.opacity=.68*dark;rimMat.color.set('#334358').lerp(new C('#bab7b0'),f)
 for(const mat of wallMats)mat.emissiveIntensity=.89*dark
 rain.visible=weather.rain;bulbMat.color.set(dark>.2?'#fff4d0':'#c8c5ba')
}
export function skyFrame(now,dt){
 sky.position.copy(camera.position);U.tick.value=now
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
 s.uniforms.grain={value:grainTex}
 s.fragmentShader='uniform sampler2D grain;\n'+s.fragmentShader.replace('#include <map_fragment>',`
 vec2 wp=vEmissiveMapUv*4200.;
 vec2 f=abs(fract(wp*.42)-.5)/max(fwidth(wp*.42),vec2(.00001));
 float seams=(1.-smoothstep(.0,.9,min(f.x,f.y)))*(1.-smoothstep(.025,.15,length(fwidth(wp))));
 diffuseColor.rgb*=(texture2D(grain,wp*.11).rgb*1.10)*(1.-.23*seams);
 `)
 }
 mat.customProgramCacheKey=()=>'pavement';pathMaterials.push(mat)
 const mesh=new T.Mesh(geo,mat);mesh.renderOrder=-1;scene.add(mesh)
}
