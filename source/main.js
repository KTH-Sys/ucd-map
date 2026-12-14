import * as T from 'three'
import data from './map.json'
const {m,b,t}=data, $=s=>document.getElementById(s)
const icons={
info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.2"/>',
search:'<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
x:'<path d="m6 6 12 12M6 18 18 6"/>',up:'<path d="m6 15 6-6 6 6"/>',
eye:'<path d="M2 12Q12-3 22 12 12 27 2 12Z"/><circle cx="12" cy="12" r="3"/>',
off:'<path d="M2 2l20 20M9 5q7-2 13 7l-3 4M5 8l-3 4q6 9 14 6"/>',
external:'<path d="M14 4h6v6m0-6-10 10m0-10H4v16h16v-6"/>',
layers:'<path d="m2 8 10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5"/>',
plus:'<path d="M4 12h16M12 4v16"/>',minus:'<path d="M4 12h16"/>',
home:'<path d="m3 10 9-8 9 8v10h-6v-7H9v7H3Z"/>',
move:'<path d="M2 12h20M12 2v20m-3-17 3-3 3 3m-6 14 3 3 3-3M5 9l-3 3 3 3m14-6 3 3-3 3"/>',
rotate:'<path d="M3 12a9 9 0 1 1 3 7M3 5v7h7"/>',
mouse:'<rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 6v4"/>',
book:'<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>',
hall:'<path d="M2 9h20L12 3zM5 12v6m5-6v6m4-6v6m5-6v6M2 21h20"/>',
cap:'<path d="M1 9 12 4l11 5-11 5ZM5 11v6q7 5 14 0v-6m3-1v7"/>',
music:'<path d="M9 17V5l12-2v12M9 9l12-2"/><ellipse cx="6" cy="17" rx="3" ry="2.5"/><ellipse cx="18" cy="15" rx="3" ry="2.5"/>',
cup:'<path d="M3 8h14v6a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6Zm14 1h2a3 3 0 0 1 0 6h-2M6 3v2m5-2v2"/>',
ball:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3v18M5 6q8 6 0 12M19 6q-8 6 0 12"/>',
tree:'<path d="M12 21v-5m-5 1h10a4 4 0 0 0 1-8A6 6 0 0 0 6 9a4 4 0 0 0 1 8Z"/>',
people:'<circle cx="9" cy="8" r="4"/><path d="M2 20v-2q0-4 7-4t7 4v2m0-16q6 3 0 7m2 3q4 1 4 5"/>',
arrow:'<path d="M9 5l7 7-7 7"/>'
}
function icon(id){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[id]+'</svg>'}
document.querySelectorAll('[data-i]').forEach(el=>{el.innerHTML=icon(el.dataset.i);if(el.title)el.setAttribute('aria-label',el.title)})
const names=['Academic & research','Housing','Student amenities','Arts & culture','Sports & recreation','Services & parking','Open space']
const colors=['#568ff4','#ff8166','#ffba37','#af81f3','#24baa8','#869aae','#57a272']
const visible=names.map(()=>true)
const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.5,11000)
scene.background=new T.Color('#eff0e9')
let renderer
try{renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'})}
catch(e){$('loading').textContent='Please open this map in a browser with WebGL 2 enabled.';throw e}
$('map').append(renderer.domElement)
const ground=document.createElement('canvas'),ctx=ground.getContext('2d',{alpha:false})
const ratio=Math.min(renderer.capabilities.maxTextureSize/4200,matchMedia("(pointer:coarse)").matches?1:1.5)
ground.width=4200*ratio;ground.height=3400*ratio
ctx.scale(ratio,ratio);ctx.translate(2450,1500);ctx.lineJoin=ctx.lineCap='round'
function trace(r,close=true){
 ctx.moveTo(r[0]/4,r[1]/4)
 for(let i=2;i<r.length;i+=2)ctx.lineTo(r[i]/4,r[i+1]/4)
 if(close)ctx.closePath()
}
function paint(arr,color,stroke,w){
 ctx.fillStyle=color
 if(stroke){ctx.lineWidth=w;ctx.strokeStyle=stroke}
 for(const p of arr||[]){ctx.beginPath();for(const r of p)trace(r);if(stroke)ctx.stroke();ctx.fill('evenodd')}
}
function lines(key,color,w){ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();for(const r of m[key]||[])trace(r,false);ctx.stroke()}
const tex=new T.CanvasTexture(ground);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
const plane=new T.Mesh(new T.PlaneGeometry(4200,3400),new T.MeshBasicMaterial({map:tex}))
plane.rotation.x=-Math.PI/2;plane.position.set(-350,0,200);scene.add(plane)
const settings={'Place labels':true,'Street names':true,'Trees':true,'Shadows':true,'Sports markings':true}
function drawGround(){
 ctx.fillStyle='#efefe8';ctx.fillRect(-2450,-1500,4200,3400)
 paint(m.campus,'#e0ebd2');paint(m.farmland,'#dde9c9');paint(m.grass,'#badea1');paint(m.wood,'#a9d39b')
 paint(m.city,'#dcdedc','#e1e3df',1.3)
 for(const [k,width] of Object.entries({minor:8,secondary:13,tertiary:10,motorway:16})){
 lines(k,'#daddd9',width+2);lines(k,'#fffefa',width)}
 lines('rail','#c3c6c4',3);ctx.setLineDash([3,4]);lines('rail','#ffffff',1.6);ctx.setLineDash([])
 paint(m.stadium,'#88cb98');paint(m.track,'#e2bda8');paint(m.pitch,'#99d39b')
 paint(m.swimming_pool,'#83d4eb');paint(m.water,'#70cce5','#b4d8ba',4)
 paint(m.Parking,'#d7dee2','#f8f8f4',2)
 paint(m.Street,'#fffefa','#c9d2cb',1.7)
 paint(m['Shared_w/Bike'],'#fbfcf4','#c4d1bd',1)
 paint(m.Ped_Only,'#fffdf5','#cbd7c2',.65)
 if(settings['Sports markings'])lines('lines','#fffffff2',1.2)
 if(settings.Shadows){
 if(settings.Trees){
 ctx.fillStyle='#27482633'
 for(let i=0;i<t.length;i+=3){const h=Math.abs(t[i+2]);ctx.beginPath();ctx.ellipse(t[i]+h*.43,t[i+1]+h*.32,h*.68,h*.43,.53,0,Math.PI*2);ctx.fill()}
 }
 for(const v of b){
 const h=v.h*1.8
 ctx.save();ctx.translate(h*.38,h*.34);paint(v.p,'#2940592c');ctx.restore()
 ctx.save();ctx.translate(h*.17,h*.16);paint(v.p,'#29405921','#2b405312',4);ctx.restore()
 }
 }
 tex.needsUpdate=true
}
drawGround()
let seed=211
function random(){return (seed=seed*16807%2147483647)/2147483647}
function forest(conifer){
 const geo=conifer?new T.ConeGeometry(1,1,7).toNonIndexed():new T.DodecahedronGeometry(1,0)
 const attr=geo.getAttribute('normal'),c=[]
 for(let i=0;i<attr.count;i++){
 let v=.75+.23*attr.getY(i)-.17*attr.getX(i)-.12*attr.getZ(i)
 c.push(v,v,v)
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(c,3))
 const groups=new Map(),material=new T.MeshBasicMaterial({vertexColors:true}),trees=new T.Group()
 const obj=new T.Object3D(),palette=['#88c979','#79bd79','#92c976','#6cb481','#a9ce70','#75bd8e','#66ad7b']
 for(let i=0;i<t.length;i+=3){
 if((t[i+2]<0)!==conifer)continue
 let h=Math.abs(t[i+2])*(.99+random()*.35),w=h*(conifer?.35:.44+random()*.13)
 obj.position.set(t[i],h*.59,t[i+1]);obj.rotation.y=random()*6.28;obj.scale.set(w,h*(conifer?1.25:.58),w);obj.updateMatrix()
 const key=Math.floor(t[i]/240)+','+Math.floor(t[i+1]/240)
 if(!groups.has(key))groups.set(key,[])
 groups.get(key).push([obj.matrix.clone(),new T.Color(palette[Math.floor(random()*palette.length)])])
 }
 for(const group of groups.values()){
 const mesh=new T.InstancedMesh(geo,material,group.length)
 group.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)})
 trees.add(mesh)
 }
 scene.add(trees);return trees
}
const woods=[forest(false),forest(true)]
// Triangulate the actual GIS outlines, preserving inner courtyards.
const meshes=[],edges=[]
function meshFor(v){
 const geo=new T.BufferGeometry(),pos=[],shade=[],outline=[]
 const h=v.h*1.8
 function pt(p,height,s){pos.push(p.x,height,p.y);shade.push(s,s,s)}
 for(const polygon of v.p){
 const rings=polygon.map(r=>{let path=[];for(let i=0;i<r.length-2;i+=2)path.push(new T.Vector2(r[i]/4,r[i+1]/4));return path}).filter(r=>r.length>=3)
 if(!rings.length)continue
 const tris=T.ShapeUtils.triangulateShape(rings[0],rings.slice(1)),points=rings.flat()
 for(const face of tris)for(const i of face)pt(points[i],h,1)
 for(const ring of rings)for(let i=0;i<ring.length;i++){
 const a=ring[i],d=ring[(i+1)%ring.length],dx=d.x-a.x,dz=d.y-a.y
 const s=.62+(.24*dx-.18*dz)/(Math.hypot(dx,dz)||1)
 pt(a,h,s);pt(d,h,s);pt(a,0,s*.73);pt(d,h,s);pt(d,0,s*.73);pt(a,0,s*.73)
 outline.push(a.x,h+.09,a.y,d.x,h+.09,d.y)
 }
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(shade,3))
 const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({color:colors[v.c],side:T.DoubleSide,vertexColors:true}))
 mesh.userData=v;meshes.push(mesh);scene.add(mesh)
 const lineGeo=new T.BufferGeometry();lineGeo.setAttribute('position',new T.Float32BufferAttribute(outline,3));edges.push(...outline)
 return lineGeo
}
const borders=b.map(meshFor)
const line=new T.BufferGeometry();line.setAttribute('position',new T.Float32BufferAttribute(edges,3))
scene.add(new T.LineSegments(line,new T.LineBasicMaterial({color:'#ffffff',opacity:.63,transparent:true})))
const accent=new T.LineSegments(borders[0],new T.LineBasicMaterial({color:'#0e2548'}));accent.visible=false;scene.add(accent)
let W,H,selected=null,hover=null,anim=null,frame=0
const mobile=()=>innerWidth<=610
function start(){return {x:mobile()?174:-34,z:mobile()?45:94,zoom:Math.min(innerWidth/(mobile()?750:1520),innerHeight/930),yaw:-.35,tilt:.78}}
let view=start()
const limit=(n,min,max)=>Math.min(max,Math.max(min,n))
function resize(){
 W=innerWidth;H=innerHeight;renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(W,H);dirty()
}
function dirty(){if(!frame)frame=requestAnimationFrame(render)}
function render(now){
 frame=0
 if(anim){
 const s=limit((now-anim.at)/anim.duration,0,1),f=s*s*(3-2*s)
 for(let k in anim.to)view[k]=anim.from[k]*(1-f)+anim.to[k]*f
 if(s<1)dirty();else anim=null
 }
 const v=view
 v.x=limit(v.x,-2250,1550);v.z=limit(v.z,-1200,1690);v.zoom=limit(v.zoom,Math.min(.48,W/3500,H/2600),9)
 const {x,z,zoom,yaw,tilt}=v
 camera.left=-W/zoom/2;camera.right=-camera.left;camera.top=H/zoom/2;camera.bottom=-camera.top
 camera.position.set(x+5000*Math.sin(yaw)*Math.cos(tilt),5000*Math.sin(tilt),z+5000*Math.cos(yaw)*Math.cos(tilt))
 camera.lookAt(x,0,z);camera.updateProjectionMatrix();camera.updateMatrixWorld()
 renderer.render(scene,camera)
 $('compass').firstElementChild.style.transform='rotate('+yaw+'rad)'
 const dist=[10,20,50,100,200,500,1000].find(n=>n*zoom>=55)||1000
 $('scale').style.width=dist*zoom+'px';$('scale').textContent=dist+' m'
 const flat=tilt>1.559
 for(const id of ['flat','raised']){const on=(id==='flat')===flat;$(id).classList.toggle('on',on);$(id).setAttribute('aria-pressed',on)}
 layout()
}
function fly(to,duration=500){
 anim={from:{...view},to,at:performance.now(),duration:matchMedia('(prefers-reduced-motion: reduce)').matches?1:duration}
 setHover(null);dirty()
}
function offset(dx,dy,v=view){
 const u=dx/v.zoom,w=dy/v.zoom/Math.sin(v.tilt),a=Math.cos(v.yaw),d=Math.sin(v.yaw)
 return [a*u+d*w,-d*u+a*w]
}
function zoomAt(f,x=W/2,y=H/2){
 anim=null;const u=offset(x-W/2,y-H/2)
 view.zoom=limit(view.zoom*f,Math.min(.48,W/3500,H/2600),9)
 const w=offset(x-W/2,y-H/2)
 view.x+=u[0]-w[0];view.z+=u[1]-w[1];dirty()
}
function pan(dx,dy){anim=null;const [x,z]=offset(dx,dy);view.x+=x;view.z+=z;dirty()}
const places=[{n:'The Quad',x:401,z:-119,c:6,s:'East West Quad'},{n:'UC Davis Arboretum',x:540,z:323,c:6,s:'Lake Spafford Arboretum Waterway'},{n:'UC Davis Health Stadium',x:-764,z:380,c:4,s:'Aggie Stadium Football'},{n:'Hutchison Field',x:-494,z:-23,c:6},{n:'Russell Field',x:144,z:-595,c:6}]
const all=[...places,...b],pins=[]
function pin(v,ic,label,min=0){
 if(!v)return
 const el=document.createElement('button');el.className='pin';el.style.setProperty('--color',v.c===2?'#efa30a':colors[v.c])
 el.innerHTML='<i>'+icon(ic||['cap','home','people','music','ball','hall','tree'][v.c])+'</i><span></span>'
 el.lastElementChild.textContent=label||v.n;el.onclick=()=>choose(v)
 $('labels').append(el);pins.push({v,el,min})
}
for(const [n,ic,label,min] of [
 ['Memorial Union','people'],['Shields Library','book'],['The Silo','cup'],['Activities and Recreation Center','ball','ARC'],['Mondavi Center','music'],['Kemper Hall','cap'],['Mrak Hall','hall'],['UC Davis Health Stadium','ball','UC Davis Stadium'],['UC Davis Arboretum','tree','Arboretum'],['Segundo Dining Commons','cup','Segundo Dining'],['Tercero Community','home'],['Manetti Shrem Museum','hall'],['Kerr Hall','cap',null,.72],['Student Health & Wellness Center','people','Student Health'],['West Village Recreation Hall - The Center','ball','West Village'],['The Quad','tree',null,1.08],['Bainer Hall','cap',null,1.2],['Teaching and Learning Complex','cap','Teaching & Learning',1.5],['King Hall','hall',null,1.4],['Schaal Aquatic Center','ball'],['Tupper Hall','cap'],['Pritchard VMTH','cap','Veterinary Hospital'],['Ghausi Hall','cap',null,1.65],['Orchard Park 5006 Orchard Park Circle','home','Orchard Park'],['Tahoe Hall','home'],['Hutchison Field','tree',null,1.1],['Russell Field','tree',null,1.1]
])pin(all.find(v=>v.n===n),ic,label,min)
for(const v of b.filter(v=>v.n&&v.a>780&&!pins.some(p=>p.v.n===v.n)))pin(v,null,null,v.a>2200?1.85:3)
let activePin
const streetLabels=[
 ['Hutchison Dr',-360,90,1,.022],['La Rue Rd',-593,2,.016,-1],
 ['La Rue Rd',-316,634,1,.01],['Hutchison Dr',238,103,1,.02],
 ['California Ave',104,-204,.22,1],['Dairy Rd',-424,322,-.016,1],
 ['Old Davis Rd',366,700,1,-.234],['Orchard Rd',-399,-402,1,.1],
 ['Tercero Hall Dr',-297,282,1,.021],['Howard Way',303,-566,.22,1],
 ['East Quad',480,-170,.22,1],['West Quad',316,-142,.22,1],
 ['Bioletti Way',-162,250,.18,1],['Mrak Hall Dr',459,500,.23,1],
 ['Orchard Park Dr',-876,-120,.007,1],['A St',608,-389,.22,1],
 ['N Quad',186,-300,1,-.22],['Shields Ave',238,-7,1,-.22]
].map(([name,x,z,dx,dz],i)=>{
 const el=document.createElement('span');el.className='street';el.textContent=name;$('labels').append(el)
 return {el,x,z,dx,dz,min:i<8?.78:1.45}
})
function drawStreets(boxes){
 for(const {el,x,z,dx,dz,min} of streetLabels){
 el.hidden=true
 if(!settings['Street names']||view.zoom<min)continue
 const p=new T.Vector3(x,0,z).project(camera),u=(p.x+1)*W/2,v=(1-p.y)*H/2
 if(u<44||v<44||u>W-44||v>H-44)continue
 const c=Math.cos(view.yaw),s=Math.sin(view.yaw),angle=Math.atan((dx*s+dz*c)*Math.sin(view.tilt)/(dx*c-dz*s))
 const w=8+Math.abs(Math.cos(angle))*42,h=8+Math.abs(Math.sin(angle))*42
 if(boxes.some(r=>u-w<r.right+6&&u+w>r.left-6&&v-h<r.bottom+6&&v+h>r.top-6))continue
 el.hidden=false;el.style.transform='translate('+Math.round(u)+'px,'+Math.round(v)+'px) translate(-50%,-50%) rotate('+angle+'rad)'
 boxes.push({top:v-h,bottom:v+h,left:u-w,right:u+w})
 }
}
function layout(){
 const panel=$('panel').getBoundingClientRect(),boxes=[panel,$('tools').getBoundingClientRect(),$('top').getBoundingClientRect(),$('guide').getBoundingClientRect()]
 if(mobile())boxes.push($(selected?'detail':'legend').getBoundingClientRect())
 const items=activePin?[activePin,...pins]:pins
 for(const p of items){
 const {v,el,min}=p,active=p===activePin
 if(!active&&(view.zoom<min||!settings['Place labels']||v===selected||!visible[v.c])){el.hidden=true;continue}
 const pt=new T.Vector3(v.x,(v.h||0)*1.8,v.z).project(camera)
 const x=(pt.x+1)*W/2,y=(1-pt.y)*H/2-10
 if(x<0||y<0||x>W||y>H){el.hidden=true;continue}
 if(!p.w){el.hidden=false;p.w=el.offsetWidth;p.height=el.offsetHeight}
 const px=limit(x,10+p.w/2,W-10-p.w/2);if(Math.abs(px-x)>p.w/2-13){el.hidden=true;continue}
 const left=px-p.w/2,right=px+p.w/2,top=y-p.height,bottom=y+8
 if(left<7||right>W-7||top<8||bottom>H-16||boxes.some(r=>left<r.right+12&&right>r.left-12&&top<r.bottom+12&&bottom>r.top-12)){el.hidden=true;continue}
 el.hidden=false;el.style.setProperty('--shift',Math.round(x-px)+'px');el.style.left=Math.round(px)+'px';el.style.top=Math.round(y)+'px';boxes.push({left,right,top,bottom})
 }
 drawStreets(boxes)
}
function updateColor(i){
 if(i<0)return
 const v=b[i],c=meshes[i].material.color
 c.set(visible[v.c]?colors[v.c]:'#d9dedb')
 if(v===hover)c.lerp(new T.Color('white'),.27)
 if(v===selected)c.multiplyScalar(.83)
}
function refresh(){
 for(let i=0;i<b.length;i++)updateColor(i)
 accent.visible=!!selected?.p
 if(accent.visible)accent.geometry=borders[b.indexOf(selected)]
 dirty()
}
function swatch(i){return '<i class="swatch" style="--color:'+colors[i]+'"></i>'}
const options=Object.keys(settings)
for(const key of options){
 const el=document.createElement('label');el.textContent=key;const cb=document.createElement('input');cb.type='checkbox';cb.checked=true
 cb.onchange=()=>{settings[key]=cb.checked;woods.forEach(w=>w.visible=settings.Trees);if(!['Place labels','Street names'].includes(key))drawGround();dirty()}
 el.append(cb);$('options').append(el)
}
function legend(){
 $('cats').replaceChildren()
 names.slice(0,6).forEach((name,i)=>{
 const el=document.createElement('button');el.className='category'+(visible[i]?'':' off');el.innerHTML=swatch(i)+name+icon(visible[i]?'eye':'off')
 el.setAttribute('aria-pressed',visible[i]);el.title=(visible[i]?'Mute ':'Show ')+name
 el.onclick=()=>{visible[i]=!visible[i];legend();refresh();$('cats').children[i].focus({preventScroll:true})}
 $('cats').append(el)
 })
}
function collapse(hide){$('cats').hidden=hide;$('collapse').setAttribute('aria-expanded',!hide);$('collapse').lastElementChild.style.transform=hide?'rotate(180deg)':'';dirty()}
$('collapse').onclick=()=>collapse(!$('cats').hidden)
legend();collapse(mobile()||innerHeight<580)
function panel(results=false){
 $('results').hidden=!results;$('legend').hidden=results||!!selected;$('detail').hidden=results||!selected
 $('clear').hidden=!$('search').value;document.querySelector('kbd').hidden=!$('clear').hidden
 dirty()
}
function choose(v){
 $('search').value='';$('search').blur();selected=v;panel();$('options').hidden=true
 if(activePin){activePin.el.remove();activePin=null}
 if(v){
 visible[v.c]=true;legend()
 $('name').textContent=v.n||'Unnamed building'
 $('type').innerHTML=swatch(v.c)+names[v.c]
 $('meta').textContent=[v.r||'Central Campus',v.y?'Built '+v.y:'',v.a?v.a.toLocaleString('en-US')+' m² footprint':''].filter(Boolean).join(' · ')
 $('link').href='https://www.google.com/maps/search/?api=1&query='+(38.54-v.z/111000).toFixed(6)+','+(-121.754+v.x/87150).toFixed(6)
 pin(v,null,v.n&&v.n.length<33?v.n:'Selected location');activePin=pins.pop();activePin.el.classList.add('active')
 const zoom=Math.max(view.zoom,Math.min(3.4,Math.max(1.65,Math.min(W,H)/330)))
 const [x,z]=offset(mobile()?0:Math.min(140,W*.14),mobile()?-20:20,{...view,zoom})
 fly({x:v.x-x,z:v.z-z,zoom},650)
 }
 refresh()
}
const search=$('search'),norm=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
let matches=[],idx=0
function find(){
 const q=norm(search.value)
 matches=all.filter(v=>v.n&&(!q||(norm(v.n).includes(q)||norm(v.s||'').includes(q))))
 if(q){
 function rank(v){let n=norm(v.n);return n===q||norm(v.s||'')===q?0:n.startsWith(q)?1:n.includes(q)?2:3}
 matches.sort((a,b)=>rank(a)-rank(b))
 }else matches=pins.map(p=>p.v)
 matches=matches.slice(0,25);idx=0;$('results').replaceChildren()
 matches.forEach((v,i)=>{
 const el=document.createElement('button');el.className='result'+(i===0?' focus':'')
 el.innerHTML=swatch(v.c)+'<span></span>'+icon('arrow');el.querySelector('span').textContent=v.n
 el.onclick=()=>choose(v);$('results').append(el)
 })
 if(!matches.length)$('results').innerHTML='<p style="padding:15px">No matching places found.</p>'
 panel(true)
}
search.onfocus=search.oninput=find
search.onkeydown=e=>{
 const n=matches.length
 if(e.key==='Enter'&&n){e.preventDefault();choose(matches[idx])}
 if(e.key==='Escape'){e.stopPropagation();search.blur();search.value='';panel()}
 if(n&&['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();let r=$('results').children;r[idx].classList.remove('focus');idx=(idx+(e.key==='ArrowDown'?1:n-1))%n;r[idx].classList.add('focus');r[idx].scrollIntoView({block:'nearest'})}
}
$('clear').onclick=()=>{search.value='';search.focus();find()}
$('close').onclick=()=>choose(null)
$('info').onclick=()=>$('about').showModal()
$('layers').onclick=()=>{$('options').hidden=!$('options').hidden}
document.addEventListener('pointerdown',e=>{
 if(!e.target.closest('#options,#layers'))$('options').hidden=true
 if(!e.target.closest('#results,#searchbox')&&!$('results').hidden){search.value='';panel()}
})
function home(){choose(null);view.yaw=Math.atan2(Math.sin(view.yaw),Math.cos(view.yaw));fly(start(),700)}
$('home').onclick=home
$('plus').onclick=()=>fly({zoom:view.zoom*1.45},240)
$('minus').onclick=()=>fly({zoom:view.zoom/1.45},240)
$('compass').onclick=()=>fly({yaw:Math.round(view.yaw/(Math.PI*2))*Math.PI*2})
$('flat').onclick=()=>fly({tilt:Math.PI/2-.0001})
$('raised').onclick=()=>fly({tilt:.78})
window.onkeydown=e=>{
 if(document.activeElement===search||$('about').open||e.ctrlKey||e.metaKey||e.altKey)return
 const action={'/':()=>search.focus(),Escape:()=>{choose(null);$('options').hidden=true},Home:home,'+':()=>zoomAt(1.3),'=':()=>zoomAt(1.3),'-':()=>zoomAt(1/1.3),ArrowLeft:()=>pan(-70,0),ArrowRight:()=>pan(70,0),ArrowUp:()=>pan(0,-70),ArrowDown:()=>pan(0,70),q:()=>fly({yaw:view.yaw-.3},200),e:()=>fly({yaw:view.yaw+.3},200)}[e.key]
 if(action){e.preventDefault();action()}
}
const map=$('map'),ray=new T.Raycaster(),touches=new Map()
function pick(x,y){
 ray.setFromCamera(new T.Vector2(x/W*2-1,1-y/H*2),camera)
 return ray.intersectObjects(meshes,false).find(h=>visible[h.object.userData.c])?.object.userData||null
}
function setHover(v,x,y){
 if(v!==hover){let old=hover;hover=v;updateColor(b.indexOf(old));updateColor(b.indexOf(v));dirty()}
 $('tip').hidden=!v||v===selected
 map.style.cursor=v?'pointer':'grab'
 if(v){$('tip').textContent=v.n||names[v.c];$('tip').style.left=Math.max(8,Math.min(x+13,W-$('tip').offsetWidth-10))+'px';$('tip').style.top=(y>50?y-41:y+18)+'px'}
}
let moved=false,origin,rotate=false
map.oncontextmenu=e=>e.preventDefault()
map.onpointerdown=e=>{
 anim=null;map.setPointerCapture(e.pointerId);touches.set(e.pointerId,e);origin=e;moved=touches.size>1;rotate=e.button!==0||e.shiftKey;setHover(null);map.style.cursor='grabbing'
}
map.onpointermove=e=>{
 const last=touches.get(e.pointerId)
 if(!last){if(!anim&&e.pointerType==='mouse')setHover(pick(e.clientX,e.clientY),e.clientX,e.clientY);return}
 const x=e.clientX,y=e.clientY,dx=x-last.clientX,dy=y-last.clientY
 if(Math.hypot(x-origin.clientX,y-origin.clientY)>4)moved=true
 touches.set(e.pointerId,e)
 if(touches.size>1){
 const other=[...touches.values()].find(p=>p!==e),u=x-other.clientX,v=y-other.clientY
 const d=Math.hypot(u-dx,v-dy)
 if(d>6){zoomAt(Math.hypot(u,v)/d,x-u/2,y-v/2);view.yaw+=Math.atan2(v,u)-Math.atan2(v-dy,u-dx);pan(-dx/2,-dy/2)}
 }else if(rotate){view.yaw+=dx*.006;view.tilt=limit(view.tilt+dy*.005,.38,Math.PI/2-.0001);dirty()}
 else pan(-dx,-dy)
}
map.onpointerup=e=>{touches.delete(e.pointerId);if(!moved&&!rotate)choose(pick(e.clientX,e.clientY));if(!touches.size)setHover(null)}
map.onpointercancel=e=>{touches.delete(e.pointerId);moved=true}
map.onpointerleave=()=>setHover(null)
map.addEventListener('wheel',e=>{e.preventDefault();setHover(null);zoomAt(Math.exp(-limit(e.deltaY*(e.deltaMode?18:1),-240,240)*.002),e.clientX,e.clientY)},{passive:false})
window.onresize=()=>{for(const p of pins)p.w=null;if(activePin)activePin.w=null;resize()}
document.fonts.ready.then(()=>{for(const p of pins)p.w=null;dirty()})
resize();$('loading').remove()
