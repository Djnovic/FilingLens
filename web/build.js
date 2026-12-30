import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
const src=f=>read('src/'+f,'utf8')
const html=src('index.html').replace('<!--READER-->',()=>src('reader.html')).replace('/*THEME*/',()=>src('theme.css')).replace('/*APP*/',()=>['archive.js','model.js','india.js','excel.js','market.js','research.js','us.js','universe.js','trends.js','evidence.js','reader.js','ui.js'].map(f=>src(f).replace(/^import .*$/gm,'').replaceAll('export ','')).join('\n;\n'))
let snapshot={time:0,rows:[]}
try{snapshot=JSON.parse(read('directory.json','utf8'))}catch{}
const assets=Object.fromEntries(['annual','issuers','ifrs'].map(k=>[k,gunzipSync(read('data/'+k+'.gz')).toString()]))
function pdfFiles(dir){
 for(const name of ['pdf.min.mjs','pdf.worker.min.mjs','LICENSE']){
  const file=name==='LICENSE'?'LICENSE':'legacy/build/'+name
  write(dir+'/'+(name==='LICENSE'?'pdfjs-license.txt':name),read('../node_modules/pdfjs-dist/'+file))
 }
}
const server='const bundledDirectory='+JSON.stringify(snapshot)+';\n'+src('directory.js')+'\n'+src('archive.js')+'\n'+src('model.js').replace(/^import .*$/gm,'')+'\n'+src('server.js').replace(/^import .*$/gm,'')+'\nconst html='+JSON.stringify(html)+`
export default {async fetch(req){
 const u=new URL(req.url)
 if(/^\\/(issuers|annual|ifrs)\\.json$/.test(u.pathname))return new Response((await import('node:fs')).readFileSync(new URL('../'+u.pathname.slice(1),import.meta.url)),{headers:{'content-type':'application/json'}})
 if(u.pathname==='/about.html')return new Response(${JSON.stringify(src('about.html').replace('/*THEME*/',()=>src('theme.css')))},{headers:{'content-type':'text/html; charset=utf-8'}})
 if(u.pathname==='/icon.svg')return new Response(${JSON.stringify(src('icon.svg'))},{headers:{'content-type':'image/svg+xml'}})
 if(u.pathname==='/directory')return directoryAPI()
 if(u.pathname==='/api')return api(u.searchParams.get('q')||'')
 if(u.pathname!=='/')return new Response('Not found',{status:404})
 return new Response(html,{headers:{'content-type':'text/html; charset=utf-8'}})
}}`
mkdirSync('dist/server',{recursive:true})
for(const [key,text] of Object.entries(assets))write('dist/'+key+'.json',text)
pdfFiles('dist')
write('dist/icon.svg',src('icon.svg'))
write('dist/server/index.js',server)
if(process.argv.includes('--site')){
 mkdirSync('dist/.openai',{recursive:true})
 write('dist/.openai/hosting.json',read('.openai/hosting.json'))
}

if(process.argv.includes('--vercel')){
 mkdirSync('../public',{recursive:true})
 for(const [key,text] of Object.entries(assets))write('../public/'+key+'.json',text)
 pdfFiles('../public')
 write('../public/about.html',src('about.html').replace('/*THEME*/',()=>src('theme.css')))
 write('../public/icon.svg',src('icon.svg'))
 write('../public/googlef0700b13327aefe7.html','google-site-verification: googlef0700b13327aefe7.html')
 write('../public/robots.txt','User-agent: *\nAllow: /\nSitemap: https://filinglens-xi.vercel.app/sitemap.xml\n')
 write('../public/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://filinglens-xi.vercel.app/</loc></url><url><loc>https://filinglens-xi.vercel.app/about.html</loc></url></urlset>')
 write('../public/index.html',html.replace("fetch('/api?q=", "fetch('/api/filings?q=").replace("fetch('/directory')","fetch('/api/directory')"))
}
