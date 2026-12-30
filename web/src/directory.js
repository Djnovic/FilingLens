// Upstox equity instrument reference files. Never use instrument tokens as prices.
export function directoryRows(list,exchange){
 const keep=exchange==='NSE'?['EQ','BE','BZ','SM','ST','SZ','IT']:['A','B','X','XT','M','MT','T','Z','P','MS','ZP','TS']
 return list.filter(r=>r.segment===exchange+'_EQ'&&keep.includes(r.instrument_type)&&r.trading_symbol&&r.isin?.startsWith('IN')).map(r=>[exchange,r.trading_symbol,r.name||r.short_name||r.trading_symbol,exchange==='BSE'?String(r.exchange_token):'',r.isin,r.instrument_type])
}
export async function fetchBoard(exchange){
 const r=await fetch('https://assets.upstox.com/market-quote/instruments/exchange/'+exchange+'.json.gz',{signal:AbortSignal.timeout(25000)})
 if(!r.ok)throw Error('Instrument file unavailable')
 const buf=new Uint8Array(await r.arrayBuffer())
 const stream=new Response(buf).body
 const body=new Response(buf[0]===31?stream.pipeThrough(new DecompressionStream('gzip')):stream)
 const result=directoryRows(await body.json(),exchange)
 if(result.length<1000)throw Error('Incomplete directory')
 return result
}
let directory=typeof bundledDirectory!=='undefined'&&bundledDirectory.rows.length?bundledDirectory:null,refreshing=null
export async function directoryAPI(){
 if(!directory||Date.now()-directory.time>12*3600000){
  if(!refreshing)refreshing=(async()=>{
   const rows=[]
   for(const exchange of ['NSE','BSE'])rows.push(...await fetchBoard(exchange))
   directory={rows,time:Date.now()}
  })().finally(()=>refreshing=null)
  try{await refreshing}catch{}
 }
 return Response.json(directory||{time:0,rows:[]},{headers:{'Cache-Control':directory?'public, max-age=3600, s-maxage=3600, stale-while-revalidate=43200':'no-store'}})
}
