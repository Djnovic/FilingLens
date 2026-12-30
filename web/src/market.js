const $=id=>document.getElementById(id)
let mode='US',directory=[],csvData=null,page=0,sortCol=-1,direction=1,watchOnly=false,chosen=null,apiKey='',quoteId=0,quote=null,manual=false
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
let watch=new Set()
try{watch=new Set(JSON.parse(localStorage.getItem('lensWatch')||'[]'))}catch{}
const stockId=r=>r[0]+'-'+(r[4]||r[1]||r[2])
const isIndia=()=>data?.currency==='INR'&&!data.bulk
const sign=()=>unit()==='INR'?'₹':unit()==='USD'?'$':unit()+' '
const unit=()=>data?.currency||'USD'
const localLabel=l=>l.replaceAll('$',sign())
const price=n=>n==null?'—':sign()+fmt(n,2)
const stamp=()=>manual?'Manual input':quote?quote.source+' · '+quote.date:data===apple?'Historical close · 26 Sep 2025':'No reference quote'
function market(m){
 $('reader').hidden=true
 $('usa').hidden=true;$('usRecord').hidden=true

 mode=m
 $('india').classList.toggle('active',m==='IN')
 $('us').classList.toggle('active',m==='US')
 $('q').placeholder=m==='IN'?'Search NSE or BSE by company, code or ticker':'Search company, ticker or CIK'
 $('q').maxLength=80
}
let loading
async function directoryReady(){
 if(directory.length)return
 if(!loading)loading=fetch('/directory').then(r=>r.json()).then(d=>{
  if(!d.rows.length)throw Error()
  directory=d.rows
  $('count').textContent=directory.length.toLocaleString('en-IN')+' listings · '+new Set(directory.map(r=>r[4])).size.toLocaleString('en-IN')+' unique ISINs · Upstox directory fetched '+new Date(d.time).toISOString().slice(0,10)
 }).catch(()=>{$('count').textContent='Directory unavailable. You can still import CSV.'}).finally(()=>loading=null)
 await loading
}
function openList(term=''){
 version++;$('status').textContent=''
 market('IN');$('explore').hidden=false;$('filter').value=term;page=0
 if(!directory.length)$('count').textContent='Loading exchange directory…'
 directoryReady().then(showList);$('filter').focus()
}
let shown=[],rules=[],filtered=[]
$('saveScreen').onclick=()=>{
 const header=['Exchange','Symbol','Company','BSE code','ISIN','Group',...(csvData?.headers||[])]
 const rows=filtered.map(({row,v})=>[...row,...(v||[])])
 downloadBook({Listings:[header,...rows]},'screen')
}
for(const key of ['unique','covered'])$(key).onchange=()=>{page=0;showList()}

