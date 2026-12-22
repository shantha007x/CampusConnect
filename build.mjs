import fs from 'node:fs'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
execFileSync('node',['node_modules/vite/bin/vite.js','build','--outDir','.build','--emptyOutDir'],{stdio:'inherit'})
const files={}
for(const f of fs.readdirSync('.build',{recursive:true})){
const src='.build/'+f
if(!fs.statSync(src).isFile()||f==='sw.js')continue
const type={'.js':'text/javascript','.html':'text/html','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.png':'image/png','.webmanifest':'application/manifest+json','.txt':'text/plain'}[path.extname(f)]
if(type)files['/'+f]=[type,fs.readFileSync(src).toString('base64')]
}
fs.rmSync('dist',{force:true,recursive:true})
fs.mkdirSync('dist/server',{recursive:true})
fs.mkdirSync('dist/.openai',{recursive:true})
fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json')
fs.writeFileSync('dist/server/index.js',fs.readFileSync('worker.mjs','utf8')+'\nconst assets='+JSON.stringify(files)+'\n'+fs.readFileSync('handler.js','utf8'))
