import {glazing,entryLights} from './reflections.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const PI=Math.PI, tau=PI*2
let seed=2824
const random=()=>((seed=seed*16807%2147483647)/2147483647)
const lit=[]
export function landmarkLight(dark){
 for(const [mat,intensity] of lit)mat.emissiveIntensity=dark*intensity
}
function material(color,map=null,intensity=0,glow='#ffe7b3'){
 const m=new T.MeshLambertMaterial({color,map})
 if(intensity){m.emissive.set(glow);lit.push([m,intensity])}
 return m
}
function paint(draw,size=512,h=size){
 const c=document.createElement('canvas');c.width=size;c.height=h
 const g=c.getContext('2d');draw(g)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8
 return map
}
function tile(color,draw,meters=4){
 const tex=paint(g=>{
  g.fillStyle=color;g.fillRect(0,0,512,512);draw(g)
  const px=g.getImageData(0,0,512,512)
  for(let i=0;i<px.data.length;i+=4){
   const n=random()*19-9
   for(let j=0;j<3;j++)px.data[i+j]+=n
  }
  g.putImageData(px,0,0)
 })
 const m=material('#fff',tex);m.unit=meters;return m
}
function masonry(colors,w,h,joint,meters){
 return tile(joint,g=>{
  for(let y=0;y<512;y+=h)for(let x=y/h%2?-w/2:0;x<512;x+=w){
   g.fillStyle=colors[Math.floor(random()*colors.length)]
   g.fillRect(x,y,w-1,h-1)
   g.fillStyle='#0001';g.fillRect(x,y,w,2)
  }
 },meters)
}
const concrete=tile('#d5c7b9',g=>{
 for(let i=0;i<7000;i++){g.fillStyle=random()<.5?'#0001':'#fff3';g.fillRect(random()*512,random()*512,2,2)}
 g.fillStyle='#44363783';g.fillRect(0,0,1,512);g.fillRect(0,0,512,1)
},2.7)
const paving=tile('#cbc0af',g=>{
 g.fillStyle='#817668';g.fillRect(0,0,3,512);g.fillRect(0,0,512,3)
 for(let i=0;i<28000;i++){g.fillStyle=random()<.5?'#31261322':'#fff4';g.fillRect(random()*512,random()*512,2,2)}
},2.55)
const boards=tile('#46362e',g=>{
 for(let x=0;x<512;x+=32){
  g.fillStyle='rgba(196,164,134,'+random()*.2+')';g.fillRect(x,0,29,512)
  g.fillStyle='#261e19';g.fillRect(x+29,0,3,512)
 }
 for(let i=0;i<1600;i++){g.fillStyle=random()<.4?'#0001':'#fff1';g.fillRect(random()*512,random()*512,1,random()*84)}
},2.5)
const ivy=tile('#263819',g=>{
 for(let i=0;i<8700;i++){
  let x=random()*512,y=random()*512,s=4+random()*8
  const value=21+random()*21+6*Math.sin(x*.048)*Math.sin(y*.048)
  g.fillStyle='#162106';g.beginPath();g.ellipse(x,y+3,s,s*.7,x,0,tau);g.fill()
  g.fillStyle='hsl('+(69+random()*25)+' 42% '+value+'%)'
  g.beginPath();g.ellipse(x,y,s,s*.71,x,0,tau);g.fill()
 }
},4.5)
const shingles=masonry(['#66645e','#78756c','#666764','#777671','#747370'],32,16,'#423e36',5)
const brick=masonry(['#954f3b','#975742','#88402f','#a65c42','#90503e'],32,16,'#c7a18b',4.2)
const stone=masonry(['#d9c7ba','#cfb6a1','#ddd0c1','#c4b3a6','#f4dfc4','#cebcaa'],64,32,'#937e6e',6)
const frosted=masonry(['#bbc6ba','#c4d1c6','#cad1c5','#abbeb8'],32,32,'#697b72',3.3)
frosted.emissive.set('#ffe5bf');lit.push([frosted,.25])
const white=material('#eee9dc'),steel=material('#98a1a4'),teal=material('#486365'),black=material('#292d30'),cream=material('#ebdbc2'),gold=material('#c6a05d'),dark=material('#45392e')
const glass=material('#455d68',null,.17),blue=material('#63869b',null,.085),warm=material('#ffe6ab',null,1.1),leaf=material('#445829'),red=material('#994935')
// Freeze all geometry into one mesh per material per site, including rotated trim.
let group,bins
function begin(x,z,rotation=0){
 group=new T.Group();group.position.set(x,0,z);group.rotation.y=rotation;bins=new Map()
}
function finish(scene){
 for(const [mat,items] of bins){
  const mesh=new T.Mesh(mergeGeometries(items),mat);mesh.castShadow=mesh.receiveShadow=true;group.add(mesh)
  for(const item of items)item.dispose()
 }
 scene.add(group);bins=null
}
function add(m,geo,x,y,z,ry=0,rx=0,rz=0){
 if(!geo.index)geo.setIndex(Array.from({length:geo.attributes.position.count},(_,i)=>i))
 geo.rotateZ(rz);geo.rotateX(rx);geo.rotateY(ry);geo.translate(x,y,z)
 if(frame)geo.applyMatrix4(frame)
 if(!bins.has(m))bins.set(m,[])
 bins.get(m).push(geo)
}
function box(m,x,y,z,w,h,d,ry=0,rx=0,rz=0){
 const geo=new T.BoxGeometry(w,h,d)
 if(m.unit){
  const uv=geo.attributes.uv
  for(let i=0;i<24;i++)uv.setXY(i,uv.getX(i)*(i<8?d:w)/m.unit,uv.getY(i)*(i>=8&&i<16?d:h)/m.unit)
 }
 add(m,geo,x,y,z,ry,rx,rz)
}
function cyl(m,x,y,z,r,h,top=r,n=24){
 const geo=new T.CylinderGeometry(top,r,h,n)
 if(m.unit){const uv=geo.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*tau*r/m.unit,uv.getY(i)*h/m.unit)
 }
 add(m,geo,x,y,z)
}
function sign(str,x,y,z,w,h,angle=0,color='#ffefce'){
 const tex=paint(g=>{
  g.font='bold 82px Arial';g.textAlign='center';g.textBaseline='middle';g.fillStyle=color
  g.scale(982/g.measureText(str).width,1);g.fillText(str,512*g.measureText(str).width/982,64)
 },1024,128)
 const m=material('#fff',tex,.25);m.alphaTest=.35
 add(m,new T.PlaneGeometry(w,h),x,y,z,angle)
}
function grid(x,y,z,w,h,n,k,m=white,panes=glass,thick=.062){
 box(panes,x,y,z,w,h,.09)
 for(let i=0;i<=n;i++)box(m,x+w*(i/n-.5),y,z,thick,h,.15)
 for(let j=0;j<=k;j++)box(m,x,y+h*(j/k-.5),z,w,thick,.15)
}
function rail(x,y,z,w){
 for(let i=0;i<=Math.ceil(w/1.6);i++)box(steel,x+w*(i/Math.ceil(w/1.6)-.5),y+.5,z,.05,1,.05)
 for(let i=0;i<4;i++)box(steel,x,y+1-i*.205,z,w,.04,.04)
}
function barn(x,z,length,depth,eave,rise,angle=0){
 const a=Math.atan2(rise,depth/2),r=Math.hypot(rise,depth/2)
 box(boards,x,eave/2,z,length,eave,depth,angle)
 for(const s of [-1,1]){
  const dz=s*depth*.25
  box(shingles,x+dz*Math.sin(angle),eave+rise/2,z+dz*Math.cos(angle),length+.95,.22,r+1.1,angle,s*a)
  const end=s*length*.5
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute([0,0,-depth/2,0,rise,0,0,0,depth/2],3))
  geo.setAttribute('uv',new T.Float32BufferAttribute([0,0,depth/5,rise/2.5,depth/2.5,0],2))
  geo.setIndex(s===1?[0,1,2]:[2,1,0]);geo.computeVertexNormals()
  add(boards,geo,x+end*Math.cos(angle),eave,z-end*Math.sin(angle),angle)
  const f=s*(depth/2+.39)
  box(white,x+f*Math.sin(angle),eave-.2,z+f*Math.cos(angle),length+1,.18,.12,angle)
  for(let j=-1;j<=1;j+=2)box(white,x+end*Math.cos(angle)+j*depth*.5*Math.sin(angle),eave/2,z-end*Math.sin(angle)+j*depth*.5*Math.cos(angle),.24,eave,.22,angle)
 }
 box(steel,x,eave+rise+.12,z,length+1,.12,.42,angle)
}
function silo(){
 begin(0,0)
 barn(83.5,136,61,13,6.05,3.68)
 barn(68.8,146.8,54.7,13.1,5.9,3.46,PI/2)
 box(boards,56.8,2.3,143,7.4,4.6,6);box(brick,60,1.9,149.8,5,3.8,8)
 box(paving,93,.025,123,42,.05,14)
 for(const x of [61,85,108]){
  box(boards,x,10,136,7.5,1.62,2.8)
  for(const s of [-1,1]){
   box(shingles,x,11.04,136+s*.82,8.1,.16,1.94,0,s*.33)
   grid(x,10.48,136+s*1.46,7.22,.71,9,1,dark,black,.12)
  }
 }
 for(const x of [56.5,60.4,77.5,81,87.5,93,104,109,112]){
  for(const z of [129.43,142.57])grid(x,4.78,z,x===87.5?4:1.45,1.09,x===87.5?5:2,2,white)
 }
 for(const z of [129.41,142.59]){
  grid(87.5,2.35,z,9.6,3.42,8,4,white,glass,.11)
  for(const x of [83.42,91.58])box(white,x,.65,z,1.45,1.27,.19)
  for(const x of [77,82,93,111])box(white,x,2.87,z,.125,5.75,.19)
  box(cream,87.5,4.12,z,10,.2,.32)
 }
 grid(69,2.11,119.35,6.2,4.2,6,4);grid(69,6.15,119.35,2.5,1.65,4,2)
 for(const x of [62.19,75.41])for(const z of [149,154,159,164,169])
  box(glass,x,3.78,z,.15,2.16,3.3)
 box(brick,106,1.79,127.7,8.1,3.58,4.45)
 box(boards,106,3,125.45,8.2,1.33,.2)
 box(shingles,106,4.23,127.28,9.5,.19,5.5,0,-.35)
 box(white,106,3.32,124.71,9.6,.17,.19)
 grid(106,1.55,125.28,2.55,3.1,4,5,white,glass,.085)
 box(white,106,.27,125.16,2.63,.47,.11)
 for(let i of [-1,1]){
  box(white,106+i*1.33,1.59,125.17,.14,3.16,.18)
  box(black,106+i*.163,1.32,125.104,.047,.55,.08)
  box(white,106+i*2.53,.92,125.18,2.41,.171,.29)
 }
 for(let j=0;j<9;j++)box(dark,102.97+j*.81,3.33,125.01,.115,.14,.92,0,-.32)
 box(black,106,2.87,125.2,.61,.25,.08)
 for(const x of [103.53,108.47])grid(x,1.95,125.28,2.1,2.04,2,2,white,glass,.1)
 const x=99.4,z=126.65
 cyl(ivy,x,5.42,z,3.2,10.84,3.14,64)
 cyl(dark,x,10.86,z,3.55,.21,3.55,64)
 cyl(shingles,x,12.42,z,3.62,3.05,.095,64)
 for(let i=0;i<56;i++){
  const a=i*tau/56
  box(dark,x+Math.sin(a)*3.35,10.66,z+Math.cos(a)*3.35,.12,.24,.4,a)
 }
 for(let i=0;i<730;i++){
  const a=random()*tau,r=.045+random()*.114
  add(leaf,new T.IcosahedronGeometry(r,0).scale(1,1.1,.63),x+Math.sin(a)*3.12,.32+random()*10.42,z+Math.cos(a)*3.12,a)
 }
 for(let i=0;i<3;i++)grid(x,4.4+i*2.45,z+3.2,.8,1.16,1,1,dark,black)
 box(boards,x-1.78,12.05,z,2.27,.94,1.52)
 for(let i=0;i<5;i++)box(steel,x-2.96,11.72+i*.15,z,.085,.055,1.41)
 for(let s of [-1,1])box(shingles,x-1.76,12.71,z+s*.45,2.5,.12,1.13,0,.45*s)
 box(white,x,12.36,z-1.96,1.11,.08,.74,0,-.69)
 cyl(steel,x,14.13,z,.37,.72,.04);cyl(black,x,14.87,z,.038,1.45)
 box(black,x,15.2,z,1.36,.045,.05);box(black,x-.51,15.21,z,.26,.34,.055,0,0,.23)
 add(black,new T.ConeGeometry(.14,.34,4),x+.68,15.2,z,0,0,-PI/2)
 for(const px of [78,82.4,86.8,91.2]){
  cyl(teal,px,2.68,122.5,1.84,.7,.12,10);cyl(steel,px,1.45,122.5,.04,2.9)
  cyl(dark,px,.84,122.5,.84,.093)
  for(let i=0;i<4;i++){
   const a=i*PI/2
   box(teal,px+Math.sin(a),.48,122.5+Math.cos(a),.64,.1,.43,a)
   box(black,px+Math.sin(a),.225,122.5+Math.cos(a),.15,.45,.15,a)
  }
 }
 for(const [cx,cz,l,cross,end] of [[83.4,199.9,33.6,80.5,210.5],[120.7,200.2,29,123,220.25]]){
  barn(cx,cz,l,15.4,4.6,3.6)
  barn(cross,(end+187.8)/2,end-187.8,12.25,4.8,3.64,PI/2)
  for(const side of [187.72,end+.08])grid(cross,2,side,6,4,6,4)
  for(const s of [-1,1])for(let i=-1;i<=1;i++)
   grid(cx+i*10,2.61,cz+s*7.8,5.6,2.85,6,3)
 }
}
export function buildLandmarks(scene,obstacle,buildings,env,lamps){
 begin(0,0)
 for(const [x,z,h,kind] of lamps)if(kind===4){
  box(concrete,x,.48,z,1.61,.96,1.61)
  cyl(ivy,x,h/2+.39,z,.69,h-.78,.65,20)
  obstacle.fillStyle='#050000';obstacle.fillRect(x-.79,z-.79,1.58,1.58)
 }
 finish(scene)
 for(const pane of [blue,glass])pane.onBeforeCompile=s=>{glazing(s,env,'1.0');entryLights(s,true)}
 for(const mat of [concrete,paving,boards,ivy,leaf,white,brick,steel,teal,shingles,cream,dark])mat.onBeforeCompile=s=>entryLights(s,false)
 for(const v of buildings)if(v.profile){wallStudy(v);finish(scene)}
 agricultural(buildings,scene,env)
 entrances(scene,env)
 arena(scene);sports(scene,obstacle);teaching(scene);busStops(scene,obstacle)
 silo();finish(scene)
 shields();finish(scene)
 mrak();finish(scene)
 union();finish(scene)
 mondavi();finish(scene)
 shrem();finish(scene)
 entryCollisions(obstacle)
}

