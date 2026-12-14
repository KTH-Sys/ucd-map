import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const PI=Math.PI,V=T.Vector3
export function tower(scene,v){
 const large=v.x>0,n=large?6:4,h=v.h,r=large?5.82:4.83,y=h-(large?9.25:7.7)
 const root=new T.Group();root.position.set(v.x,0,v.z);scene.add(root)
 const steel=new T.MeshLambertMaterial({color:'#d8d9d7',emissive:0x101216}),geos=[]
 function pole(a,b,w){
 const axis=b.clone().sub(a),g=new T.CylinderGeometry(w,w,axis.length(),w>.2?12:5)
 g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V(0,1,0),axis.normalize()));g.translate(...a.clone().lerp(b,.5).toArray());geos.push(g)
 }
 function pt(i,u){const angle=2*PI*i/n+.3;const rad=r*(1.15-.4*u/y);return new V(rad*Math.cos(angle),u,rad*Math.sin(angle))}
 pole(new V(),new V(0,y,0),.74)
 for(let i=0;i<n;i++){
 pole(pt(i,0),pt(i,y),.32)
 for(let j=0;j<4;j++){
 const a=j*y/4,b=(j+1)*y/4
 pole(pt(i,b),pt(i+1,b),.102)
 pole(pt(i,a),pt(i+1,b),.038);pole(pt(i,b),pt(i+1,a),.038)
 }
 }
 const profile=[[.05,y-2.7],[r*.45,y-2.35],[r*.86,y-1.23],[r,y],[r,y+.3],[r,h-2.2],[r*.88,h-1.65],[r*.51,h-.64],[.4,h-.18],[0,h-.12]]
 geos.push(new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),64))
 for(const z of [y,y+1,h-2.18])geos.push(new T.TorusGeometry(r+.14,.078,6,64).rotateX(PI/2).translate(0,z,0))
 for(let a=0;a<2*PI;a+=.18)pole(new V((r+.14)*Math.sin(a),y,(r+.14)*Math.cos(a)),new V((r+.14)*Math.sin(a),y+1,(r+.14)*Math.cos(a)),.028)
 const mesh=new T.Mesh(mergeGeometries(geos),steel)
 mesh.castShadow=mesh.receiveShadow=true;root.add(mesh)
 const c=document.createElement('canvas');c.width=1536;c.height=320;const g=c.getContext('2d')
 g.fillStyle='#dfdfdc';g.fillRect(0,0,c.width,c.height);g.fillStyle='#102f54';g.font='bold 120px Georgia';g.textAlign='center'
 for(let x of [384,1152])g.fillText('UC Davis',x,210)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 const band=new T.Mesh(new T.CylinderGeometry(r+.024,r+.024,3.72,64,1,true),new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0x393c47}))
 band.position.y=(y+h-2.1)/2;band.rotation.y=-.63;root.add(band)
 const beacon=new T.Mesh(new T.SphereGeometry(.14),new T.MeshBasicMaterial({color:'#ff4534'}));beacon.position.y=h;root.add(beacon)
}
export function design(b){
 if(b.n.includes('Parking Structure'))return 6
 if(b.n==='Memorial Union')return 7
 if(b.n==='Shields Library')return 0
 if(b.n==='Kerr Hall'||b.n==='Mrak Hall')return 2
 if(b.n==='The Silo'||b.n==='Silo South')return 8
 if(b.n==='Mondavi Center'||b.n==='Manetti Shrem Museum')return 9
 const {use,style}=b.record
 if(style==='Craftsman'||style==='Spanish Colonial')return 0
 if(style==='Brutalism')return 2
 if(/Storage|Compactor|Maintenance|Shed|Utility|Animal Resource|Feed|Garag|Mechani|Service Yard|Plant Operations|Warehouse|Substation|Pump|Chiller|Paddock|Poultry|Sewer|Trailer|Temporary Building/i.test(b.n))return 5
 if(b.c===1||use==='Housing')return /West Village|Primero Grove|La Rue/.test(b.n)?4:0
 if(b.c===5&&(b.a<700||use==='Support'))return 5
 if(b.y&&b.y<1955)return 0
 if(b.c===4)return 9
 if(/Health|Lab|Genome|Science|Engineering|Med|Research|Chemistry|Physics/i.test(b.n))return b.y>=1990?7:2
 if(b.c===2||b.c===3)return b.y>=2000?9:1
 if(b.y>=2000)return 7
 if(b.y>=1955&&b.y<=1979)return 2
 return b.a<120?5:b.stories<3?0:3
}
export function surface(k,ctx,rand,tex){
 // Half resolution on phones and tablets: 20 of these canvases would otherwise take about 250 MB with their GPU copies.
 const scale=matchMedia('(pointer:coarse)').matches?.5:1
 const albedo=ctx(1536*scale,1024*scale),glow=ctx(1536*scale,1024*scale)
 albedo.scale(scale,scale);glow.scale(scale,scale)
 const base=['#d7cbb6','#ac6951','#c6bfaf','#b3b3a9','#dbbd9e','#c2beb0','#a49f93','#d5d5cb','#b45d43','#c7b297'][k]
 const wide=[98,91,187,176,107,42,192,164,71,151][k],ht=[157,133,142,188,145,52,151,181,125,195][k]
 albedo.fillStyle=base;albedo.fillRect(0,0,1536,1024);glow.fillStyle='#000';glow.fillRect(0,0,1536,1024)
 function fill(g,c,x,z,w,h){g.fillStyle=c;g.fillRect(x,z,w,h)}
 for(let j=0;j<4;j++)for(let i=0;i<8;i++){
 const x=i*192,y=j*256,a=x+(192-wide)/2,l=y+(256-ht)/2
 if(k===5&&i%3)continue
 fill(albedo,'#210f061c',x,y,192,2)
 fill(albedo,'#241a1340',x,y+2,192,6)
 fill(albedo,'#ffffff45',x,y-3,192,3)
 if(k===4||k===3)fill(albedo,'#251d1b39',x,y,1.5,256)
 if(k===8)for(let b=0;b<192;b+=17)fill(albedo,'#1d0d062e',x+b,y,2.5,256)
 const frame=k===0?'#e5d7c2':k===1?'#c8b8ad':'#404244'
 fill(albedo,'#31271fc9',a-4,l-5,wide+8,ht+10)
 fill(albedo,frame,a,l,wide,ht)
 const columns=k===6?1:k===0?3:Math.ceil(wide/57)
 const step=wide/columns
 for(let col=0;col<columns;col++){
 const left=a+col*step+2,top=l+3,ww=step-4,hh=ht-7
 const grad=albedo.createLinearGradient(0,top,0,top+hh)
 grad.addColorStop(0,k===6?'#222328':'#71838d');grad.addColorStop(.5,k===6?'#30302c':'#435864');grad.addColorStop(1,'#282d30')
 fill(albedo,grad,left,top,ww,hh)
 if(k!==6){
 const reflection=rand()*.16
 fill(albedo,'rgba(236,239,255,'+reflection+')',left,top,ww,hh)
 const blind=rand()<.45?rand()*.87:0
 if(blind>0)fill(albedo,'#b0af9b94',left,top,ww,hh*blind)
 if(rand()<.32){
 const power=.19+rand()*.65
 const color=rand()<.19?'#dce6f8':rand()<.7?'#ffd693':'#fff3c7'
 const lit=glow.createLinearGradient(0,top,0,top+hh)
 lit.addColorStop(0,'#665038');lit.addColorStop(.19,color);lit.addColorStop(.61,color);lit.addColorStop(1,'#615649')
 glow.globalAlpha=power
 fill(glow,lit,left,top,ww,hh)
 fill(glow,color,left,top+hh*.23,ww,2.3)
 glow.globalAlpha=1
 if(blind>0)fill(glow,'#291d14ba',left,top,ww,hh*blind)
 if(rand()<.51)fill(glow,'#261c16c2',left+ww*.2,top+hh*.6,ww*.5,hh*.4)
 }
 for(const y0 of k===0?[.25,.52,.75]:[.24]){fill(albedo,frame,left,top+hh*y0,ww,3);fill(glow,'black',left,top+hh*y0,ww,3)}
 }else{
 fill(albedo,'#10151a',left,top,ww,hh*.25)
 if(i%2)fill(glow,'#eed7a0',left+65,top+24,24,3)
 }
 }
 const shade=albedo.createLinearGradient(0,l,0,l+27)
 shade.addColorStop(0,'#161516bd');shade.addColorStop(1,'#15171600');fill(albedo,shade,a,l,wide,27)
 fill(albedo,'#2c1d164b',a-4,l+ht+8,wide+9,6);fill(albedo,'#d8d5c4',a-7,l+ht+3,wide+14,5)
 }
 const mat=new T.MeshLambertMaterial({map:tex(albedo),emissiveMap:tex(glow),emissive:0xffefd8,side:T.DoubleSide})
 for(const t of [mat.map,mat.emissiveMap])t.wrapS=t.wrapT=T.RepeatWrapping
 return mat
}
