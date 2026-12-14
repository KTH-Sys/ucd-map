import Pbf from 'pbf'
export function positions(bytes,now=Date.now()/1000){
 const read=(t,v,p)=>{if(t===1)v.header=p.readMessage((n,o,b)=>{if(n===3)o.stamp=b.readVarint()},{});if(t===2)v.list.push(p.readMessage(entity,{}))}
 const entity=(t,v,p)=>{if(t===1)v.id=p.readString();if(t===4)p.readMessage(vehicle,v)}
 const vehicle=(t,v,p)=>{
 if(t===1)p.readMessage((n,o,b)=>{if(n===5)o.route=b.readString()},v)
 if(t===2)p.readMessage((n,o,b)=>{if(n===1)o.lat=b.readFloat();if(n===2)o.lng=b.readFloat();if(n===3)o.bearing=b.readFloat()},v)
 if(t===5)v.stamp=p.readVarint()
 }
 const d=new Pbf(bytes).readFields(read,{list:[]})
 if(!d.header?.stamp||Math.abs(now-d.header.stamp)>150)throw Error('Stale feed')
 return d.list.filter(v=>isFinite(v.lat)&&isFinite(v.lng)&&Math.abs(now-(v.stamp||d.header.stamp))<150)
}