function showList(){
 const term=keyName($('filter').value),board=$('board').value
 let rows=(csvData?.values||directory.map(row=>({row}))).filter(({row:r,v})=>{
  if($('covered').checked&&!Object.hasOwn(reports,r[4]))return false
  if(watchOnly&&!watch.has(stockId(r)))return false
  if(board==='SME'?!['SM','ST','SZ','M','MT','MS','TS'].includes(r[5]):board&&board!==r[0])return false
  if(term&&!keyName(r.join(' ')).includes(term)&&!keyName(v?.join(' ')).includes(term))return false
  if(v&&!rules.every(([col,op,threshold])=>{
   const n=numberCell(v[col])
   return n!=null&&(op==='≥'?n>=threshold:n<=threshold)
  }))return false
  if(v&&$('cut').value!==''){
   const num=numberCell(v[+$('metric').value])
   if(num==null||($('op').value==='≥'?num<+$('cut').value:num>+$('cut').value))return false
  }
  return true
 })
 if($('unique').checked){
  const best=new Map()
  for(const item of rows){
   const id=item.row[4]||item
   if(!best.has(id)||item.row[0]==='NSE'&&best.get(id).row[0]!=='NSE')best.set(id,item)
  }
  rows=[...best.values()]
 }
 filtered=rows
 $('saveScreen').disabled=!rows.length
 if(csvData&&sortCol>=0)rows.sort((a,b)=>{
  const p=a.v[sortCol],q=b.v[sortCol],x=numberCell(p),y=numberCell(q)
  return direction*(x!=null&&y!=null?x-y:String(p||'').localeCompare(q||'',undefined,{numeric:true}))
 })
 else {
  const rank=r=>!term?0:[r[1],r[3],r[4]].some(s=>keyName(s)===term)?0:keyName(r[1]).startsWith(term)?1:2
  rows.sort((a,b)=>rank(a.row)-rank(b.row)||a.row[1].localeCompare(b.row[1]))
 }
 const max=Math.max(0,Math.ceil(rows.length/25)-1)
 page=Math.min(max,Math.max(0,page));shown=rows.slice(page*25,page*25+25)
 const head=csvData?csvData.headers.map((h,i)=>'<button class="link" data-col="'+i+'">'+esc(h)+(sortCol===i?(direction>0?' ↑':' ↓'):' ↕')+'</button>'):['Company','Exchange','BSE code','ISIN','Group','Report']
 $('list').innerHTML=shown.length?table(['Listing',...head],shown.map(({row:r,v},i)=>[
  '<button class="link" aria-label="Watch '+esc(r[1])+'" data-star="'+i+'">'+(watch.has(stockId(r))?'★':'☆')+'</button> <button class="link" data-open="'+i+'">'+esc(r[1]||r[2])+'</button>',
  ...(v?v.map(esc):[r[2],r[0],r[3]||'—',r[4],r[5]].map(esc).concat(Object.hasOwn(reports,r[4])?'<span class="covered">Built in</span>':'Import'))
 ])):'<p class="notice">No matches in this selection. Check filters or import a CSV.</p>'
 $('page').textContent=rows.length+' results · '+(page+1)+' / '+(max+1)
 $('prev').disabled=!page;$('next').disabled=page===max
 $('list').querySelector('.scroll')?.scrollTo(0,0)
}
function priceInRupees(q){return '₹'+fmt(q.price,2)+' · '+q.source+' · '+q.date}
function quoteText(){
 const p=chosen?chosen[1]:data.symbol
 const currency=chosen?'₹':'$'
 $('priceBar').innerHTML='<b>'+esc(p)+'</b> '+(quote?currency+fmt(quote.price,2)+' · '+esc(quote.source)+' · '+esc(quote.date)+' · may be delayed':'Price unavailable · check market access or use a manual price.')+' <button id="refresh">Refresh price</button>'
 $('refresh').onclick=()=>getPrice(true)
}
async function provider(endpoint,row){
 const ticker=row[1]+(row[0]==='US'?'':':'+row[0])
 const r=await fetch('https://api.twelvedata.com/'+endpoint+'?symbol='+encodeURIComponent(ticker)+'&apikey='+encodeURIComponent(apiKey||'demo'),{referrerPolicy:'no-referrer',cache:'no-store',signal:AbortSignal.timeout(13000)})
 if(!r.ok)throw Error('Provider error')
 return r.json()
}
async function getPrice(force=false){
 if(!chosen&&data.ifrs){$('priceBar').textContent='Enter a price and share count on the same currency and share basis in DCF valuation.';return}
 const id=++quoteId,r=chosen||['US',data.symbol]
 if(r[0]==='CSV'&&quote){$('priceBar').textContent=priceInRupees(quote);return}
 if(r[0]==='CSV'||r[1]==='JSON'||/^\d+$/.test(r[1])&&r[0]==='US'){$('priceBar').textContent='No matched ticker. Enter a price in DCF valuation.';return}
 $('priceBar').textContent='Checking '+r[1]+' price…'
 let result=null
 try{result=readQuote(await provider('quote',r),r[1],r[0])}catch{}
 if(id!==quoteId)return
 if(result){
  quote=result
  if((force||!manual)&&!$('report').hidden){
   manual=false;bridge[3]=result.price
   if(active===2)render()
  }
 }
 quoteText()
 if(!result&&quote&&quote.source!=='Imported CSV')$('priceBar').append(' Refresh failed. Previous price retained.')
}
function newView(){
 $('priceBar').hidden=false;quoteId++;quote=null;manual=false;chosen=null;$('tools').hidden=true;$('report').hidden=false;$('priceBar').textContent='';$('explore').hidden=true
}
function loadUS(d){
 newView();market('US');load(d);if(apiKey&&d!==apple&&d.symbol!=='JSON')getPrice()
}
async function openStock(r,imported=null){
 const selectedRow=csvData?.values.find(item=>item.row===r||r[4]&&item.row[4]===r[4])
 const panel=$('metricsFromCsv')
 panel.innerHTML=''
 if(selectedRow){
  imported??=csvQuote(csvData.headers,selectedRow.v)
  const rows=csvData.headers.map((name,i)=>[esc(name),esc(selectedRow.v[i]||'—')])
  panel.innerHTML='<details open><summary>Imported metrics · '+rows.length+' columns</summary>'+table(['Screener CSV','Imported value'],rows)+'</details>'
 }
 const id=++version
 window.scrollTo(0,0);newView();chosen=r;quote=imported;market('IN');$('report').hidden=true;$('tools').hidden=false
 $('pasteBox').open=false;$('paste').value=''
 $('stock').textContent=r[2]+' · '+r[0]+' '+r[1]
 const code=r[3]||r[1]
 $('external').innerHTML='<button class="link" id="again">← Directory</button>'+(code?link('https://www.screener.in/company/'+encodeURIComponent(code)+'/consolidated/','Screener'):'')
 $('again').onclick=()=>openList($('filter').value)
 const preset=snapshot(r)
 if(preset){$('report').hidden=false;load(preset)}
 $('status').textContent=preset?'':'Looking for annual statements…'
 if(apiKey)getPrice();else if(quote)quoteText()
 if(!preset){
  let d=null
  if(apiKey&&r[0]!=='CSV'){
   try{
    const income=await provider('income_statement',r)
    if(id!==version)return
    if(income?.meta?.currency==='INR')d=fundamentals(r,[income,...await Promise.all(['balance_sheet','cash_flow'].map(k=>provider(k,r).catch(()=>null)))])
   }catch{}
  }
  if(id!==version)return
  if(d){$('report').hidden=false;load(d);$('status').textContent=''}
  else{$('status').textContent='Listing found. '+(apiKey?'No compatible annual INR feed returned.':'Connect a Twelve Data fundamentals plan or paste annual tables below.');$('pasteBox').open=true}
 }
}
$('parseTable').onclick=()=>{
 try{
 const d=pasted(chosen,$('paste').value,$('report').hidden?null:data)
 version++;$('report').hidden=false;load(d);$('paste').value='';$('status').textContent='Annual rows loaded. Paste additional tables to merge by year.'
 }catch(e){$('status').textContent=e.message}
}
$('india').onclick=()=>openList()
$('closeList').onclick=()=>{
 $('explore').hidden=true
 market(chosen||isIndia()?'IN':'US')
}
$('home').onclick=()=>{version++;$('explore').hidden=true;$('status').textContent='';market(chosen||isIndia()?'IN':'US');window.scrollTo(0,0)}
$('print').onclick=()=>window.print()
$('connect').onclick=()=>$('options').hidden=!$('options').hidden
$('apply').onclick=()=>{
 apiKey=$('apiKey').value.trim();$('apiKey').value=''
 $('keyInfo').textContent=apiKey?'Key active for this tab. Search again to retrieve fundamentals.':'Using trial mode.'
 if(chosen&&$('report').hidden)openStock(chosen);else getPrice()
}
$('forget').onclick=()=>{apiKey='';$('apiKey').value='';$('keyInfo').textContent='Key cleared. Using trial mode.'}
$('prev').onclick=()=>{page--;showList()};$('next').onclick=()=>{page++;showList()}
for(const id of ['filter','board','cut','op','metric'])$(id).oninput=()=>{page=0;showList()}
$('starred').onclick=()=>{watchOnly=!watchOnly;$('starred').textContent=watchOnly?'★ Watching':'☆ Watchlist';page=0;showList()}
$('list').onclick=e=>{
 const d=e.target.dataset
 if(d.open!=null){const item=shown[+d.open];openStock(item.row,csvData?csvQuote(csvData.headers,item.v):null)}
 if(d.star!=null){
  const id=stockId(shown[+d.star].row)
  if(watch.has(id))watch.delete(id);else watch.add(id)
  try{localStorage.setItem('lensWatch',JSON.stringify([...watch]))}catch{}
  showList()
 }
 if(d.col!=null){direction=sortCol===+d.col?-direction:1;sortCol=+d.col;page=0;showList()}
}
$('upload').onclick=()=>$('csvFile').click()
$('csvFile').onchange=async e=>{
 const f=e.target.files[0];if(!f)return
 try{
  await directoryReady()
  csvData=importRows(await f.text(),directory);rules=[];ruleTags();watchOnly=false;$('starred').textContent='☆ Watchlist'
  $('rules').hidden=false;$('metric').innerHTML=csvData.headers.map((h,i)=>'<option value="'+i+'">'+esc(h)+'</option>').join('')
  $('filter').value='';$('board').value='';$('cut').value='';page=0;sortCol=-1
  $('help').textContent='Local CSV · '+csvData.values.length+' rows. Click a heading to sort. Unmatched rows remain available.'
  showList()
 }catch(err){$('help').textContent=err.message}
 e.target.value=''
}
$('clearCsv').onclick=()=>{csvData=null;rules=[];ruleTags();$('metricsFromCsv').innerHTML='';page=0;sortCol=-1;$('rules').hidden=true;$('help').textContent='Directory view · import a Screener CSV for financial filters.';showList()}
async function lookupIndia(q){
 const id=++version
 $('status').textContent='Checking Indian listings…'
 await directoryReady()
 if(id!==version)return
 $('status').textContent=''
 const code=q.toUpperCase().trim(),base=code.replace(/\.(NS|BO)$/,'').replace(/^(BSE|NSE):/,'')
 const ex=code.endsWith('.BO')||code.startsWith('BSE:')?'BSE':code.endsWith('.NS')||code.startsWith('NSE:')?'NSE':''
 const match=directory.find(r=>(!ex||r[0]===ex)&&[r[1],r[3],r[4]].includes(base)&&base)
 if(match)return openStock(match)
 const extra=csvData?.values.find(x=>[x.row[1],x.row[3],x.row[4]].includes(base)&&base)
 if(extra)return openStock(extra.row)
 $('board').value=ex;openList(base)
}

function ruleTags(){
 $('filters').innerHTML=rules.map(([i,op,n],idx)=>'<button data-remove="'+idx+'">'+esc(csvData.headers[i])+' '+op+' '+n+' ×</button>').join('')
}
$('addRule').onclick=()=>{
 if(!$('cut').value){$('cut').focus();return}
 rules.push([+$('metric').value,$('op').value,+$('cut').value])
 $('cut').value='';ruleTags();page=0;showList()
}
$('filters').onclick=e=>{
 const i=e.target.dataset.remove
 if(i!=null){rules.splice(+i,1);ruleTags();page=0;showList()}
}