function shields(){
 begin(368,40,-1.353)
 // Upper transom, two ranks of sun shades, and the reading room windows.
 const center=3.3
 box(paving,center,.03,7.3,52,.06,15)
 for(const side of [-1,1]){
  const mid=center+side*25.35
  box(concrete,mid,7.94,-.98,38.65,15.88,1.52)
  for(let i=0;i<5;i++){
   const u=center+side*(6.1+7.7*(i+.5))
   box(concrete,u+side*3.83,7.87,-.055,.78,15.76,.59)
   grid(u,2.04,-.14,6.93,3.05,3,2,teal,glass,.115)
   grid(u,7.91,-.13,6.93,7.23,2,2,teal,glass,.18)
   grid(u,13.46,-.1,6.93,1.72,4,1,teal,blue,.11)
   for(const h of [3.85,7.88,11.86,14.69])box(concrete,u,h,.01,7.25,.48,.52)
   for(const h of [3.06,6.73,7.34,10.37,11])box(white,u,h,.28,7.1,.12,.91,0,-.11)
   box(teal,u,7.8,.28,.16,7.74,.79)
   box(frosted,u,8.45,.05,6.85,.96,.09)
  }
  box(concrete,mid,15.29,-.19,38.84,1.22,.94)
  box(concrete,mid,.4,.1,38.92,.8,1)
  // Raised planters and stainless guardrails bordering the doors.
  box(concrete,center+side*11,.37,2.44,9.2,.74,1.56)
  box(ivy,center+side*11,1.02,2.45,8.95,.64,1.34)
  rail(center+side*11,.7,3.26,9.1)

 }
 box(concrete,center,8.17,1.02,12.65,16.34,4.97)
 box(teal,center,9.17,3.58,10.1,11.5,.25)
 grid(center,9.3,3.74,9.83,10.9,8,8,teal,blue,.14)
 // Curved projecting bay of translucent glass blocks.
 const radius=8.8
 for(let i=-8;i<=8;i++){
  const angle=i*.056,u=center+Math.sin(angle)*radius,v=radius*Math.cos(angle)-3.37
  box(frosted,u,8.82,v,.51,7.24,.18,angle)
  for(const y of [5.14,8.84,12.48])box(teal,u,y,v,.56,.21,.54,angle)
  if(i%5===0||Math.abs(i)===8)box(teal,u,8.81,v,.15,7.44,.46,angle)
  box(concrete,u,15.84,v-.8,.63,1.28,2.55,angle)
 }
 grid(center,1.86,3.68,7.44,3.66,7,1,steel,glass,.093)
 box(steel,center,2.77,3.75,7.46,.08,.11)
 box(teal,center,4.16,3.84,7.85,1.02,.43)
 sign('PETER J. SHIELDS LIBRARY',center,4.13,4.07,5.78,.49)
 for(let i=-3;i<=3;i++){
  const x=center+i*1.056
  box(steel,x,1.34,3.88,.94,.065,.053)
  box(steel,x,1.34,3.81,.94,.29,.051)
  box(steel,x+.37,1.36,3.895,.038,.64,.06)
  box(steel,x,.36,3.8,.97,.22,.052)
 }
 box(teal,center,4.91,4.32,8,.17,1.16)
 for(let i=-3;i<=3;i++)cyl(warm,center+i*1.08,4.8,4.56,.092,.04)
 for(const s of [-1,1]){
  const x=center+s*4.98
  box(concrete,x,2,3.82,2.58,4,.92)
  add(warm,new T.SphereGeometry(1,24,16).scale(.49,.82,.1),x,2.58,4.3)
  for(const r of [.44,.59])add(gold,new T.TorusGeometry(r,.034,8,36).scale(1,1.56,1),x,2.58,4.39)
  box(gold,x,2.58,4.42,.047,1.79,.06);box(gold,x,2.58,4.42,1.15,.052,.06)
  if(s===1)for(let j=0;j<3;j++)box(concrete,center,.078+j*.045,4.94-j*.29,7.94,.06,1.1)
 }
}

