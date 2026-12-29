import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
const src=f=>read('src/'+f,'utf8')
const html=src('index.html').replace('/*APP*/',()=>['model.js','excel.js','ui.js'].map(f=>src(f).replace(/^import .*$/gm,'').replaceAll('export ','')).join('\n;\n'))
const server=src('model.js')+'\n'+src('server.js')+'\nconst html='+JSON.stringify(html)+`
export default {async fetch(req){
 const u=new URL(req.url)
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
