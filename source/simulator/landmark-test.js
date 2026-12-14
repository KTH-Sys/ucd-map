import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
const page=await browser.newPage({viewport:{width:1200,height:740}})
page.on('console',m=>console.log(m.type(),m.text().slice(0,950)))
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('Failed to load resource'))errors.push(m.text().slice(0,220))})
await page.goto(pathToFileURL('../../UC Davis Live.html').href)
const snap=async n=>{await page.waitForTimeout(600);await page.screenshot({path:'/private/tmp/davis-'+n+'.png',timeout:50000});console.log('snap',n)}
await page.waitForSelector('#wait',{state:'detached',timeout:20000})
const when=async time=>{await page.click('#status');await page.click('[data-time='+time+']');await page.click('#status')}
const go=async name=>{await page.fill('#q',name);await page.keyboard.press('Enter');await page.waitForTimeout(1500)}
await when(process.env.LIGHT||'day')
await snap('siloDay')
const check=async expected=>{
 const a=page.locator('#street')
 const url=new URL(await a.getAttribute('href'))
 assert.equal(url.searchParams.get('map_action'),'pano')
 assert.ok(url.searchParams.get('viewpoint').startsWith('38.'))
 assert.ok(Number(url.searchParams.get('fov'))>15)
 assert.equal(await page.locator('#here').innerText(),expected)
 assert.ok(await page.locator('#photos').isVisible())
}
for(const place of process.argv.slice(2)){
 if(place==='camera'){await page.click('#camera');continue}
 if(place==='night'||place==='day'){await when(place);continue}
 await go(place);await snap(place.replace(/[^a-zA-Z]/g,''))
 if(place==='Mondavi Footbridge'){
  const z=()=> (38.54-Number(new URL(document.querySelector('#street').href).searchParams.get('viewpoint').split(',')[0]))*111000
  const start=await page.evaluate(z)
  assert.ok(Math.abs(start-573.65)<.2,'Spawn on the bridge deck')
  await page.keyboard.down('Shift');await page.keyboard.down('w')
  try{
   await page.waitForFunction(()=> (38.54-Number(new URL(document.querySelector('#street').href).searchParams.get('viewpoint').split(',')[0]))*111000>581.65,null,{timeout:30000})
   console.log('Walked across Mondavi Footbridge to the south bank')
  }finally{await page.keyboard.up('w');await page.keyboard.up('Shift')}
 }
 if(['Bookhead','Shields Library','The Silo','Kemper Hall','Dutton Hall'].includes(place))await check(place)
}
assert.deepEqual(errors,[])
console.log('Landmarks passed')
}finally{await browser.close()}