function mrak(){
 begin(420.3,327.5,.219)
 box(cream,0,11.71,0,67.3,23.42,31.1)
 box(cream,0,11.72,0,35.6,23.44,39.48)
 for(const side of [-1,1]){
  const z=side*19.79
  for(let i=-4;i<=4;i++){
   const x=i*3.21
   for(let f=0;f<3;f++){
    const y=7.32+4.22*f
    box(concrete,x,y,z,1.51,3.22,.14)
    box(glass,x,y,z+side*.095,1.16,2.97,.074)
    box(white,x,y-1.54,z+side*.2,1.43,.12,.38)
   }
   for(const y of [2.33,20.97]){
    grid(x,y,z+side*.1,3.17,4.5,2,2,black,glass,.08)
    box(cream,x-1.59,y,z+side*.56,.64,4.6,1.54)
    box(cream,x-1.59,y+1.95,z+side*.56,.87,.61,1.54)
   }
  }
  for(const s of [-1,1]){
   box(cream,s*15.76,11.75,z,3.41,23.5,2.57)
   box(concrete,s*24.95,11.45,side*15.56,15.46,22.9,.36)
   for(let j=-2;j<=2;j++)
    for(let k=0;k<5;k++)box(glass,s*24.95+j*2.66,2.84+k*4.51,side*15.83,1.15,2.96,.21)
  }
  for(const h of [4.93,18.62,23.31])box(white,0,h,z+side*.3,35.84,.41,2.7)
  for(let i=-4;i<=4;i++)for(let j=0;j<5;j++)box(glass,side*33.75,2.77+4.51*j,i*3.2,.18,3.11,1.24)
  box(white,side*25.96,23.43,0,17.6,.51,33)
  box(cream,0,23.73,side*19.88,37.09,.53,3.85)
 }
 box(white,0,23.77,0,37.02,.63,40.6)
 box(concrete,1,24.71,0,19,1.71,11)
 for(let i=0;i<3;i++)cyl(steel,6+i,26.25,0,.047,4+i)
}

function union(){
 // Origin on the east-west link. Face local +Z toward the north courtyard.
 begin(390,-260,PI+.219)
 box(brick,11,9.27,1.9,53,18.54,13.95)
 box(brick,37,6.3,-11,49,12.6,23)
 box(brick,34.5,5.6,-37,26,11.2,32)
 box(brick,66.8,5.5,-37.5,13.4,11,31)
 box(brick,54,5.3,-29,12,10.6,16)
 box(brick,-26,6.63,-13,22,13.26,54)
 box(brick,-34,4.92,-10.5,38,9.84,11)
 box(brick,-34.5,5.47,37,39,10.94,46)
 box(brick,-45,5.47,66,18,10.94,12)
 box(white,-34.5,11.03,37.2,42,.36,48,0,0,.034)
 box(concrete,-34.5,11.98,36,24,1.5,21)
 box(brick,30,10.66,4.5,7,21.32,9.26)
 for(const x of [28.32,31.67])grid(x,19.78,9.21,1.5,1.55,1,1,black)
 for(const x of [-25,34.5,66.8]){
  const z=x<0?-40:-53,w=x===66.8?12:21
  grid(x,3.5,z-.075,w,6.85,10,3,steel)
  box(white,x,7.24,z-.66,w+1,.34,2.7)
 }
 grid(8.5,3.94,8.98,42.6,7.78,25,3,steel,blue,.105)
 for(let x=-11;x<29;x+=6.6){
  box(white,x,12.7,9.13,.35,9.5,.47)
  for(let f=0;f<2;f++)grid(x+1.8,10.34+f*3.76,9.03,2.64,3.18,2,1,white)
 }
 for(let y of [8.26,12.12,16])box(white,7,y,9.08,39.2,.3,.55)
 box(white,7,17.86,10.4,41.2,.22,4.7)
 for(let x=-13;x<=27;x+=3.2)box(white,x,16.76,10.41,.095,2.1,.17,0,.32)
 for(let x=-11;x<=27;x+=9.45)grid(x,1.78,9.12,4.5,3.47,4,1,white)
 sign('M E M O R I A L   U N I O N',7.7,8.57,9.57,21.8,1.46,0,'#f1b954')
 box(paving,4,.024,20,39,.048,22)
 for(let i=0;i<17;i++){
  const z=15.55+i*2.64
  box(i%3?blue:glass,-14.91,5.36,z,.12,10.44,2.65)
  box(steel,-14.8,5.36,z-1.31,.22,10.76,.1)
 }
 box(white,-14.2,10.65,37.37,3,.28,46.21)
 for(let f=0;f<3;f++)grid(0,4.2+f*4.8,-5.23,23.9,3.94,12,2,steel)
 for(const x of [18,24,30,36,42,48,54])grid(x,5.1,.18,5.42,8.26,3,3,steel)
 box(white,33,12.65,-10.6,59,.28,24)
 box(white,11,18.61,1.9,53.8,.28,14.41)
}
function mondavi(){
 // Lobby looks east across Vanderhoef Quad, with the fly tower behind it.
 begin(420,621,PI/2+.219)
 box(stone,-4.5,10.35,-9.5,53,20.7,71)
 box(stone,0,14.58,-19,39.5,29.16,29.5)
 box(steel,0,29.38,-19,40.08,.44,30)
 box(stone,31.5,7.6,14.5,19,15.2,32)
 box(white,31.58,15.31,14.5,19.75,.24,32.8)
 box(stone,-4,9,32.82,46,18,16.4)
 box(blue,-4,10.4,37.93,46,20.8,6.4)
 grid(-4,10.46,41.32,46,20.82,18,9,steel,blue,.11)
 for(const h of [4,10.7,17.2,20.66])box(black,-4,h,41.56,46,.14,.45)
 for(let j=0;j<=9;j++)box(steel,-27+j*46/9,10.42,41.62,.22,20.88,.73)
 box(glass,-5,4,42.24,19.81,8,1.77)
 grid(-5,4.02,43.16,19.72,8.02,7,2,black)
 for(const x of [-15,5])box(white,x,4,43.2,.6,8.6,1.48)
 box(white,-5,8.2,43.26,20.5,.52,1.55)
 box(black,-5,3.69,44.25,20.43,.31,3.9)
 for(let x=-12;x<=2;x+=3.35)grid(x,1.82,43.3,3.28,3.54,2,1,steel)
 cyl(stone,21.5,5.7,41.66,5.21,11.4,5.21,48)
 grid(21.5,6.95,46.91,3.17,2.49,2,1,black)
 for(const side of [-1,1]){
  const x=side<0?-28.86:19.98
  box(stone,x,10.08,32.44,4.42,20.16,18.05)
  box(blue,x+side*2.24,10.16,32.35,.2,15.47,16.91)
  for(let i=0;i<8;i++)box(steel,x+side*2.32,10.16,24.21+2.33*i,.26,15.5,.1)
 }
 // Bowed edge and closely spaced soffit ribs.
 for(let i=0;i<42;i++){
  const x=-34+i*1.49,d=16.85-.0065*(x+3)**2
  box(white,x,21.24,36+d/2,1.51,.38,d)
  box(steel,x,20.96,36+d/2,.105,.24,d)
  if(i%3===0)box(warm,x,20.81,47,.32,.15,.32)
 }
 for(let i=0;i<7;i++){
  const x=-30+i*9.1
  cyl(steel,x,10.54,47.6,.24,21.08)
  cyl(white,x,.8,47.6,.36,1.6)
  if(i%2===0)box(i%4?teal:red,x+1.47,13.94,47.6,2.62,6.84,.13)
 }
 box(paving,-3,.022,48.22,68,.044,16)
}
function shrem(){
 begin(540,732,.219)
 box(concrete,-10,3.49,4,37,6.98,33)
 box(concrete,-14.9,3.28,24,25.5,6.56,14)
 box(concrete,12,3.12,-1,27,6.24,26,.77)
 box(concrete,16.5,2.98,-27.2,17.73,5.96,25,-.29)
 grid(-10.2,3.3,-12.61,33.71,6.51,17,2,steel,blue)
 box(white,-10.1,6.79,-12.44,35.87,.38,1.3)
 for(let i=0;i<61;i++)box(white,-28.56,3.44,-12.3+i*.709,.14,6.87,.23)
 box(paving,-13,.024,-24,44,.048,25.7)
 // Vary the elevation of each rib at every support, leaving open slots for daylight.
 function roof(x,z){return 9.71+1.78*Math.sin(x*.097+z*.06)+1.32*Math.cos(z*.086)}
 function beam(x,z,dx,dz,w,h){
  const y=roof(x,z),dy=roof(x+dx,z+dz)-y
  box(white,x+dx/2,y+dy/2,z+dz/2,Math.hypot(dx,dy,dz)+.045,h,w,-Math.atan2(dz,dx),0,Math.atan2(dy,Math.hypot(dx,dz)))
 }
 for(let i=0;i<=92;i++){
  const x=-36+i*.75
  for(let j=0;j<8;j++)beam(x,-36+j*9,0,9,.42,.34)
 }
 for(let i=0;i<=8;i++)for(let j=0;j<8;j++)beam(-36+j*8.625,-36+i*9,8.625,0,.27,.53)
 for(let i=0;i<5;i++)for(let j=0;j<8;j++){
  const x=-33+i*15.8,z=-33+j*9.22,y=roof(x,z)
  cyl(white,x,y/2,z,.159,y,.21,10)
 }
}

