import {lighting} from './scene.js'
import {parts} from './traffic.js'
const $=id=>document.getElementById(id)
let time='live',preset='live',data=null,failed=false
function apply(){
 const live=preset==='live',c=live?data:null,p=parts(),hr=Number(p.hour)
 const show=time==='live'
 $('clock').textContent=show?(hr%12||12)+':'+p.minute+(hr>=12?' PM':' AM'):time[0].toUpperCase()+time.slice(1)
 $('live').textContent=show?(live&&c?'Davis live':'Davis time'):'Preview'
 $('dot').classList.toggle('preview',!show||!c)
 const code=c?.weather_code||0,rain=live?!!(c?.precipitation>0||code>=51):preset==='rain',fog=code===45||code===48
 const cloud=c?c.cloud_cover/100:rain||preset==='clouds'?.94:.08
 const desc=rain?'Rain':fog?'Fog':cloud>.72?'Overcast':cloud>.27?'Partly cloudy':'Clear'
 $('temp').textContent=c?Math.round(c.temperature_2m)+'°F':live?failed?'Offline':'…':desc
 $('desc').textContent=c?desc:live?failed?'Clear fallback':'Weather':'Preview'
 $('weatherIcon').innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="#ffcf6b" stroke-width="1.8" stroke-linecap="round">'+(rain||cloud>.5?'<path d="M5 16a4.5 4.5 0 0 1 0-9 7 7 0 0 1 13 2 3.5 3.5 0 0 1 0 7Z"/>'+(rain?'<path d="m7 18-1 3m6-3-1 3m6-3-1 3"/>':''):time==='night'||show&&(hr<6||hr>17)?'<path d="M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z" fill="#ffda83"/>':'<circle cx="12" cy="12" r="5"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>')+'</svg>'
 $('feed').textContent=data?'Davis · '+Math.round(data.temperature_2m)+'°F · Wind '+Math.round(data.wind_speed_10m)+' mph · Open-Meteo '+data.time.slice(11,16)+' PT':failed?'Weather offline. Using clear skies for Live.':'Checking Davis weather…'
 lighting(time,{cloud,rain,fog,wind:c?.wind_speed_10m||5,windDir:(c?.wind_direction_10m||260)*Math.PI/180})
}
async function fetchWeather(){
 try{
 const r=await fetch(location.protocol==='file:'?'https://api.open-meteo.com/v1/forecast?latitude=38.54&longitude=-121.754&current=temperature_2m,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m,precipitation&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=America%2FLos_Angeles':'/weather',{signal:AbortSignal.timeout(11000)})
 const json=await r.json()
 if(!Number.isFinite(json.current?.temperature_2m)||Math.abs(Date.now()-(Date.parse(json.current.time+'Z')-json.utc_offset_seconds*1000))>3600000)throw Error()
 data=json.current;failed=false
 }catch{data=null;failed=true}
 apply()
}
for(const el of document.querySelectorAll('#times button,#weather button'))el.onclick=()=>{
 if(el.dataset.time)time=el.dataset.time;else preset=el.dataset.w
 for(const sib of el.parentElement.children)sib.classList.toggle('on',sib===el)
 apply()
}
apply();fetchWeather();setInterval(fetchWeather,900000);setInterval(apply,10000)
