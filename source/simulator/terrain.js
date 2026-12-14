import * as T from 'three'
export function surroundings(scene,polys,rand,basicPhoto){
 const tiles=new Map()
 for(const poly of polys){
 const verts=poly[0];if(verts.length<8)continue
 const h=3.1+rand()*3.7,pts=[]
 for(let i=0;i<verts.length-2;i+=2)pts.push(new T.Vector2(verts[i]/4,verts[i+1]/4))
 const key=Math.floor(pts[0].x/340)+':'+Math.floor(pts[0].y/340)
 if(!tiles.has(key))tiles.set(key,{p:[],uv:[]})
 const {p,uv}=tiles.get(key)
 function put(a,y){p.push(a.x,y,a.y);uv.push((a.x+2450)/4200,1-(a.y+1900)/4200)}
 for(let f of T.ShapeUtils.triangulateShape(pts,[]))for(let k of f.reverse())put(pts[k],h)
 for(let j=0;j<pts.length;j++){
 const a=pts[j],b=pts[(j+1)%pts.length]
 put(a,h);put(b,h);put(a,0);put(b,h);put(b,0);put(a,0)
 }
 }
 const mat=new T.MeshLambertMaterial({map:basicPhoto,side:T.DoubleSide})
 for(const {p,uv} of tiles.values()){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals()
 const mesh=new T.Mesh(g,mat);mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh)
 }
}
// Root short tufts only in lawns. Recenter the local patch in whole-meter steps.
export function lawn(scene,canvas,path,m,rand){
 const mask=canvas(2100,1700);mask.scale(.5,.5);mask.translate(2450,1500)
 path(mask,m.grass,'white');path(mask,m.pitch,'white')
 for(const k of ['Street','Shared_w/Bike','Ped_Only','water'])path(mask,m[k],'black','black',.7)
 const rgba=mask.getImageData(0,0,2100,1700).data,coverage=new Uint8Array(2100*1700)
 for(let i=0;i<coverage.length;i++)coverage[i]=rgba[i*4]
 let p=[],c=[]
 for(let j=0;j<5;j++){
 const a=rand()*6.28,x=.045*Math.sin(a),z=.045*Math.cos(a),y=.04+rand()*.065
 p.push(x-.006,0,z,x+.006,0,z,x*1.64,y,z*1.64)
 c.push(.23,.27,.19,.28,.32,.22,1.47,1.4,1.13)
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('color',new T.Float32BufferAttribute(c,3));geo.computeVertexNormals()
 const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
 const mesh=new T.InstancedMesh(geo,mat,27000);scene.add(mesh);mesh.receiveShadow=true;mesh.frustumCulled=false
 const dummy=new T.Object3D(),color=new T.Color()
 let last=new T.Vector3(1e4,0,0)
 return pos=>{
 mesh.visible=pos.y<10
 if(!mesh.visible||last.distanceToSquared(pos)<8)return
 last.copy(pos);let n=0
 for(let x=Math.floor(pos.x)-14;x<pos.x+14;x++)for(let z=Math.floor(pos.z)-14;z<pos.z+14;z++){
 if(coverage[Math.floor((x+2450)/2)+Math.floor((z+1500)/2)*2100]<254)continue
 let seed=(x*71343+z*2137+891733771)%2147483647
 function random(){return (seed=seed*16807%2147483647)/2147483647}
 for(let i=0;i<31;i++){
 dummy.position.set(x+random(),0,z+random());dummy.rotation.y=random()*6.283;dummy.scale.setScalar(.58+random()*.71);dummy.updateMatrix()
 mesh.setMatrixAt(n,dummy.matrix);mesh.setColorAt(n++,color.setHSL(.19+random()*.05,.31+random()*.16,.098+random()*.125))
 }
 }
 mesh.count=n;mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
 }
}