// Facades with recorded campus footprints. Local +Z always points outdoors.
// Entries describe the wall finish, floors, bay spacing and characteristic windows.
const clay=masonry(['#a85432','#b76240','#9e4935','#b75736'],16,32,'#743722',4)
const sand=material('#bfaa99'),stucco=material('#eee3cc'),cast=material('#aaa99f'),bronze=material('#6e5445')
const profiles={
 'University Credit Union Center':[cast,2,6.2,'arena'],
 'California Hall':[red,1,4.28,'california'],
 'Tupper Hall':[cast,4,11.36,'tupper'],
 'Meyer Hall':[sand,6,3.95,'meyer'],
 'Pavilion Parking Structure':[concrete,7,7.6,'garage'],
 'Gateway Parking Structure':[concrete,3,7.6,'garage'],
 'Quad Parking Structure':[concrete,5,7.6,'garage'],
 'Teaching and Learning Complex':[cream,3,3.8,'fins'],
 'Schaal Aquatic Center':[stone,1,4.6,'robbins'],
 'Kemper Hall':[concrete,4,3.7,'engineering'],
 'Dutton Hall':[brick,3,3.2,'dutton'],
 'Student Community Center':[red,2,4,'center'],
 'Wellman Hall':[brick,3,6.8,'balcony'],
 'Bainer Hall':[stucco,3,3.24,'bainer'],
 'Activities and Recreation Center':[sand,3,5.2,'arc'],
 'Hart Hall':[stucco,2,3.4,'mission'],
 'Walker Hall':[concrete,2,3.61,'mission'],
 'King Hall':[brick,2,3.4,'law'],
 'Haring Hall':[sand,2,4.2,'haring'],
 'Kerr Hall':[brick,6,3.4,'kerr'],
 'Hunt Hall':[white,2,3.2,'hunt'],
 'Hickey Gym':[stucco,2,6.2,'gym'],
 'Young Hall':[concrete,3,3.65,'young'],
 'Wickson Hall':[sand,3,3.8,'ribbon'],
 'Hutchison Hall':[sand,6,3.63,'ribbon'],
 'Cruess Hall':[white,2,3.56,'fins'],
 'Chemistry':[white,3,2.72,'fins'],
 'Chemistry Annex':[white,5,3.8,'fins'],
 'Giedt Hall':[brick,1,4.13,'giedt'],
 'Academic Surge Building':[concrete,3,4.2,'surge'],
 'Wright Hall':[sand,3,4.1,'theatre'],
 'Maria Manetti Shrem Art Hall':[stucco,3,3.34,'art'],
 'Social Sciences & Humanities':[cast,4,3.7,'brutalist'],
 'Briggs Hall':[cast,4,4.2,'briggs'],
 'Robbins Hall':[sand,3,4.9,'robbins'],
 'Segundo Dining Commons':[sand,2,4.1,'commons'],
 'Tercero Community':[stucco,3,4.2,'tercero'],
 'Freeborn Hall':[brick,1,5.2,'freeborn'],
 'Putah Creek Lodge':[boards,1,3.1,'lodge']
}
export function buildingProfile(v){
 if(v.a<110)return
 if(/^Russell Park [0-9]/.test(v.n))return [taupe,2,4.28,'russell']
 if(v.n.startsWith('West Village The Green'))return [stucco,4,4.26,'west']
 return profiles[v.n]||housing(v)
}
let frame=null
function wallStudy(v){
 begin(v.x,v.z)
 const [m,level,pitch,type]=v.profile
 const dorm=!!housing(v)
 let longest=0
 if(dorm)for(const p of v.p)for(const r of p)for(let j=2;j<r.length;j+=2)
  longest=Math.max(longest,Math.hypot(r[j]-r[j-2],r[j+1]-r[j-1])/4)
 let hasDoor=false
 const h=v.h,floors=Math.min(level,Math.max(1,Math.round(h/3))),story=h/floors
 for(const poly of v.p)for(const r of poly){
  let winding=0
  for(let i=2;i<r.length;i+=2)winding+=r[i-2]*r[i+1]-r[i]*r[i-1]
  for(let i=2;i<r.length;i+=2){
   const x=r[i-2]/4,z=r[i-1]/4,dx=r[i]/4-x,dz=r[i+1]/4-z,w=Math.hypot(dx,dz)
   if(w<.04)continue
   const angle=-Math.atan2(dz,dx)+(winding>0?PI:0)
   frame=new T.Matrix4().makeRotationY(angle).setPosition(x+dx/2-v.x,0,z+dz/2-v.z)
   box(m,0,h/2,-.14,w+.05,h,.28)
   const width=type==='brutalist'?.34:type==='balcony'?3.9:1.15
   box(type==='freeborn'?teal:type==='giedt'?red:white,0,h-.01,0,w+.22,.32,width)
   if(w<2.72)continue
   const bays=Math.max(1,Math.round(w/pitch)),a=w/bays
   if(dorm){
    const entry=!hasDoor&&w>=longest-.1
    if(entry)hasDoor=true
    residence(type,w,h,floors,story,bays,a,v.n,entry)
    continue
   }
   const door=v.record.door,entryHere=door&&door[0]===r[i-2]&&door[1]===r[i-1]
   if(type==='garage'){
    // Dark recessed bays, floor slabs, guard rails and paired stair cores.
    box(black,0,h/2,.03,w,h-.22,.085)
    for(let j=0;j<floors;j++){
     const y=story*j
     box(cast,0,y+.48,.29,w+.14,.97,.7)
     box(white,0,y+.94,.32,w+.18,.113,.81)
     box(steel,0,y+1.21,.42,w,.049,.072)
    }
    for(let j=0;j<=bays;j++)box(concrete,-w/2+a*j,h/2,.21,.52,h,.84)
    if(w>26){
     box(concrete,-w*.32,h*.5,.82,4.81,h+1.5,1.5)
     grid(-w*.32,h*.51,1.61,2.61,h*.95,3,floors*2,steel,blue)
     box(teal,-w*.32,3.14,1.79,4.28,.91,.18)
     sign('P A R K I N G',-w*.32,3.15,1.91,3.13,.424)
    }
    continue
   }
   if(type==='arena'){
    box(bronze,0,h-.83,.5,w+.23,1.62,1.52)
    box(cream,0,h-1.67,.57,w+.33,.22,1.57)
    if(w>15){
     box(boards,0,h*.63,.032,w,h*.39,.11)
     for(let j=0;j<=bays;j++)box(concrete,-w/2+j*a,h*.44,.36,.59,h*.88,.87)
     grid(0,2.54,.22,w-.42,4.86,bays*3,3,bronze,glass,.109)
     box(dark,0,4.85,.83,w+.64,.53,2.46)
    }
    continue
   }
   if(type==='california'){
    box(white,0,h,.71,w+.64,.27,2.9)
    if(w>8){
     grid(0,2.31,.096,w-.28,4.46,bays*3,3,steel,blue)
     box(bronze,0,4.67,1.39,w+.55,.31,3.02)
     for(let j=0;j<=bays;j++)cyl(white,-w/2+a*j,2.29,2.45,.125,4.58)
     for(let j=0;j<w;j+=.72)box(dark,-w/2+j,5.78,.03,.023,1.92,.104)
     if(w>20)sign('CALIFORNIA HALL',0,5.83,.17,5.7,.53)
    }
    continue
   }
   if(type==='meyer'||type==='tupper'){
    const tupper=type==='tupper'
    for(let j=0;j<floors;j++){
     const y=(j+.55)*story
     if(tupper){
      grid(0,y,.065,w*.987,story*.63,bays*4,1,black,glass)
      box(concrete,0,j*story+.83,.74,w+.17,1.31,1.57)
      box(white,0,j*story+1.47,.86,w+.18,.143,1.56)
      box(dark,0,j*story+1.08,1.54,w,.151,.08)
      box(cream,0,j*story+.12,.73,w+.21,.21,1.63)
     }else{
      box(bronze,0,j*story+.12,.034,w,.087,.138)
      for(let k=0;k<bays;k++){
       const u=-w/2+(k+.5)*a
       box(bronze,u-a*.5,y,.029,.053,story,.1)
       grid(u,y,.09,a*(j===floors-1?.96:.66),story*.56,2,1,bronze,glass,.107)
       box(sand,u,y+story*.29,.18,a*.75,.14,.38)
       box(sand,u,y-story*.29,.18,a*.75,.14,.38)
      }
     }
    }
    if(tupper&&w>=9)for(let j=0;j<=bays;j++)box(concrete,-w/2+j*a,h/2,.94,1.85,h+1.07,1.99)
    if(entryHere||w>33){
     grid(0,1.68,2.017,5.81,3.34,6,2,steel)
     box(bronze,0,3.67,2.41,7.18,.69,3)
     sign(v.n.toUpperCase(),0,3.69,3.945,4.41,.45)
    }
    continue
   }
   if(type==='russell'){
    for(let j=0;j<w;j+=.33)box(taupe,-w/2+j,h*.5,.066,.046,h,.134)
    for(let j=0;j<bays;j++){
     const u=-w/2+(j+.5)*a
     for(let f=0;f<2;f++)grid(u,(f+.55)*story,.134,a*.55,story*.51,2,1,white)
     if(j%4===0&&w>8){
      box(taupe,u,story,.78,a,.22,1.76)
      rail(u,story+.1,1.59,a)
      for(const side of [-1,1])box(white,u+side*(a*.5-.11),story*.5,1.59,.142,story,.142)
     }
    }
    if(entryHere){grid(0,1.286,.32,1.4,2.56,1,2,white);box(white,0,2.79,.72,2.35,.17,1.95)}
    continue
   }
   if(type==='freeborn'){box(teal,0,h-.86,.07,w,1.42,.14);continue}
   if(type==='gym'){
    if(w>8)grid(0,h*.74,.04,w*.71,2.65,bays*2,2,steel)
    continue
   }
   if(type==='theatre'&&w>16){
    box(teal,0,6,.04,w,9,.15)
    for(let j=0;j<bays;j++){
     const u=-w/2+a*(j+.5)
     grid(u,2.45,.18,a*.81,4.7,3,2,dark)
     box(red,u,8,.2,a*.76,3.52,.29)
     for(let k=0;k<4;k++)box(bronze,u,8,.43,a*.79,.15,.16,0,0,k*PI/4)
    }
    box(teal,0,5.41,.37,w,1.22,.28)
    sign('M A I N   T H E A T R E',0,5.4,.56,9,.65)
    box(red,0,10.5,.6,w+.6,.33,2.7)
    continue
   }
   if(type==='brutalist'&&w<7)continue
   for(let f=0;f<floors;f++){
    const y=story*(f+.53)
    if(type==='balcony'){
     box(white,0,f*story+.09,1.11,w,.24,2.68)
     if(f>0)rail(0,story*f+.17,2.33,w)
    }
    if(type==='kerr'||type==='ribbon'||type==='fins'||type==='west')box(white,0,f*story+.07,.19,w,.18,1.03)
    if(type==='arc'||type==='ribbon'||type==='commons'||type==='surge'||type==='giedt'){
     grid(0,y,.055,w*.94,story*(type==='arc'?.44:type==='ribbon'?.69:.87),bays*2,2,type==='giedt'?dark:white,type==='ribbon'?glass:blue,.105)
     if(type==='arc'||type==='giedt')box(white,0,y+story*.33,.41,w,.16,1.42)
     if(type==='ribbon')for(let j=0;j<bays;j++)box(white,-w/2+j*a,y,.17,.2,story,.4)
     continue
    }
    for(let j=0;j<bays;j++){
     const u=-w/2+(j+.5)*a,entry=f===0&&j===Math.floor(bays/2)&&w>16
     if(type==='brutalist'&&(j+f)%3!==0)continue
     if(type==='kerr'&&Math.abs(u)<5&&f!==floors-1)continue
     const broad=['west','fins','engineering','balcony','briggs','tercero','law','art','robbins'].includes(type)
     const ww=a*(entry?.84:broad?.71:type==='bainer'?.29:.46),wh=story*(entry?.84:type==='art'?.77:type==='bainer'?.52:.63)
     const frameMat=type==='mission'||type==='balcony'||type==='law'?bronze:steel
     if(type==='bainer'){
      box(white,u-a/2,y,.13,.22,story,.37)
      box(white,u,f*story+.05,.13,a,.22,.37)
     }
     if(type==='fins'||type==='kerr')box(type==='kerr'?cast:white,u-a*.48,y,.39,.27,story,.92)
     if(type==='balcony')box(white,u-a*.48,y,2.32,.37,story,.37)
     if(type==='west'&&j%4===1){
      box(red,u,y,.1,a,story,.23);box(white,u,story*f+.11,.84,a,.17,1.75)
      if(f>0)rail(u,story*f+.15,1.54,a)
     }
     if(type==='law'||type==='robbins')box(cream,u-a/2,y,.75,.32,story,.47)
     const front=type==='west'?.32:.065
     box(entry||type==='engineering'?blue:glass,u,entry?wh/2:y,front,ww,wh,.115)
     box(frameMat,u,entry?wh:y-wh/2,front+.089,ww+.13,.092,.26)
     if(entry||broad||type==='dutton'||type==='young')box(frameMat,u,entry?wh/2:y,front+.094,.081,wh,.11)
     if(type==='mission'||type==='art'||type==='dutton'||entry)box(frameMat,u,entry?wh*.77:y+wh*.19,front+.092,ww,.092,.11)
    }
   }
  }
 }
 frame=null
}

