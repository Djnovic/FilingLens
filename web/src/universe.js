let universe=[],ifrsPack,packUS,taskUS,usPage=0,usRows=[],usOrder=0,usDir=1
let stars=new Set()
try{stars=new Set(JSON.parse(localStorage.getItem('lensUS')||'[]'))}catch{}
function usReady(){
 if(!taskUS)taskUS=Promise.all(['issuers','annual','ifrs'].map(async key=>{
  const r=await fetch('/'+key+'.json')
  if(!r.ok)throw Error('Data unavailable')
  return r.json()
 })).then(([rows,pack,supp])=>{
  ifrsPack=supp
  const ccys=[...new Set(Object.values(supp[1]).map(x=>x[4]))].sort()
  $('reportUnit').innerHTML='<option value="">All currencies</option>'+ccys.map(c=>'<option>'+esc(c)+'</option>').join('')

  packUS=pack
  universe=rows.map(r=>{
   const d=Object.hasOwn(archive.out,r[2])||r[2]==='GOOG'?archived(r[2]):null,y=d?.years.at(-1)
   const record=pack[1][r[0]]||supp[1][r[0]]
   const fields=stats(record)
   if(y&&d.cik===r[0]&&(!fields[0]||y.end>=fields[0]))return [...r,y.end,y.v[0],y.v[3],y.v[0]>0?y.v[18]:null,y.v[15],'USD']
   return record?[...r,...fields,record[4]||'USD']:r
  })
  $('usInfo').textContent=fmt(rows.length,0)+' tickers  ·  '+fmt(new Set(rows.map(r=>r[0])).size,0)+' registrants  ·  '+fmt(Object.keys(pack[1]).length+Object.keys(supp[1]).length,0)+' with selected annual figures'
 }).catch(()=>{taskUS=null;$('usInfo').textContent='Directory unavailable. Select US stocks to retry or import SEC JSON.'})
 return taskUS
}
function showUS(term=''){
 version++;market('US');$('explore').hidden=true;$('usa').hidden=false
 if(term){$('reportUnit').value='';$('scopeUS').value='';$('exchangeUS').value='';$('minSales').value='';$('minMargin').value='';$('positiveCash').checked=false;$('singleUS').checked=false}
 $('status').textContent='';$('findUS').value=term;usPage=0
 $('findUS').focus();usReady().then(drawUS)
}
function drawUS(){
 const term=$('findUS').value.trim().toUpperCase(),board=$('exchangeUS').value,scope=$('scopeUS').value
 const filter=$('minSales').value,margin=$('minMargin').value,positive=$('positiveCash').checked
 const curr=$('reportUnit').value
 const seen=new Set()
 usRows=universe.filter(r=>{
  if(curr&&r[9]!==curr)return false
  if(board&&r[3]!==board||scope==='star'&&!stars.has(r[2])||scope==='annual'&&!r[4])return false
  if(positive&&!(r[8]>0)||margin!==''&&(r[7]==null||r[7]*100<+margin))return false
  if(filter!==''&&(r[9] !== (curr||'USD')||r[5]==null||r[5]<+filter))return false
  if(term&&!r[2].includes(term)&&!r[1].toUpperCase().includes(term)&&!String(r[0]).includes(term.replace(/^0+(?=\d)/,'')))return false
  if($('singleUS').checked&&seen.has(r[0]))return false
  seen.add(r[0]);return true
 })
 const rank=r=>!term?0:r[2]===term?0:r[2].startsWith(term)?1:2
 usRows.sort((a,b)=>{
  const x=a[usOrder],y=b[usOrder]
  const group=[5,6,8].includes(usOrder)?(a[9]||'ZZZ').localeCompare(b[9]||'ZZZ'):0
  return rank(a)-rank(b)||group||(x==null||y==null?(x==null)-(y==null):usDir*(typeof x==='number'?x-y:x.localeCompare(y)))
 })
 const pages=Math.max(1,Math.ceil(usRows.length/30))
 usPage=Math.min(usPage,pages-1)
 const cols=['Ticker','Issuer','Market','FY end','Currency','Sales M','Profit M','Net margin','FCF M']
 const order=[2,1,3,4,9,5,6,7,8]
 const header=cols.map((s,i)=>'<button class="link" data-us-sort="'+order[i]+'">'+s+(order[i]===usOrder?(usDir===1?' ↑':' ↓'):'')+'</button>')
 const slice=usRows.slice(usPage*30,usPage*30+30)
 $('usTable').innerHTML=usRows.length?table(header,slice.map((r,i)=>[
 '<button class="link" data-star-us="'+i+'" aria-label="Watch '+esc(r[2])+'" aria-pressed="'+stars.has(r[2])+'">'+(stars.has(r[2])?'★':'☆')+'</button> <button class="link" data-open-us="'+i+'">'+esc(r[2])+'</button>',
 '<button class="link issuer" data-open-us="'+i+'">'+esc(r[1])+'</button>',esc(r[3]||'—'),r[4]||'EDGAR',r[9]||'—',fmt(r[5]),fmt(r[6]),pct(r[7]),fmt(r[8])
 ])):'<p class="notice">No matches. Try another ticker or clear the filters.</p>'
 $('usPage').textContent=fmt(usRows.length,0)+' results · '+(usPage+1)+' / '+pages
 $('usPrev').disabled=!usPage;$('usNext').disabled=usPage+1===pages;$('usExport').disabled=!usRows.length
}
function selectUS(r){
 const snap=archived(r[2])
 const d=snap&&snap.cik===r[0]&&snap.years.at(-1).end===r[4]?snap:annualReport(r,packUS)||annualReport(r,ifrsPack)
 if(d){openReport(d);$('usa').hidden=true;if(apiKey&&!d.ifrs)getPrice();return}
 const [cik,name,ticker]=r
 $('usRecord').innerHTML='<strong>'+esc(ticker)+' · '+esc(name)+'</strong><p>No annual snapshot available. '+link('https://www.sec.gov/edgar/browse/?CIK='+cik,'Browse all SEC filings')+' · '+link('https://data.sec.gov/api/xbrl/companyfacts/CIK'+String(cik).padStart(10,'0')+'.json','Companyfacts JSON')+'</p><button id="liveUS">Try live EDGAR</button>'
 $('usRecord').hidden=false
 $('liveUS').onclick=()=>{$('q').value=ticker;searchLive(ticker)}
 $('usRecord').scrollIntoView({block:'nearest'})
}
$('usTable').onclick=e=>{
 const b=e.target.closest('button')
 if(!b)return
 const {usSort,starUs,openUs}=b.dataset
 if(usSort!=null){usDir=usOrder===+usSort?-usDir:+usSort>=4?-1:1;usOrder=+usSort;usPage=0;drawUS()}
 if(starUs!=null){
  const key=usRows[usPage*30+ +starUs][2]
  if(stars.has(key))stars.delete(key);else stars.add(key)
  try{localStorage.setItem('lensUS',JSON.stringify([...stars]))}catch{}
  drawUS()
 }
 if(openUs!=null)selectUS(usRows[usPage*30+ +openUs])
}
for(const id of ['reportUnit','findUS','scopeUS','exchangeUS','singleUS','minSales','positiveCash','minMargin'])$(id).oninput=()=>{const unitLabel=$('reportUnit').value||'USD';$('minSales').placeholder='Min sales · '+unitLabel+' M';$('minSales').setAttribute('aria-label',$('minSales').placeholder);usPage=0;$('usRecord').hidden=true;drawUS()}
$('usPrev').onclick=()=>{usPage--;drawUS()}
$('usNext').onclick=()=>{usPage++;drawUS()}
$('usExport').onclick=()=>downloadBook({US:[['CIK','Issuer','Ticker','Exchange','Period end','Currency','Sales M','Net income M','Net margin %','FCF M','EDGAR'],...usRows.map(r=>[String(r[0]),...r.slice(1,4),r[4],r[9],r[5],r[6],r[7]==null?null:r[7]*100,r[8],'https://www.sec.gov/edgar/browse/?CIK='+r[0]])]},'US')
$('us').onclick=()=>showUS()
$('usClose').onclick=()=>{$('usa').hidden=true;market(chosen||isIndia()?'IN':'US');$('status').textContent=''}
$('search').onsubmit=async e=>{
 e.preventDefault()
 const q=$('q').value.trim().toUpperCase()
 if(!q)return
 if(/^(NSE|BSE):|\.(NS|BO)$/i.test(q)||mode==='IN'&&!q.startsWith('US:'))return lookupIndia(q)
 const id=++version
 const code=q.replace(/^US:/,'').replaceAll('.','-')
 await usReady()
 if(id!==version)return
 const row=universe.find(r=>r[2]===code||r[0]===Number(code))
 if(row){
  if(!row[4])showUS(row[2])
  selectUS(row);return
 }
 if(universe.length&&!/^\d+$/.test(code))return showUS(q)
 searchLive(code)
}
$('theme').onclick=()=>{
 const theme=document.documentElement.dataset.theme==='light'?'dark':'light'
 document.documentElement.dataset.theme=theme
 try{localStorage.setItem('lensTheme',theme)}catch{}
}
document.addEventListener('keydown',e=>{
 if(e.key==='/'&&!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)){e.preventDefault();$('q').focus();$('q').select()}
 if(e.key==='Escape'){if(!$('usa').hidden)$('usClose').click();if(!$('explore').hidden)$('closeList').click()}
})
