import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
const page=await browser.newPage({viewport:{width:1200,height:740}})
page.on('console',m=>console.log(m.type(),m.text().slice(0,950)))
page.on('pageerror',e=>console.log('ERROR',e))
await page.goto(pathToFileURL('../../UC Davis Live.html').href)
const snap=async n=>{await page.waitForTimeout(600);await page.screenshot({path:'/private/tmp/davis-'+n+'.png',timeout:50000});console.log('snap',n)}
await page.waitForSelector('#wait',{state:'detached',timeout:20000})
await snap('real')
const when=async time=>{await page.click('#status');await page.click('[data-time='+time+']');await page.click('#status')}
const go=async name=>{await page.fill('#q',name);await page.keyboard.press('Enter');await page.waitForTimeout(1500)}
await when('day');await snap('realday')
await page.click('#walk');await go('the quad');await snap('realwalk')
await page.click('#fly');await go('arboretum water');await snap('tower')
await when('sunset');await page.click('#home');await page.keyboard.press('h');await snap('gold')
}finally{await browser.close()}
