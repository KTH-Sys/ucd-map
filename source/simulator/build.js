import fs from 'node:fs'
import {build} from 'esbuild'
const code=await build({entryPoints:['game.js'],loader:{".glb":"binary"},bundle:true,write:false,minify:true,legalComments:'inline',target:'es2020'})
const font=fs.readFileSync('../node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2').toString('base64')
const licenses=['three/LICENSE','@fontsource-variable/dm-sans/LICENSE'].map(k=>fs.readFileSync('../node_modules/'+k,'utf8')).join('\n')
const assets={}
for(const name of fs.readdirSync('pack').filter(f=>f.endsWith('.jpg')))assets[name.slice(0,-4)]=fs.readFileSync('pack/'+name).toString('base64')
fs.writeFileSync('../../UC Davis Live.html',fs.readFileSync('index.html','utf8').replace('FONT_HERE',font).replace('AGGIE_PNG',fs.readFileSync('../../California-Davis-Aggies-Logo.png').toString('base64')).replace('JS_HERE',()=> '/*'+licenses+'*/\n'+code.outputFiles[0].text.replace(/<\/script/gi,'<\\/script').replace('"BUNDLE_HERE"',()=>JSON.stringify(assets)).replace('PHOTO_HERE',fs.readFileSync('aerial3840.jpg').toString('base64'))))