function entrances(scene,arcEnv){
 // Kemper's curved curtain wall and recessed south entry
 begin(-80,333,.219)
 for(let i=-6;i<=6;i++){
  const a=i*.117,x=3.2+12*Math.sin(a),z=12.88+12*(Math.cos(a)-1)
  box(blue,x,6.03,z,1.46,11.93,.25,a)
  box(teal,x+.68*Math.cos(a),6.05,z-.68*Math.sin(a),.09,12.05,.34,a)
  for(let j=1;j<11;j++)box(teal,x,j*1.11,z,1.51,.061,.38,a)
  box(concrete,x,14.61,z-.18,1.56,5.35,1.14,a)
 }
 grid(-8.65,6.13,9.44,8.45,12.19,4,9,teal,blue)
 grid(-8.65,1.87,9.62,7.61,3.7,6,1,steel)
 for(let i=-2;i<=2;i++){
  box(steel,-8.65+i*1.28,1.44,9.77,.084,2.88,.22)
  box(steel,-8.65+i*1.28,2.95,9.73,1.33,.13,.22)
  box(white,-8.45+i*1.28,1.41,9.9,.044,.69,.055)
 }
 box(red,-8.65,4.17,10.62,8.66,.52,2.98)
 sign('JOHN D. KEMPER HALL OF ENGINEERING',-8.65,4.16,12.13,7.47,.37)
 box(paving,-2,.024,15.31,20,.048,11.68)
 finish(scene)
 // Dutton's courtyard, window grid, trellis, medallion and fountain
 begin(548,-175,.219-PI/2)
 box(brick,0,6.13,11.45,22.23,12.26,1.4)
 grid(0,4.04,12.36,21.32,8.02,25,7,white,glass,.129)
 grid(0,1.59,12.51,4.15,3.12,4,1,white,blue,.099)
 for(let i of [-1,1])box(bronze,i*.18,1.35,12.64,.047,.65,.055)
 grid(0,10.04,12.26,19.41,2.66,18,2,white,blue,.134)
 for(let j=-5;j<=5;j+=2){
  box(white,j*2.14,4.34,13.66,.23,8.68,.28)
  box(concrete,j*2.14,.72,13.66,.52,1.44,.51)
 }
 for(let i=-29;i<=29;i++)box(cream,i*.38,8.65,13.4,.119,.19,2.91)
 box(white,0,8.37,13.56,22.42,.24,.25)
 add(gold,new T.TorusGeometry(.89,.098,8,42),0,5.4,12.62)
 add(teal,new T.CircleGeometry(.84,36),0,5.4,12.56)
 box(shingles,0,12.61,10.13,23.61,.29,8.51,0,.31)
 box(paving,0,.02,20.2,21.6,.04,16.7)
 cyl(bronze,0,.62,22,1.79,1.24,1.29,9);cyl(teal,0,1.24,22,1.21,.06)
 finish(scene)
 // ARC south gable, entrance colonnade and cafe
 begin(-493,-322)
 const aqua=material('#346968',null,.13),navy=material('#12395e'),coral=material('#c74a42')
 aqua.onBeforeCompile=s=>{glazing(s,arcEnv,'1.36');entryLights(s,true)}
 box(aqua,49.3,7.59,2.67,20.06,15.18,4.52)
 grid(49.3,7.76,5.02,20.1,15.5,11,11,steel,aqua,.061)
 grid(49.35,2.13,5.27,12.7,4.07,9,2,steel,glass,.104)
 for(const y of [5.16,10.03])box(white,49.33,y,5.21,20.14,1.44,.19)
 for(let j=0;j<6;j++)box(steel,45.04+j*1.73,1.17,5.42,.035,.81,.07)
 for(let j=0;j<4;j++)box(white,39.26+j*6.69,7.76,5.31,.13,15.5,.17)
 // Barrel vault spans east-west and the exposed truss faces the plaza.
 for(let i=-15;i<=15;i++){
  const a=i*.041,xx=50.1+23.9*Math.sin(a),h=19.76+23.9*(Math.cos(a)-1)
  box(white,xx,h,-10,.997,.25,39.9,0,0,-a)
  box(steel,xx,h-.186,-10,.069,.13,39.9)
  for(const z of [9.06,5.84,-4.3,-14.55,-25.1]){
   box(white,50.1+22.5*Math.sin(a),h-1.4*Math.cos(a),z,.969,.156,.185,0,0,-a)
   box(white,50.1+23.2*Math.sin(a),h-.74*Math.cos(a),z,.153,1.67,.136,0,0,-a+(i%2?.57:-.57))
  }
  if(i>=-11&&i<=9)box(aqua,xx,(h+13.84)/2,4.89,1.06,h-16.94,.18)
 }
 for(let i=0;i<5;i++)cyl(white,63,7.65,7.03-i*8.58,.355,15.3)
 box(white,61.85,4.18,-10,7.55,.43,37.74)
 box(white,49.9,4.21,6.48,22.7,.35,3.26)
 for(let i=0;i<7;i++)cyl(warm,41.3+i*3,4,7.33,.154,.07)
 box(navy,49.31,10.02,5.34,20.16,1.87,.09)
 box(gold,49.31,9.04,5.34,20.16,.12,.12)
 for(const [j,m] of [coral,gold,teal].entries())box(m,40.75+j*.73,10.04,5.404,.63,2.01,.04,0,0,-.35)
 sign('COME AS YOU ARE',50.62,10.02,5.44,13.12,1.32,0,'#ffffff')
 box(sand,45.4,5.26,17.4,18.23,10.52,29.44)
 grid(45.4,2,32.19,16,3.89,8,2,steel,glass)
 grid(45.4,7.62,32.24,16,2.22,9,1,white,aqua)
 box(white,45.4,8.65,32.74,17.92,.17,1.41)
 box(white,45.4,4.07,32.99,18.71,.24,2.24)
 box(paving,62.38,.024,17.45,16.45,.048,45)
 box(paving,53,.025,37.49,30,.05,10)
 for(const z of [12.1,17.7,23.3,28.9]){
  cyl(teal,57.21,2.92,z,2.34,.63,.129,10);cyl(black,57.21,1.47,z,.04,2.94)
  cyl(steel,57.21,.84,z,.82,.082)
  for(let j=0;j<4;j++){
   const a=j*PI/2
   cyl(black,57.21+1.04*Math.sin(a),.26,z+1.04*Math.cos(a),.044,.52)
   cyl(steel,57.21+1.04*Math.sin(a),.52,z+1.04*Math.cos(a),.274,.072)
  }
 }
 finish(scene)
 begin(-493,-322,PI/2)
 grid(10.5,7.49,59.48,30.89,14.95,18,11,steel,aqua,.079)
 for(const h of [5.16,10.03])box(white,10.5,h,59.58,30.9,1.44,.22)
 grid(7,1.89,59.74,13.18,3.75,10,1)
 box(navy,10.5,10.02,59.79,30.96,1.87,.17)
 box(gold,10.5,9.04,59.79,30.96,.12,.2)
 sign('C A M P U S   R E C',9.82,10.02,59.91,14.19,1.36,0,'#ffffff')
 grid(-17.89,7.45,54.56,25.86,2.12,14,1,white,aqua)
 grid(-17.89,2.04,54.56,25.86,3.88,14,2,steel)
 box(white,-17.91,8.46,55,27,.21,1.42)
 finish(scene)
 // SCC glazed upper terrace and projecting shades
 begin(204,52,.219)
 box(cream,22.37,4.5,20.24,19.4,9,.8)
 grid(22.34,6.81,20.78,18.8,4.16,9,2,bronze)
 grid(22.34,2.12,20.79,14.68,3.58,6,2,bronze)
 box(cream,22.34,4.48,22,19.51,.64,4)
 rail(22.34,4.64,24,19.48)
 box(white,22.34,9.11,21.8,20,.27,5.17)
 for(let i=0;i<9;i++)box(leaf,13.33+i*2.28,6.83,23.34,.18,4.38,.24)
 grid(-10.71,6.68,23.21,11.9,2.61,6,2,bronze)
 box(white,-10.71,8.06,23.49,12.8,.16,1.66)
 finish(scene)
 // Bainer east-facing lecture wing
 begin(62,306,PI/2+.219)
 grid(-5,2.35,88.38,24,4.69,15,2,bronze)
 for(let i=-2;i<=2;i++)box(stucco,-5+i*5.71,2.38,88.71,.63,4.8,.94)
 box(stucco,-5,4.96,88.61,25.03,.61,1.57)
 sign('R O Y   B A I N E R   H A L L',-5,4.95,89.42,5,.35,0,'#2f393a')
 for(let i=0;i<5;i++)box(cast,-5,.07+i*.11,90.92-.31*i,14,.14,.46)
 finish(scene)
 // Hart's chamfered corner with a tile cap and projecting entry
 begin(273,-70,.219)
 cyl(stucco,17,7.01,14,8.6,14.02,8.6,8);cyl(clay,17,14.99,14,9.21,2,4.9,8)
 for(let j=-1;j<=1;j++){
  const a=PI/4+j*.36
  box(glass,17+8.65*Math.sin(a),10.84,14+8.65*Math.cos(a),1.84,3.3,.21,a)
 }
 box(stucco,23.36,3.6,20.36,9,7.2,3,PI/4)
 for(let j of [-1,1])box(clay,23.48+j*1.59,7.73,20.48-j*1.59,4.99,.32,3.55,PI/4,0,-j*.31)
 box(dark,24.5,1.97,21.5,3.28,3.94,.33,PI/4)
 for(let i of [-1,1]){
  box(glass,24.64+i*.54,2.15,21.64-i*.54,1.35,2.83,.065,PI/4)
  box(gold,24.71+i*.12,1.46,21.71-i*.12,.051,.64,.052,PI/4)
 }
 sign('G E O R G E   H.   H A R T   H A L L',24.49,5.91,21.49,6.81,.52,PI/4,'#352d22')
 finish(scene)
 begin(283,33,PI+.219)
 box(concrete,0,6.61,16.56,16.6,13.22,1.8)
 for(let j=-2;j<=2;j++)grid(j*2.87,9.63,17.51,2.2,4.21,3,3,bronze)
 grid(0,2.51,17.52,6.51,4.91,6,3,bronze)
 grid(0,1.53,17.72,4.15,3,4,1,bronze,glass,.116)
 for(let i of [-1,1])box(gold,i*.15,1.25,17.83,.055,.71,.073)
 box(white,0,5.47,17.65,10.22,.52,1.53)
 for(let j of [-1,1])box(clay,j*4.29,14.26,13.71,9.42,.34,10.68,0,0,-j*.28)
 finish(scene)
 begin(-413,963,0)
 cyl(clay,0,6.69,0,12.7,3.8,1.8,8)
 box(brick,-3,7.26,1,1.66,4.22,1.33)
 finish(scene)
}

