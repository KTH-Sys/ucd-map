import fs from 'node:fs'
import {build} from 'esbuild'
const result=await build({entryPoints:['main.js'],bundle:true,write:false,minify:true,legalComments:'inline',target:'es2020'})
const font=fs.readFileSync('node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2').toString('base64')
const licenses=['three/LICENSE','@fontsource-variable/dm-sans/LICENSE'].map(k=>fs.readFileSync('node_modules/'+k,'utf8')).join('\n')
fs.writeFileSync('../UC Davis Campus Map.html',fs.readFileSync('index.html','utf8').replace('FONT_HERE',font).replace('AGGIE_PNG',fs.readFileSync('../California-Davis-Aggies-Logo.png').toString('base64')).replace('JS_HERE',()=> '/*'+licenses+'*/\n'+result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')))
