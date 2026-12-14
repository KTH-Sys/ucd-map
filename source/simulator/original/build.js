import fs from 'node:fs'
import {build} from 'esbuild'
const code=await build({entryPoints:['game.js'],bundle:true,write:false,minify:true,legalComments:'inline',target:'es2020'})
const font=fs.readFileSync('../node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2').toString('base64')
const licenses=['three/LICENSE','@fontsource-variable/dm-sans/LICENSE'].map(k=>fs.readFileSync('../node_modules/'+k,'utf8')).join('\n')
fs.writeFileSync('../../UC Davis Live.html',fs.readFileSync('index.html','utf8').replace('FONT_HERE',font).replace('JS_HERE',()=> '/*'+licenses+'*/\n'+code.outputFiles[0].text.replace(/<\/script/gi,'<\\/script').replace('PHOTO_HERE',fs.readFileSync('aerial3840.jpg').toString('base64'))))