// Vertical solids beyond the GIS footprint. Canopies remain walkable underneath.
function entryCollisions(c){
 function rect(x,z,a,u,v,w,d,h){
  c.save();c.translate(x,z);c.rotate(-a)
  c.fillStyle='rgb('+h+',0,0)';c.fillRect(u-w/2,v-d/2,w,d);c.restore()
 }
 rect(368,40,-1.353,3.3,3.46,12.7,1.7,17)
 rect(368,40,-1.353,3.3,-.48,89.1,1.23,16)
 for(const s of [-1,1])rect(368,40,-1.353,3.3+11*s,2.41,9.42,1.95,2)
 for(const x of [78,82.4,86.8,91.2])rect(x,122.5,0,0,0,2.1,2.1,3)
 rect(548,-175,.219-PI/2,0,22,2.9,2.9,2)
 rect(548,-175,.219-PI/2,0,11.81,22.3,1.62,13)
 rect(273,-70,.219,23.4,20.3,7.21,6.1,14)
 rect(-80,333,.219,3.17,11.47,10.36,2.8,18)
 rect(-493,-322,PI/2,10.5,58.37,30.85,2.53,19)
 rect(-493,-322,0,49.57,3.55,20.42,3.7,19)
 rect(-493,-322,0,45.4,17.4,18.23,29.44,11)
 for(const z of [12.1,17.7,23.3,28.9])rect(-493,-322,0,57.21,z,2.26,2.26,3)
 for(let i=0;i<7;i++)rect(420,621,PI/2+.219,-30+9.1*i,47.6,1.17,1.17,22)
 rect(420,621,PI/2+.219,-5,42.1,20.21,2.3,9)
}

