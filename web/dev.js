import './build.js'
import http from 'node:http'
const app=(await import('./dist/server/index.js')).default
http.createServer(async(req,res)=>{
 try{
 const r=await app.fetch(new Request('http://localhost'+req.url))
 res.writeHead(r.status,Object.fromEntries(r.headers))
 res.end(Buffer.from(await r.arrayBuffer()))
 }catch{res.writeHead(500);res.end('Server error')}
}).listen(Number(process.env.PORT||3000),process.env.PORT?'0.0.0.0':'127.0.0.1')
