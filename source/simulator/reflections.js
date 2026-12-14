import {Reflector} from 'three/addons/objects/Reflector.js'
import * as T from 'three'

// View-dependent environment reflections. The CC0 park panorama is a lighting
// approximation, separate from the aerial imagery and the landmark models.
const light={value:1},tick={value:0},wind={value:1}
export function reflectionTime(t){tick.value=t}
export function reflectionWeather(day,speed){light.value=.046+.954*day;wind.value=.45+speed*.085}
export function glazing(shader,map,weight){
 shader.uniforms.skyTrees={value:map}
 shader.uniforms.lightScale=light
 shader.fragmentShader='uniform sampler2D skyTrees; uniform float lightScale;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
 vec3 Vw=inverseTransformDirection(normalize(-vViewPosition),viewMatrix);
 vec3 Nw=inverseTransformDirection(normal,viewMatrix);
 vec3 refl=reflect(Vw,Nw);
 vec2 lookup=equirectUv(refl);
 vec3 grove=texture2D(skyTrees,lookup,1.5).rgb;
 float fresnel=pow(1.-abs(dot(Vw,Nw)),3.);
 vec3 reflection=grove*vec3(.69,.94,1.2)*lightScale;
 outgoingLight+=float(${weight})*(reflection*(.25+.35*fresnel)+lightScale*vec3(.004,.011,.016));
 #include <opaque_fragment>
 `)
}
export function creek(scene,water,map){
 const vertices=[]
 for(const polygon of water){
  const rings=polygon.map(r=>{
   const pts=[]
   for(let i=0;i<r.length-2;i+=2)pts.push(new T.Vector2(r[i]/4,r[i+1]/4))
   return pts
  }).filter(p=>p.length>2)
  if(!rings.length)continue
  const pts=rings.flat()
  for(const f of T.ShapeUtils.triangulateShape(rings[0],rings.slice(1)))for(const i of f)vertices.push(pts[i].x,.012,pts[i].y)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geo.rotateX(Math.PI/2)
 const shader={uniforms:{color:{value:null},textureMatrix:{value:null},tDiffuse:{value:null},tick,wind,light,env:{value:map},show:{value:0}},
 vertexShader:`varying vec3 world;varying vec4 projected;uniform mat4 textureMatrix;
 void main(){world=(modelMatrix*vec4(position,1.)).xyz;projected=textureMatrix*vec4(position,1.);gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
 fragmentShader:`
 varying vec4 projected;uniform float show;uniform sampler2D tDiffuse; varying vec3 world;uniform sampler2D env;uniform float tick,wind,light;
 void main(){
  vec3 view=normalize(world-cameraPosition);vec2 p=world.xz;
  float t=tick*wind;
  float damp=1.-smoothstep(22.,130.,length(world-cameraPosition));
  float a=sin(dot(vec2(3.4,1.7),p)+t*2.3)*.024+sin(dot(vec2(4.,8.4),p)-t*3.)*.014;
  float b=sin(dot(vec2(2.4,7.1),p)+t*1.3)*.027+sin(dot(vec2(-13.,14.),p)+t*3.7)*.018;
  vec3 norm=normalize(vec3(a*damp,1.,b*damp));
  vec3 r=reflect(view,norm);
  vec2 uv=vec2(atan(r.z,r.x)*.159155+.5,asin(clamp(r.y,0.,1.))*.31831+.5);
  vec3 outside=texture2D(env,uv,2.).rgb;
  float edge=pow(1.-abs(dot(view,norm)),2.);
  vec3 rgb=vec3(.028,.067,.056)+outside*(.14+.48*edge);
  vec2 q=projected.xy/max(projected.w,.001);
  vec2 distort=vec2(a,b)*(.055+damp*.23);
  vec3 local=texture2D(tDiffuse,clamp(q+distort,.002,.998)).rgb;
  float fades=smoothstep(.0,.05,min(min(q.x,1.-q.x),min(q.y,1.-q.y)));
  vec3 surface=light*vec3(.017,.054,.046)+local*vec3(.66,.82,.86)*(.27+.62*edge);
  gl_FragColor=vec4(mix(light*rgb,surface,show*fades),1.);
  #include <colorspace_fragment>
 }`}
 const river=new Reflector(geo,{shader,textureWidth:640,textureHeight:384,multisample:0})
 river.rotation.x=-Math.PI/2
 const uniforms=river.material.uniforms
 Object.assign(uniforms,{tick,wind,light,env:{value:map}})
 river.material.side=T.DoubleSide
 const reflect=river.onBeforeRender
 let last=-90,previous=new T.Vector3(),orientation=new T.Quaternion(),brightness=-1
 const points=water.slice(18,27).flatMap(p=>p[0].flatMap((x,i,r)=>i%2?[]:[[x/4,r[i+1]/4]]))
 river.onBeforeRender=(renderer,scene,cam)=>{
  const p=cam.position
  const near=p.y<46&&points.some(([x,z])=>(x-p.x)**2+(z-p.z)**2<10000)
  uniforms.show.value=near?1:0
  if(!near)return
  if(tick.value-last>.4||previous.distanceToSquared(p)>.49||orientation.angleTo(cam.quaternion)>.08||brightness!==light.value){
   last=tick.value;previous.copy(p);orientation.copy(cam.quaternion);brightness=light.value
   reflect.call(river,renderer,scene,cam)
  }
 }
 scene.add(river)
}