// Sochor Field follows the field markings and stadium perimeter on the campus map.
function sports(scene,mask){
 const blueSeat=material('#123660'),seat=material('#b8bcc2'),turf=material('#4a783e')
 begin(-764.35,382,.002)
 box(turf,0,.014,0,71,.028,121)
 const pitchTex=paint(g=>{
  g.fillStyle='#477742';g.fillRect(0,0,1024,2048)
  g.fillStyle='#487e47'
  for(let i=0;i<10;i++)g.fillRect(0,1024/6+i*1024/6,1024,1024/12)
  g.fillStyle='#163861'
  for(const y of [0,2048-2048/12])g.fillRect(0,y,1024,2048/12)
  g.fillStyle='#fff'
  for(let i=0;i<=20;i++)g.fillRect(0,(10+5*i)*2048/120-1.5,1024,3)
  for(let i=0;i<=100;i++)for(const x of [5,338,669,1005])g.fillRect(x,(10+i)*2048/120-1,14,2.3)
  g.strokeStyle='#fff';g.lineWidth=8;g.strokeRect(0,0,1024,2048)
  g.font='bold 59px Arial';g.textAlign='center';g.textBaseline='middle'
  for(const s of [-1,1])for(let j=1;j<10;j++){
   g.save();g.translate(512+308*s,(10+10*j)*2048/120);g.rotate(-s*PI/2)
   g.fillText(String(Math.min(j,10-j)*10),0,0);g.restore()
  }
  for(const s of [-1,1]){
   g.save();g.translate(512,1024-s*938.6);g.rotate(s>0?0:PI)
   g.fillStyle='#e4ad35';g.font='bold 124px Georgia'
   g.fillText(s>0?'U C   D A V I S':'A G G I E S',0,0,904)
   g.restore()
  }
  g.fillStyle='#15385a';g.strokeStyle='#f1c45b';g.lineWidth=10;g.font='bold 151px Georgia'
  g.strokeText('UC',512,1025);g.fillText('UC',512,1025)
  const pixels=g.getImageData(0,0,1024,2048)
  for(let i=0;i<pixels.data.length;i+=4){
   const n=random()*19-9
   for(let j=0;j<3;j++)pixels.data[i+j]+=n
  }
  g.putImageData(pixels,0,0)
 },1024,2048)
 add(material('#fff',pitchTex),new T.PlaneGeometry(48.8,109.73),0,.039,0,0,-PI/2)
 for(const s of [-1,1]){
  cyl(gold,0,1.57,s*55.36,.12,3.14)
  box(gold,0,3.07,s*54.88,5.68,.107,.11)
  for(const z of [-1,1])cyl(gold,2.82*z,6.7,s*54.88,.057,7.35)
  for(let j=0;j<24;j++){
   const x=s*(34+j*.815),y=.57+j*.411
   box(cast,x,y*.5,0,.837,y,104-j*.4)
   for(let block=-3;block<=3;block++){
    box(j>18||block===0?blueSeat:seat,x,y+.178,block*13.29,.49,.186,12.29)
    box(blueSeat,x+s*.235,y+.39,block*13.29,.073,.39,12.29)
   }
  }
  box(blueSeat,54*s,10.63,0,.4,1.3,96)
  box(blueSeat,32*s,.79,0,.256,1.35,104)
  for(let i=0;i<6;i++)box(turf,0,.48*i-.32,s*(60+i*2.45),64-i*3,.93,3.33)
  for(const x of [-1,1]){
   cyl(steel,x*48,14,s*47,.205,28)
   box(steel,x*48,27.67,s*47,1.13,3.7,9.15)
   for(let j=0;j<8;j++)for(let k=-1;k<=1;k++)box(warm,x*47.34,27.67+k,s*47-3.75+j*1.07,.19,.77,.84)
  }
  mask.fillStyle='#0c0000';mask.fillRect(-764.35+44*s-10,330,20,104)
 }
 box(concrete,-54,12.51,0,9.5,5.46,39.26)
 box(glass,-49,12.97,0,.36,2.54,38)
 box(white,-54,15.38,0,11.26,.24,41.28)
 box(blueSeat,0,9.51,-71,19.24,9.14,.81)
 box(black,0,9.5,-70.42,18.64,7.15,.39)
 for(const x of [-8,8])cyl(steel,x,3,-71,.314,6)
 sign('UC DAVIS HEALTH STADIUM',0,13.46,-70.54,18,.93)
 sign('AGGIES',0,9.43,-70.1,14,3.46,0,'#e6be49')
 finish(scene)
 // The long Schaal pool and the shorter Hickey pool have different orientations.
 for(const [x,z,a,w,l,n] of [[-660.62,562.85,-.0355,22.94,64.84,9],[433,-398.7,1.79,18.15,30.41,7]]){
  begin(x,z,a)
  const turquoise=material('#339db1',null,.03)
  box(turquoise,0,.031,0,w,.06,l)
  for(const s of [-1,1]){
   box(cream,s*(w/2+1.56),.03,0,3.15,.06,l+5.8)
   box(cream,0,.034,s*(l/2+1.5),w,.068,3)
  }
  for(let i=1;i<n;i++){
   const u=w*(i/n-.5)
   box(blueSeat,u,.11,0,.103,.097,l)
   for(let j=-4;j<=4;j++)box(gold,u,.11,l*j*.105,.113,.12,1.25)
  }
  for(let i=0;i<n;i++){
   const u=w*((i+.5)/n-.5)
   box(steel,u,.34,l*.5+.32,.24,.65,.27)
   box(white,u,.71,l*.5+.32,.62,.14,.66)
   box(teal,u,.066,0,.14,.006,l-4)
  }
  if(l>50){
   for(let j=0;j<7;j++)box(white,15+j*.89,.23+j*.37,-3,1,.38,37)
   for(const u of [-5,5]){
    box(concrete,u,1.31,-34,1.42,2.61,1.87)
    box(white,u,2.64,-32.5,1.38,.25,4.85)
    box(teal,u,2.82,-30.83,.67,.103,3.98)
   }
  }
  finish(scene)
 }
}
function teaching(scene){
 begin(0,0)
 const panel=material('#29374b')
 grid(-13,6.2,157.71,45,12.26,19,5,teal,blue)
 for(let j=0;j<77;j++){
  const x=-37+j*.61
  if(j%17<12)box(cream,x,9.83,158.34,.145,6.65,1.08,.19)
 }
 for(let i=0;i<10;i++){
  box(concrete,-5,3.8-i*.377,158.54+i*1.24,11.32,.88,1.29)
  box(boards,-6,4.25-i*.377,158.63+i*1.24,7.36,.098,1.15)
 }
 for(let j=0;j<=20;j++)box(steel,.84,2.49-j*.09,158.77+j*.591,.068,5.09-j*.175,.069)
 box(steel,.84,3.23,164.62,.1,.112,12.59,0,.286)
 for(const x of [-27,-15,-3,9]){
  box(white,x,7.33,173.38,.41,14.66,.42)
  box(white,x,14.51,165,.55,.53,19)
 }
 for(let j=0;j<11;j++)box(white,-9,14.64,156+j*1.83,37.44,.24,.16)
 for(let j=0;j<19;j++)for(let k=0;k<10;k++)box(panel,-26.7+j*1.96,14.86,157+k*1.83,1.89,.167,1.77)
 finish(scene)
}

