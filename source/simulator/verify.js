import {chromium} from 'playwright'
import {spawn} from 'node:child_process'
import assert from 'node:assert/strict'
import {positions} from './bus.js'
import Pbf from 'pbf'
const pb=new Pbf(),stamp=Math.round(Date.now()/1000)
pb.writeMessage(1,(_,p)=>p.writeVarintField(3,stamp),{})
pb.writeMessage(2,(_,p)=>p.writeMessage(4,(_,p)=>p.writeMessage(2,(_,p)=>{p.writeFloatField(1,38.54);p.writeFloatField(2,-121.754)},{}),{}),{})
const test=pb.finish()
assert.equal(positions(test).length,1);assert.throws(()=>positions(test,stamp+180))
const server=spawn('/usr/bin/python3',['server.py','--test'])
try{
 const url=await new Promise((resolve,reject)=>{server.stdout.once('data',d=>resolve(d.toString().split(/\s+/)[3]));server.on('error',reject)})
 console.log('testing',url)
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
 const page=await browser.newPage({viewport:{width:1280,height:800}})
 const errors=[]
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,700))})
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(url)
 await page.waitForSelector('#wait',{state:'detached',timeout:30000})
 const snap=async n=>{await page.waitForTimeout(950);await page.screenshot({path:'/private/tmp/davis-'+n+'.png'})}
 await snap('current')
 assert.match(await page.locator('#street').getAttribute('href'),/viewpoint=38/)
 assert.equal(await page.locator('#camera').getAttribute('aria-pressed'),'false')
 assert.equal(await page.locator('#buses').inputValue(),'demo')
 assert.equal(await page.locator('#people').isChecked(),true)
 await page.click('#camera')
 assert.equal(await page.locator('#camera').getAttribute('aria-pressed'),'true')
 await page.keyboard.press('c');await page.click('#hud')
 assert.equal(await page.locator('#loc').isVisible(),false);await page.waitForTimeout(1400);await page.click('#hud')
 
 await page.click('#status');await page.click('[data-time=sunset]');await page.selectOption('#buses','off')
 await page.locator('#busInfo').getByText('Bus layer off').waitFor()
 await page.uncheck('#people')
 await page.selectOption('#buses','clock')
 await page.waitForFunction(()=>!document.querySelector('#source').textContent.includes('Simulated')&&document.querySelector('#source').textContent.length>0)
 await page.check('#people')
 await page.selectOption('#buses','demo')
 await page.waitForFunction(()=>document.querySelector('#source').textContent.includes('Simulated'))
 await page.waitForTimeout(800)
 console.log('environment:',await page.locator('#feed').textContent(),await page.locator('#roads').textContent(),await page.locator('#busInfo').textContent())
 await page.click('#status');await snap('sunset')
 await page.click('#status');await page.click('[data-w=rain]');await page.click('#status')
 await page.click('#walk');await page.fill('#q','the quad');await page.keyboard.press('Enter');await page.waitForTimeout(1200);await snap('rain')
 await page.click('#status');await page.click('[data-time=day]');await page.click('[data-w=clear]');await page.click('#status')
 await snap('walk2')
 await page.click('#fly');await page.click('#home');await page.click('#hud');await snap('flight');await page.click('#hud')
 await page.fill('#q','arboretum water tower');await page.keyboard.press('Enter');await page.waitForTimeout(1550);await snap('newtower')
 await page.click('#bike');await page.click('#cart');await page.keyboard.press('c');await page.keyboard.press('c')
 
 await page.click('#race')
 await page.keyboard.down('Shift');await page.keyboard.down('w')
 try{await page.getByText(/Hoop 2\/8/).waitFor({timeout:28000});console.log('Passed hoop 1')}finally{await page.keyboard.up('w');await page.keyboard.up('Shift')}
 await page.keyboard.press('Escape');await page.setViewportSize({width:390,height:844});await page.click('#home');await snap('small')
 await page.fill('#q','arc');await page.keyboard.press('Enter');await snap('phone-arc')
 await page.fill('#q','arboretum');await page.keyboard.press('Enter');await snap('phone-creek')
 await page.click('#status');await page.uncheck('#people');await page.check('#people');await page.click('#status')
 console.log('Errors',errors);assert.equal(errors.length,0)
 }finally{await browser.close()}
}finally{server.kill()}
