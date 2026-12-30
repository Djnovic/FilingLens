// Rebuild from a directory of SEC Companyfacts files named TICKER.json.
import fs from 'node:fs'
import {parse} from './src/model.js'
const dir=process.argv[2],pool=[],out={}
function index(s){
 if(!pool.includes(s))pool.push(s)
 return pool.indexOf(s)
}
for(const file of fs.readdirSync(dir).filter(f=>/^[A-Z]+\.json$/.test(f)).sort()){
 const raw=JSON.parse(fs.readFileSync(dir+'/'+file))
 const d=parse(raw,file.slice(0,-5))
 if(!Number.isSafeInteger(+raw.cik)||!d.years.at(-1).v[0])throw Error(file)
 const years=d.years.map(y=>[y.end,y.sources.map(s=>s?[s.val,index(s.url),index(s.tag),index(s.filed),index(s.form)]:null)])
 out[d.symbol]=[+raw.cik,d.name,d.shares,years]
 console.log(d.symbol,years.at(-1)[0],d.years.at(-1).v.slice(0,4))
}
if(!out.MSFT)throw Error('Missing reference issuer')
fs.writeFileSync(new URL('./src/archive.js',import.meta.url),'export const archive='+JSON.stringify({pool,out}).replaceAll('<','\\u003c')+'\n')