// Warm light from the glazed entry and from the fixtures along the Silo cafe.
// Limit calculations to nearby landmark surfaces.
export function entryLights(shader,windowPane){
 shader.uniforms.outdoorDay=light
 shader.fragmentShader='uniform float outdoorDay;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
 vec3 wp=cameraPosition-inverseTransformDirection(normalize(vViewPosition),viewMatrix)*length(vViewPosition);
 float nightWeight=1.-outdoorDay;
 ${windowPane?`
 vec2 cell=floor(vec2((wp.x+wp.z)*.36,wp.y*.266));
 // A second lighting plane behind the glass gives a moving ceiling line.
 vec3 rayIn=inverseTransformDirection(normalize(-vViewPosition),viewMatrix);
 vec3 wallN=inverseTransformDirection(normal,viewMatrix);
 vec3 behind=wp+rayIn*min(6.5,2.6/max(.18,abs(dot(rayIn,wallN))));
 vec2 panel=fract(vec2((behind.x+behind.z)*.344,behind.y*.267));
 float panelLight=smoothstep(.818,.836,panel.y)*(1.-smoothstep(.862,.88,panel.y))*step(.22,panel.x)*step(panel.x,.79);
 float room=fract(sin(dot(cell,vec2(17.31,7.21)))*417.01);
 float fixture=smoothstep(.9,.96,fract(wp.y*.267+.2));
 float curtains=.7+.3*smoothstep(.01,.2,fract(wp.x*.5+wp.z*.5));
 outgoingLight*=.75+.25*smoothstep(.0,.39,panel.y);
 outgoingLight+=panelLight*vec3(1.,.89,.66)*(.059+.44*nightWeight)*step(.18,room);
 outgoingLight+=totalEmissiveRadiance*(curtains*(room>.28||wp.y<3.8?.57+room*1.15+fixture: .09)-1.0);
 `:`
 // Subtle contact darkening at the foot of the wall.
 outgoingLight*=mix(.71,1.,smoothstep(.04,.66,wp.y)+.0);
 if(nightWeight>.1){
  vec3 N=inverseTransformDirection(normal,viewMatrix);
  vec3 d=vec3(360.8,3.4,44.)-wp;
  vec3 d2=vec3(105.4,3.02,123.2)-wp;
  vec3 d3=vec3(96.4,6.8,110.)-wp;
  vec3 d4=vec3(349.77,4.88,30.45)-wp;
  float energy=9.*max(0.,dot(N,normalize(d)))/(4.+dot(d,d))
             +6.*max(0.,dot(N,normalize(d2)))/(3.+dot(d2,d2))
             +21.*max(0.,dot(N,normalize(d3)))/(16.+dot(d3,d3))
             +8.*max(0.,dot(N,normalize(d4)))/(5.+dot(d4,d4));
  outgoingLight+=diffuseColor.rgb*vec3(1.,.72,.41)*nightWeight*energy;
 }
 `}
 #include <opaque_fragment>
 `)
}
