import './build.js'
import {readFileSync} from 'node:fs'
import http from 'node:http'
const app=(await import('./dist/server/index.js')).default
http.createServer(async(req,res)=>{
 try{
  if(['/pdf.min.mjs','/pdf.worker.min.mjs'].includes(req.url)){
   res.writeHead(200,{'Content-Type':'text/javascript'})
   return res.end(readFileSync('dist'+req.url))
  }
 const r=await app.fetch(new Request('http://localhost'+req.url))
 res.writeHead(r.status,Object.fromEntries(r.headers))
 res.end(Buffer.from(await r.arrayBuffer()))
 }catch{res.writeHead(500);res.end('Server error')}
}).listen(Number(process.env.PORT||3000),process.env.PORT?'0.0.0.0':'127.0.0.1')
