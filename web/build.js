import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
const src=f=>read('src/'+f,'utf8')
const html=src('index.html').replace('/*APP*/',()=>['archive.js','model.js','india.js','excel.js','market.js','research.js','ui.js'].map(f=>src(f).replace(/^import .*$/gm,'').replaceAll('export ','')).join('\n;\n'))
let snapshot={time:0,rows:[]}
try{snapshot=JSON.parse(read('directory.json','utf8'))}catch{}
const server='const bundledDirectory='+JSON.stringify(snapshot)+';\n'+src('directory.js')+'\n'+src('archive.js')+'\n'+src('model.js').replace(/^import .*$/gm,'')+'\n'+src('server.js').replace(/^import .*$/gm,'')+'\nconst html='+JSON.stringify(html)+`
export default {async fetch(req){
 const u=new URL(req.url)
 if(u.pathname==='/directory')return directoryAPI()
 if(u.pathname==='/api')return api(u.searchParams.get('q')||'')
 if(u.pathname!=='/')return new Response('Not found',{status:404})
 return new Response(html,{headers:{'content-type':'text/html; charset=utf-8'}})
}}`
mkdirSync('dist/server',{recursive:true})
write('dist/server/index.js',server)
if(process.argv.includes('--site')){
 mkdirSync('dist/.openai',{recursive:true})
 write('dist/.openai/hosting.json',read('.openai/hosting.json'))
}

if(process.argv.includes('--vercel')){
 mkdirSync('../public',{recursive:true})
 write('../public/index.html',html.replace("fetch('/api?q=", "fetch('/api/filings?q=").replace("fetch('/directory')","fetch('/api/directory')"))
}
