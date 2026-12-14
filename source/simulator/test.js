import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
const page=await browser.newPage({viewport:{width:1280,height:800}})
page.on('console',m=>console.log(m.type(),m.text().slice(0,280)))
page.on('pageerror',e=>console.log('ERROR',e))
await page.goto(process.argv[2]||pathToFileURL('../../UC Davis Live.html').href)
const snap=async n=>{await page.waitForTimeout(800);await page.screenshot({path:'/private/tmp/davis-'+n+'.png'})}
await page.waitForSelector('#wait',{state:'detached',timeout:15000})
await snap('live')
console.log('status',await page.locator('#feed').textContent(),await page.locator('#busInfo').textContent())
await page.click('#status');await page.click('[data-time=day]');await page.click('#status')
await snap('day')
await page.click('#walk');await page.fill('#q','the quad');await page.keyboard.press('Enter')
await page.waitForTimeout(1500);await snap('walk')
await page.click('#bike');await page.keyboard.down('w');await page.waitForTimeout(1350);await page.keyboard.up('w');await snap('bike')
await page.click('#cart');await snap('cart')
await page.click('#race');await page.waitForTimeout(2100);await snap('race')
await page.keyboard.press('Escape');await page.setViewportSize({width:393,height:852});await page.click('#home');await snap('mobile')
}finally{await browser.close()}
