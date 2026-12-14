import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
let page=await browser.newPage({viewport:{width:1440,height:900}})
page.on('console',m=>console.log(m.type(),m.text().slice(0,190)))
page.on('pageerror',e=>console.error(e))
await page.goto(pathToFileURL('../UC Davis Campus Map.html').href)
await page.waitForTimeout(1100)
console.log(await page.locator('.pin:visible').allTextContents())
await page.screenshot({path:'/private/tmp/davis-screen.png'})
if(process.argv[2]){
await page.fill('#search','shields')
await page.keyboard.press('Enter')
await page.waitForTimeout(1100)
console.log(await page.locator('#detail').innerText())
await page.screenshot({path:'/private/tmp/davis-zoom.png'})
await page.click('#home');await page.waitForTimeout(850);await page.click('#flat');await page.waitForTimeout(700)
await page.screenshot({path:'/private/tmp/davis-2d.png'})
await page.setViewportSize({width:390,height:844});await page.reload();await page.waitForTimeout(1000)
await page.screenshot({path:'/private/tmp/davis-phone.png'})
}
}finally{await browser.close()}