const mustard=material('#d69e38'),ochre=material('#d5823b'),taupe=material('#908772'),slate=material('#808491')
function housing(v){
 if(v.c!==1||v.h<7)return
 if(/^Orchard Park /.test(v.n))return [white,4,3.84,'orchard']
 if(/^Segundo (Bixby|Ryerson|Malcolm|Gilmore)/.test(v.n))return [cast,5,3.84,'segundo']
 if(/^(Shasta|Yosemite) Hall$/.test(v.n))return [v.n.startsWith('Shasta')?cream:white,5,3.66,'cuarto']
 if(/^(Laben|Kearney|Potter|Wall|Tercero Campbell) Hall$/.test(v.n))return [v.n==='Laben Hall'?red:cream,4,4.14,'laben']
 if(/^(Redwood|Madrone|Cottonwood) Hall$/.test(v.n))return [cast,4,3.8,'redwood']
 if(/^(Mahogany|Currant|Hawthorn|Pine|Live Oak|Scrub Oak|Sequoia) Hall$/.test(v.n))return [v.n==='Currant Hall'?ochre:mustard,4,3.5,'tercero14']
}
function residence(type,w,h,n,story,bays,a,name,entry){
 const tower=type==='segundo',corner=type==='redwood',apartment=type==='orchard',court=type==='cuarto'
 if(w<4.5)return
 const portal=entry&&!apartment
 if(corner&&w<13)box(mustard,0,h/2,.03,w,h,.13)
 for(let j=0;j<bays;j++){
  const u=-w/2+(j+.5)*a
  if(portal&&Math.abs(u)<3.1)continue
  const panel=apartment&&j%3===1||court&&j%7===0
  if(panel)box(court?taupe:slate,u,h/2,.09,a,h+.32,.25)
  if(tower)box(white,u-a/2,h/2,.28,.183,h,.85)
  if(!court&&!apartment&&!tower&&j%7===2)box(type==='tercero14'?red:white,u-a/2,h/2,.17,.35,h,.47)
  for(let f=0;f<n;f++){
   const y=story*(f+.52),ww=a*(tower?.88:apartment&&j%3===0?.29:.585),wh=story*(tower?.7:.512),z=panel?.26:.127
   box(white,u,y,z,ww+.17,wh+.17,.22)
   box(f===0||j%3?glass:blue,u,y,z+.116,ww,wh,.049)
   if(ww>1.47)box(steel,u,y,z+.151,.056,wh,.08)
   if(tower||panel||court)box(white,u,y+wh*.55,z+.34,a*.988,.132,.8)
   if(tower||corner)box(white,u,y+wh*.18,z+.15,ww,.072,.05)
  }
 }
 if(!portal)return
 const w0=Math.min(6.2,w*.85)
 if(!tower){
  box(corner?mustard:type==='tercero14'?red:taupe,0,h/2,.19,w0+.61,h+.64,.5)
  grid(0,(h+story)/2,.52,w0,h-story,4,(n-1)*2,steel,blue,.107)
  for(let j=1;j<n;j++)box(white,0,j*story,.57,w0,.31,.44)
 }
 grid(0,story*.49,.53,w0,story*.98,5,2,steel)
 box(tower?teal:white,0,story-.15,1.04,w0+1.28,.22,2.74)
 const label=name.replace('Segundo ','').replace(' Hall','').toUpperCase()
 sign(label,0,story+.21,1.83,Math.min(w0,label.length*.406),.55)
}
function busStops(scene,mask){
 const transitRed=material('#be242f'),navy=material('#23354b')
 for(const [x,z,rotation,title] of [[41,81.92,.16,'SILO TERMINAL'],[65.69,78.12,.16,'SILO TERMINAL'],[357.7,-412.5,1.35,'MEMORIAL UNION TERMINAL'],[363,-386.2,1.35,'MEMORIAL UNION TERMINAL']]){
  begin(x,z,rotation)
  box(steel,0,3.19,0,8.38,.183,2.77,0,-.063)
  box(navy,0,3.08,1.36,8.38,.32,.13)
  box(navy,0,3.08,-1.36,8.38,.32,.13)
  for(let s of [-1,1]){
   sign(title,0,3.07,s*1.43,title.length*.186,.255,s===1?0:PI)
   for(const k of [-1,1])cyl(navy,s*3.82,1.57,k*1.02,.072,3.14)
   box(steel,s*2,.49,0,3.42,.109,.51)
   for(const k of [-1,1])box(black,s*2+k*1.23,.23,0,.116,.45,.39)
   box(warm,s*2,3.043,0,2.91,.031,.116)
  }
  cyl(navy,4.8,1.64,0,.053,3.28)
  box(transitRed,4.8,2.78,0,.73,.94,.105)
  sign('BUS',4.8,2.79,.059,.61,.33)
  sign('BUS',4.8,2.79,-.059,.61,.33,PI)
  finish(scene)
  mask.save();mask.translate(x,z);mask.rotate(-rotation);mask.fillStyle='#010000';mask.fillRect(-3.8,-.36,7.6,.72);mask.restore()
 }
}

// Approximate agricultural structures aligned to the longest recorded edge.
// Only fit a pitched roof if the footprint is very close to rectangular.
export function farmFootprint(v){
 const nursery=/greenhouse|screen ?house|lath house/i.test(v.n)
 if(!nursery&&!/\bbarn\b|\bshed\b/i.test(v.n)||v.p.length!==1||v.a<18)return
 const r=v.p[0][0]
 let length=0,yaw=0
 for(let i=2;i<r.length;i+=2){
  const dx=r[i]-r[i-2],dz=r[i+1]-r[i-1]
  if(Math.hypot(dx,dz)>length){length=Math.hypot(dx,dz);yaw=-Math.atan2(dz,dx)}
 }
 const c=Math.cos(yaw),s=Math.sin(yaw),u=[],z=[]
 for(let i=0;i<r.length;i+=2){u.push((r[i]*c-r[i+1]*s)/4);z.push((r[i]*s+r[i+1]*c)/4)}
 const w=Math.max(...u)-Math.min(...u),d=Math.max(...z)-Math.min(...z)
 if(v.a/(w*d)<.89||d<1.8)return
 const a=Math.min(...u)+w/2,b=Math.min(...z)+d/2
 return {x:a*c+b*s,z:b*c-a*s,w,d,yaw,nursery}
}
function agricultural(buildings,scene,environment){
 const opaque=material('#a8afa8'),pane=material('#b6cec8'),rib=material('#e6e6df')
 pane.onBeforeCompile=s=>glazing(s,environment,'.55')
 const cells=new Map()
 for(const building of buildings)if(building.farm){
  const {x,z}=building.farm,k=Math.floor(x/180)+','+Math.floor(z/180)
  if(!cells.has(k))cells.set(k,[])
  cells.get(k).push(building)
 }
 for(const list of cells.values()){
  begin(0,0)
  for(const v of list){
   const {x,z,w,d,yaw,nursery}=v.farm
   frame=new T.Matrix4().makeRotationY(yaw).setPosition(x,0,z)
   const n=nursery?Math.max(1,Math.round(d/8.4)):1,bay=d/n,rise=Math.min(v.h*.39,bay*.23),h=v.h-rise
   const angle=Math.atan2(rise,bay*.5),r=Math.hypot(rise,bay*.5)
   const finish=nursery?pane:opaque
   box(nursery?concrete:boards,0,h*.14,0,w,h*.28,d)
   box(nursery?pane:boards,0,h*.64,0,w-.04,h*.72,d-.04)
   for(let i=0;i<n;i++){
    const mid=(i+.5)*bay-d/2
    for(const side of [-1,1]){
     box(finish,0,h+rise/2,mid+side*bay*.25,w+.22,.103,r+.154,0,angle*side)
     for(let j=0;j<=Math.ceil(w/2.2);j++){
      const a=(j/Math.ceil(w/2.2)-.5)*w
      box(rib,a,h+rise/2+.061,mid+side*bay*.25,.065,.067,r+.15,0,angle*side)
      if(!i)box(rib,a,h/2,d*.5*side,.073,h,.071)
     }
     const geo=new T.BufferGeometry()
     geo.setAttribute('position',new T.Float32BufferAttribute([0,0,-bay/2,0,rise,0,0,0,bay/2],3))
     geo.setAttribute('uv',new T.Float32BufferAttribute([0,0,.5,1,1,0],2))
     geo.setIndex(side===1?[0,1,2]:[2,1,0]);geo.computeVertexNormals()
     add(finish,geo,side*w/2,h,mid)
     box(rib,side*(w/2+.018),h/2,mid,.125,h,.08)
    }
    box(rib,0,h+rise+.06,mid,w+.21,.109,.163)
   }
   for(const side of [-1,1]){
    box(rib,0,h,side*d/2,w+.27,.127,.165)
    box(nursery?steel:cream,w*side*.5,h*.41,0,.17,h*.82,Math.min(d*.43,2.26))
   }
  }
  frame=null;finish(scene)
 }
}

// Main sign on the northeast diagonal, abbreviated signs on both south corners.
function arena(scene){
 const royal=material('#193657')
 begin(-491.36,-201.61,-.01)
 box(bronze,0,11.29,0,77.98,.75,67.63)
 box(concrete,0,12.08,0,63.55,1.43,65.52)
 for(const side of [-1,1]){
  box(steel,side*16,14.08,0,32.36,.58,66,0,0,-side*.086)
  for(let i=0;i<10;i++)box(white,side*(i*3.4+1),15.82-.086*(i*3.4+1),0,.133,.124,65.72)
 }
 finish(scene)
 for(const [x,z,a,title] of [[-466,-236,2.36,'UNIVERSITY CREDIT UNION CENTER'],[-467.3,-167,.785,'U CENTER'],[-516.3,-168,-.785,'U CENTER']]){
  begin(x,z,a)
  const w=title.length>10?14.25:9.62
  grid(0,3.05,.22,8.59,5.93,8,3,steel,blue,.095)
  box(royal,0,6.35,1.14,w,1.45,2.92)
  sign(title,0,6.39,2.646,w*.91,.82)
  box(gold,0,5.64,1.18,w,.092,3)
  for(const side of [-1,1])box(concrete,side*4.36,2.89,2.19,.52,5.78,.57)
  finish(scene)
 }
}
