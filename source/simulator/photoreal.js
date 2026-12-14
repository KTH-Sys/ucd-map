// Optional Google imagery: Photorealistic 3D Tiles streamed with NASA-AMMOS 3DTilesRendererJS,
// and a Maps Embed Street View panel that follows the player. Both use the visitor's own API key,
// kept in this browser's localStorage and never bundled. Without a key the simulator is unchanged.
import * as T from 'three'
import {TilesRenderer,WGS84_ELLIPSOID} from '3d-tiles-renderer/three'
import {GoogleCloudAuthPlugin} from '3d-tiles-renderer/core/plugins'
import {GLTFExtensionsPlugin,TileCompressionPlugin,UnloadTilesPlugin,TilesFadePlugin} from '3d-tiles-renderer/three/plugins'
import {DRACOLoader} from 'three/examples/jsm/loaders/DRACOLoader.js'
import {scene,camera,renderer,daylight,height} from './scene.js'

const $=id=>document.getElementById(id),DEG=Math.PI/180,STORE='ucd-live-google-key'
const LAT=38.54,LON=-121.754
export const geo=(x,z)=>[LAT-z/111000,LON+x/87150]
let key='',tiles=null,on=false,notice=()=>{},failed=false
try{key=localStorage.getItem(STORE)||''}catch{}

// Local frame: x east and z south in the simulator's degree scale, y up, ground near y=0.
const lat0=LAT*DEG,lon0=LON*DEG,e2=.00669437999014,s=Math.sin(lat0)
const N=6378137/Math.sqrt(1-e2*s*s),M=6378137*(1-e2)/Math.pow(1-e2*s*s,1.5)
const kx=87150/(N*Math.cos(lat0)*DEG),kz=111000/(M*DEG)
const fromEcef=WGS84_ELLIPSOID.getEastNorthUpFrame(lat0,lon0,0,new T.Matrix4()).invert()
const shape=new T.Matrix4().makeScale(kx,1,kz).multiply(new T.Matrix4().makeRotationX(-Math.PI/2)).multiply(fromEcef)
// Davis sits about 16 m above NAVD88 and the geoid is about 32 m below the ellipsoid here.
let lift=16.5,calibrated=0,lastProbe=0
function place(){
 const g=tiles.group
 g.matrix.makeTranslation(0,lift,0).multiply(shape)
 g.matrix.decompose(g.position,g.quaternion,g.scale)
 g.updateMatrixWorld(true)
}

const basic=new Set(),tint=new T.Color(),white=new T.Color(1,1,1)
function start(){
 if(tiles)return
 failed=false
 tiles=new TilesRenderer()
 tiles.registerPlugin(new GoogleCloudAuthPlugin({apiToken:key,autoRefreshToken:true}))
 const draco=new DRACOLoader().setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/')
 tiles.registerPlugin(new GLTFExtensionsPlugin({dracoLoader:draco}))
 tiles.registerPlugin(new TileCompressionPlugin())
 tiles.registerPlugin(new UnloadTilesPlugin())
 tiles.registerPlugin(new TilesFadePlugin())
 tiles.errorTarget=12
 tiles.group.name='google-photorealistic'
 tiles.group.userData.live=true
 tiles.setCamera(camera);tiles.setResolutionFromRenderer(camera,renderer)
 tiles.addEventListener('load-model',({scene:model})=>model.traverse(c=>{
  if(!c.material)return
  for(const m of [c.material].flat())if(m.isMeshBasicMaterial){basic.add(m);m.color.copy(tint)}
 }))
 tiles.addEventListener('dispose-model',({scene:model})=>model.traverse(c=>{if(c.material)for(const m of [c.material].flat())basic.delete(m)}))
 tiles.addEventListener('load-error',({error,tile})=>{
  if(failed||tile)return
  failed=true;notice('Google 3D Tiles refused the key. Enable the Map Tiles API for it.',5200);console.warn(error)
  toggle(false)
 })
 place();scene.add(tiles.group)
}
// Hide the procedural campus on a camera layer so gameplay, collisions and data stay in place.
function hideWorld(hide){
 for(const o of scene.children){
  if(o.userData.live||o.isLight)continue
  o.traverse(c=>c.layers.set(hide?5:0))
 }
}
export function toggle(value=!on){
 if(value&&!key){$('settings').hidden=false;$('gkey').focus();notice('Paste a Google Maps API key in Time and weather settings first',3600);value=false}
 on=value;$('photoreal').checked=on;document.body.classList.toggle('photoreal',on)
 if(on){start();tiles.group.visible=true;calibrated=0;notice('Photorealistic Google 3D. Imagery shows the date Google captured it.',3200)}
 else if(tiles)tiles.group.visible=false
 hideWorld(on)
}

