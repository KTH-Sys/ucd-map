import fs from 'node:fs';
import {VectorTile} from '@mapbox/vector-tile';
import Pbf from 'pbf';
let data={}
for(let file of fs.readdirSync('.').filter(f=>f.endsWith('.pbf'))){
 const [x,y]=file.split('.')[0].split('-').map(Number);
 let t=new VectorTile(new Pbf(fs.readFileSync(file)));
 for(let k of ['transportation','building','landuse','landcover','water','park']){
 const l=t.layers[k];if(!l)continue;
 for(let i=0;i<l.length;i++){
 let f=l.feature(i).toGeoJSON(x,y,14); (data[k]??=[]).push([f.properties.class,f.geometry])
 }
 }
}
for(let [k,v] of Object.entries(data))console.log(k,v.length,new Set(v.map(f=>f[0])))
fs.writeFileSync('city.json',JSON.stringify(data))
