import {parse,archived} from './model.js'
const cache=new Map()
let next=0
async function sec(url){
 const now=Date.now()
 const slot=Math.max(now,next)
 if(slot-now>1500)throw Error("Busy")
 next=slot+250
 if(slot>now)await new Promise(r=>setTimeout(r,slot-now))
 const res=await fetch(url,{headers:{'User-Agent':'FilingLens/1.0 (+https://github.com/Djnovic/FilingLens/issues)','Accept':'application/json'},signal:AbortSignal.timeout(18000)})
 if(!res.ok)throw Error('SEC response '+res.status)
 return res.json()
}
let tickers,expires=0
export async function api(input){
 const s=input.trim().toUpperCase().replaceAll('.','-')
 if(!/^[A-Z0-9-]{1,10}$/.test(s))return Response.json({error:'Enter a ticker or numeric CIK.'},{status:400})
 if(cache.get(s)?.expires>Date.now())return Response.json(cache.get(s).data)
 const backup=archived(s)
 let cik=/^\d+$/.test(s)?Number(s):({AAPL:320193,MSFT:789019,GOOG:1652044,GOOGL:1652044,NVDA:1045810,AMZN:1018724,META:1326801,TSLA:1318605})[s]
 try{
  if(!cik&&backup)cik=backup.cik
  if(!cik){
   if(!tickers||Date.now()>expires){
    tickers=new Map(Object.values(await sec('https://www.sec.gov/files/company_tickers.json')).map(c=>[c.ticker,c.cik_str]))
    expires=Date.now()+86400000
   }
   cik=tickers.get(s)
   if(!cik)return Response.json({error:'Ticker not found. Try the SEC CIK.'},{status:404})
  }
  const data=parse(await sec('https://data.sec.gov/api/xbrl/companyfacts/CIK'+String(cik).padStart(10,'0')+'.json'),s)
  if(cache.size>=32)cache.delete(cache.keys().next().value)
  cache.set(s,{data,expires:Date.now()+3600000})
  return Response.json(data)
 }catch(e){
  if(backup)return Response.json(backup,{headers:{'Cache-Control':'public, max-age=300, s-maxage=900'}})
  return Response.json({error:e.message.startsWith('No supported')||e.message.startsWith('Use an SEC')?e.message:'SEC feed unavailable. Try importing Companyfacts JSON.',cik},{status:502})
 }
}