// Calibrate ground height under the player against the photogrammetry mesh: open ground only,
// the lower quartile of hits so canopy and cars do not lift the street.
const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0),probe=new T.Vector3()
ray.firstHitOnly=true
function calibrate(pos){
 const ys=[]
 for(let i=0;i<20;i++){
  const a=i*2.39996,r=4+i*1.9,x=pos.x+r*Math.cos(a),z=pos.z+r*Math.sin(a)
  if(height(x,z)>0)continue
  probe.set(x,400,z);ray.set(probe,down)
  const hit=ray.intersectObject(tiles.group,true)[0]
  if(hit)ys.push(hit.point.y)
 }
 if(ys.length<5)return
 ys.sort((p,q)=>p-q)
 const ground=ys[Math.floor(ys.length*.25)]
 if(Math.abs(ground)>60)return
 lift-=calibrated?ground*.5:ground;calibrated++;place()
}

export function photoFrame(now,pos){
 if(!on||!tiles)return
 camera.updateMatrixWorld();tiles.setResolutionFromRenderer(camera,renderer);tiles.update()
 if(now-lastProbe>(calibrated<3?700:2600)){lastProbe=now;calibrate(pos)}
}

// Baked photographs ignore scene lights. Dim and tint them with the simulated sky instead.
let lastTint=0,lastLayers=0
function shade(now){
 if(now-lastTint<250)return
 lastTint=now
 const k=.11+.89*daylight.f*(1-.28*daylight.cloud)
 tint.copy(white).lerp(daylight.sky,.55*daylight.dark).lerp(daylight.sun,.18*(1-daylight.f)*(1-daylight.dark)).multiplyScalar(k)
 for(const m of basic)m.color.copy(tint)
 if(now-lastLayers>2000){lastLayers=now;hideWorld(true)}
}
function credits(){
 const list=tiles.getAttributions([]).filter(a=>a.type==='string').map(a=>a.value)
 $('gcredit').textContent='Google'+(list.length?' · '+list.join(' · '):'')
}

// Street View: Maps Embed API (no per-load billing). Reload only after a real move or turn.
let svOn=false,last=null,lastLoad=0
export function street(value=!svOn){
 if(value&&!key){$('settings').hidden=false;$('gkey').focus();notice('Paste a Google Maps API key in Time and weather settings first',3600);value=false}
 svOn=value;$('svpanel').checked=svOn;$('sv').hidden=!svOn
 if(!svOn){$('svframe').src='about:blank';last=null}
}
function follow(now,pos,yaw,pitch,flying){
 const deg=(yaw*180/Math.PI%360+360)%360
 if(last){
  const moved=Math.hypot(pos.x-last.x,pos.z-last.z),turned=Math.abs(((deg-last.deg+540)%360)-180)
  if(moved<9&&turned<28||now-lastLoad<1400)return
 }
 last={x:pos.x,z:pos.z,deg};lastLoad=now
 const [lat,lng]=geo(pos.x,pos.z),fov=Math.round(T.MathUtils.clamp(camera.fov*camera.aspect,30,100))
 const tilt=Math.round(T.MathUtils.clamp(flying?0:pitch*180/Math.PI,-60,60))
 $('svframe').src='https://www.google.com/maps/embed/v1/streetview?key='+encodeURIComponent(key)+'&location='+lat.toFixed(6)+','+lng.toFixed(6)+'&heading='+Math.round(deg)+'&pitch='+tilt+'&fov='+fov
 $('svopen').href='https://www.google.com/maps/@?api=1&map_action=pano&viewpoint='+lat.toFixed(6)+'%2C'+lng.toFixed(6)+'&heading='+Math.round(deg)
}
export function photoHud(now,pos,yaw,pitch,flying){
 if(on&&tiles){shade(now);credits()}
 if(svOn)follow(now,pos,yaw,pitch,flying)
}

export function photoInit(say){
 notice=say
 const field=$('gkey')
 field.value=key
 field.onkeydown=e=>{
  e.stopPropagation()
  if(e.key==='Enter')field.blur()
  if(e.key==='Escape'){field.value=key;field.blur();$('settings').hidden=true}
 }
 field.onchange=()=>{
  key=field.value.trim()
  try{key?localStorage.setItem(STORE,key):localStorage.removeItem(STORE)}catch{}
  if(tiles){scene.remove(tiles.group);tiles.dispose();tiles=null;basic.clear()}
  if(on)toggle(!!key)
  if(svOn){last=null;street(!!key)}
  notice(key?'Key saved in this browser':'Key removed',1800)
 }
 $('photoreal').onchange=e=>toggle(e.target.checked)
 $('svpanel').onchange=e=>street(e.target.checked)
 $('svclose').onclick=()=>street(false)
}
