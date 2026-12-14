// node photoreal-test.js [html path] [screenshot prefix]
// Aerial screenshots for comparing LiDAR heights, plus the Google imagery controls with no key and an invalid key.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
const file=process.argv[2]||'../../UC Davis Live.html',prefix=process.argv[3]||'/private/tmp/davis-real'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
const page=await browser.newPage({viewport:{width:1200,height:740}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|403|400|API key|refused/i.test(m.text()))errors.push(m.text().slice(0,220))})
await page.goto(pathToFileURL(file).href)
await page.waitForSelector('#wait',{state:'detached',timeout:30000})
await page.click('#status');await page.click('[data-time=day]');await page.click('#status')
const snap=async n=>{await page.waitForTimeout(900);await page.screenshot({path:prefix+'-'+n+'.png',timeout:50000});console.log('snap',n)}
await page.click('#home');await snap('home')
for(const place of ['Bainer Hall','Tupper Hall','Memorial Union','Briggs Hall']){
 await page.fill('#q',place);await page.keyboard.press('Enter');await page.waitForTimeout(1200)
 await page.keyboard.press('1');await page.keyboard.down('e');await page.waitForTimeout(1600);await page.keyboard.up('e')
 await page.keyboard.down('s');await page.waitForTimeout(900);await page.keyboard.up('s')
 await snap('fly-'+place.replace(/\W/g,''))
}
if(await page.locator('#photoreal').count()){
 await page.keyboard.press('p')
 assert.equal(await page.locator('#photoreal').isChecked(),false,'Photoreal stays off without a key')
 assert.equal(await page.locator('#settings').isHidden(),false,'Settings open to ask for a key')
 await page.keyboard.press('Escape')
 await page.keyboard.press('v')
 assert.equal(await page.locator('#sv').isHidden(),true,'Street View panel needs a key')
 await page.keyboard.press('Escape')
 await page.click('#status');await page.fill('#gkey','invalid-test-key');await page.locator('#gkey').press('Tab');await page.click('#status')
 assert.equal(await page.evaluate(()=>localStorage.getItem('ucd-live-google-key')),'invalid-test-key')
 await page.keyboard.press('v');await page.waitForTimeout(800)
 assert.equal(await page.locator('#sv').isHidden(),false,'Street View panel opens with a key')
 const src=await page.locator('#svframe').getAttribute('src')
 assert.match(src,/maps\/embed\/v1\/streetview\?key=invalid-test-key&location=38\.\d+,-121\.\d+&heading=\d+/)
 console.log('street view src',src.replace('invalid-test-key','KEY'))
 await page.keyboard.press('v')
 await page.keyboard.press('p');await page.waitForTimeout(6000)
 const state=await page.evaluate(()=>({checked:document.getElementById('photoreal').checked,notice:document.getElementById('notice').textContent}))
 console.log('invalid key photoreal state',state)
 assert.equal(state.checked,false,'An invalid key turns photoreal back off')
 await snap('invalid-key')
 await page.evaluate(()=>localStorage.removeItem('ucd-live-google-key'))
}
assert.deepEqual(errors,[])
console.log('Photoreal checks passed')
}finally{await browser.close()}
