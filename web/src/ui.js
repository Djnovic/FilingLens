const fmt=(n,d=1)=>n==null?'—':n.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d})
const money=n=>n==null?'—':(n<0?'−':'')+sign()+(Math.abs(n)>=1000?fmt(Math.abs(n)/1000)+'B':fmt(Math.abs(n))+'M')
const pct=x=>x==null?'—':fmt(100*x)+'%'
const pair=(l,r)=>'<div class="flex between pair"><span>'+l+'</span><b>'+r+'</b></div>'
const table=(head,rows)=>'<div class="scroll"><table><thead><tr>'+head.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
const link=(url,label)=>url?'<a target="_blank" rel="noopener" href="'+url+'">'+label+' ↗</a>':'—'
const tabs=['Overview','Statements','DCF valuation','Sources','Compare','What changed']
let data,years,last,a,active=0,metric=0,version=0
function load(d){
 data=d;years=d.years;last=years.at(-1).v;resetCases();active=0;metric=0
 $('company').textContent=d.name;$('symbol').textContent=d.symbol
 $('meta').textContent=d.origin+'   ·   '+years[0].end+' — '+years.at(-1).end+'   ·   '+unit()
 render()
}
function statements(k,idx){
 return table([unit()+' millions',...years.map(y=>y.end)],idx.map(i=>[names[i],...years.map(y=>{
  const n=y.v[i]
  return n==null?'—':i===19?fmt(n,2)+'×':i>=16?pct(n):fmt(n,2)
 })]))
}
function spark(v){
 if(v.some(n=>n==null)||v.length<2)return ''
 const min=Math.min(...v),range=Math.max(...v)-min||1
 return '<svg viewBox="0 0 90 32" aria-hidden="true"><polyline stroke="#954b62" stroke-width="2" fill="none" points="'+v.map((x,i)=>(i*87/(v.length-1)+1)+','+(28-(x-min)*24/range)).join(' ')+'"/></svg>'
}
function overview(){
 const cards=[0,2,3,15].map(i=>{
  const n=last[i],old=years.at(-2)?.v[i],diff=n==null||!(old>0)?null:(n-old)/Math.abs(old)
  return '<button data-m="'+i+'" class="metric '+(i===metric?'chosen':'')+'"><small>'+names[i]+'</small><strong>'+money(n)+'</strong>'+(diff==null?'<small>No comparison</small>':'<span class="'+(diff>=0?'up':'down')+'">'+(diff>=0?'↗ +':'↘ ')+pct(diff)+'</span> <small>vs prior</small>')+spark(years.map(y=>y.v[i]))+'</button>'
 }).join('')
 return '<div class="metrics">'+cards+'</div><div class="split">'+trendView()+ratiosView()+'</div><section class="panel"><div class="flex between"><h2>Financial highlights</h2><button class="link" data-tab="1">All statements →</button></div>'+statements(0,[0,1,2,3,6,11,15])+'</section>'
}
let cases,bridge,selected
const usd=n=>n==null?'—':sign()+fmt(n,2)
function resetCases(){
 selected=1;cases=scenarios(assumptions(last));a=cases[selected];bridge=data.inputs?[...data.inputs]:bridgeDefaults(data);manual=false;if(quote)bridge[3]=quote.price
}
function cards(){
 return cases.map((inputs,i)=>{
  const c=compare(last[0],inputs,bridge)
  return '<button data-case="'+i+'" aria-pressed="'+(i===selected)+'"><span class="eyebrow">'+caseNames[i]+'</span><strong>'+usd(c.perShare)+'</strong>'+(c.change==null?'<small>Awaiting inputs</small>':'<span class="'+(c.change<0?'down':'up')+'">'+(c.change>0?'+':'')+pct(c.change)+'</span>')+'</button>'
 }).join('')
}
function bridgeForm(){
 return '<div class="flex between"><h2>Value per share</h2><small>Illustrative '+unit()+' scenarios · choose a case to edit</small></div><div class="cases" id="cases">'+cards()+'</div><section class="panel"><h2>Equity bridge</h2><small>Shared across all three cases. Enter the quote and balance sheet amounts on a consistent share basis.</small><div class="inputs bridge">'+bridgeLabels.map((l,i)=>'<label>'+localLabel(l)+'<input type="number" min="0" step="any" data-b="'+i+'" value="'+(bridge[i]??'')+'"></label>').join('')+'</div><div id="basis" class="muted"></div><details><summary>How are these values calculated?</summary><p>Equity = enterprise value + excess cash and investments − debt and other senior claims. Divide by shares outstanding. Percentage change = value per share / reference price − 1. Negative equity is flagged without a per-share estimate. Automatic quotes can be overridden.</p><p>Relative to the initial base assumptions, bull adds 2 percentage points to growth and EBIT margin, cuts WACC by 1 point and adds 0.5 points to perpetual growth. Bear reverses these moves. Each case can then be edited independently.</p>'+(data===apple?'<p>Apple FY2025 defaults in millions. Cash 35,934 plus securities 18,763 and 77,723. Commercial paper 7,979 plus term debt 12,350 and 78,328. Period-end shares 14,773.26 million. '+link(links[2],'Apple 10-K')+' · '+link('https://www.sec.gov/Archives/edgar/data/320193/000130817926000008/aapl_courtesy-pdf.pdf','Historical close in proxy')+'</p>':data.ifrs?'<p>Use the filing currency throughout. Match the share count to the instrument being valued and check depositary receipt ratios.</p>':data.appleBridge?'<p>Apple FY2026 in USD millions. Cash 36,305 plus current and noncurrent marketable securities 20,417 and 80,213. Commercial paper 1,997 plus current and noncurrent term debt 9,906 and 68,208. Shares at year end 14,532.259 million. '+link(years.at(-1).sources[0].url,'SEC filing')+'</p>':isIndia()?'<p>'+esc(data.note)+'</p>':'<p>Check the latest 10-K for debt and other claims. Cash defaults to cash and equivalents alone. Shares use CommonStockSharesOutstanding if available. Add investments only when appropriate.</p>')+'</details></section>'
}

function dcf(){
 return bridgeForm()+'<div class="split"><section class="panel"><div class="flex between"><h2>'+caseNames[selected]+' · Five-year assumptions</h2><button class="link" id="reset">Reset all cases</button></div><div class="inputs">'+labels.map((l,i)=>'<label>'+l+' (%)<input type="number" step="any" value="'+(a[i]??'')+'" data-a="'+i+'"></label>').join('')+'</div><small>Illustrative inputs. Only the default EBIT margin comes from the latest year. Net reinvestment includes capex less depreciation plus changes in operating working capital.</small></section><section class="panel valuation" id="ev"></section></div><div id="projections"></div>'
}
function project(){
 const v=value(last[0],a),c=compare(last[0],a,bridge)
 $('cases').innerHTML=cards()
 $('basis').textContent=stamp()+'. '+(c.equity==null&&v?'Enter non-negative cash and debt.':c.equity<0?'Negative equity. Check debt and assumptions.':c.perShare==null&&v?'Enter positive share count.':c.change==null&&v?'Enter a positive comparison price.':'Verify amounts before use.')
 $('ev').innerHTML='<small>Enterprise value · '+unit()+'</small><div class="big">'+money(v?.ev)+'</div>'+(v?pair('PV of cash flows',money(v.pv))+pair('PV of terminal value',money(v.tv))+pair('Terminal share',pct(v.tv/v.ev))+pair('Equity value',money(c.equity))+pair('Per share',usd(c.perShare))+pair('Upside / downside',pct(c.change)):'Enter valid assumptions with WACC above terminal growth, positive revenue and positive forecast cash flow.')
 $('projections').innerHTML=reversePanel()+(v?'<section class="panel"><h2>Cash flow forecast</h2>'+table([unit()+' millions','Year 1','Year 2','Year 3','Year 4','Year 5'],['Revenue','After-tax EBIT','Unlevered FCF','Present value'].map((n,i)=>[n,...v.years.map(y=>fmt(y[i]))]))+'</section><section class="panel"><h2>Enterprise value sensitivity</h2><small>Rows vary WACC. Columns vary perpetual growth. Invalid combinations are blank.</small>'+table(['WACC / growth',...offsets.map(o=>fmt(a[5]+o,2)+'%')],grid(last[0],a).map((row,i)=>[fmt(a[4]+offsets[i],2)+'%',...row.map((v,j)=>i===2&&j===2?'<mark>'+money(v)+'</mark>':money(v))]))+'</section><details><summary>Model method</summary><p>Sales grow at a constant rate. After-tax EBIT equals sales × EBIT margin × (1 − tax rate). Subtract net reinvestment to get unlevered free cash flow. Discount each year at WACC and add the present value of year 5 cash flow × (1 + terminal growth) / (WACC − terminal growth). This estimates enterprise value before the debt and cash bridge. Historical FCF uses operating cash flow less capex.</p></details>':'')
}
function sources(){
 const live=data.ifrs?'<div class="sourceActions">'+link('https://www.sec.gov/edgar/browse/?CIK='+data.cik,'All filings')+'</div>':!isIndia()&&data.symbol!=='JSON'?'<div class="flex filters sourceActions"><button id="trySEC">Check live EDGAR</button>'+(data.cik?link('https://www.sec.gov/edgar/browse/?CIK='+data.cik,'All filings'):'')+'</div>':''
 return live+'<section class="panel"><h2>Filing trail</h2><p>Figures are in '+unit()+' millions. A dash in a statement indicates unavailable data. Links identify the underlying report or provider.</p><p class="muted">'+(data.ifrs?'IFRS consolidated figures in the reporting currency. Capital spending uses purchases of property, plant and equipment. Verify ADR ratios before valuing shares.':data.bulk?'The latest included annual filing provides these comparative figures. Productive assets may include spending beyond PP&E. Verify the listed tags and reporting basis.':isIndia()?esc(data.note):'For SEC figures, the latest filed 10-K or 10-K/A wins per metric and period. Comparatives may mix filings. The Apple snapshot uses manually transcribed consolidated statements. Capex is a positive cash outlay.')+'</p></section>'+[...years].reverse().map(y=>'<section class="panel"><h2>'+y.end+'</h2>'+table(['Metric',unit()+' M','Filing','Filed','Source'],y.sources.flatMap((s,i)=>s?[[names[i],fmt(y.v[i],2),link(s.url,esc(s.form)),esc(s.filed||'—'),esc(s.tag)]]:[]))+'</section>').join('')
}
function render(){
 $('tabs').innerHTML=[0,5,1,4,2,3].map(i=>'<button data-tab="'+i+'" class="'+(active===i?'active':'')+'">'+tabs[i]+'</button>').join('')
 $('content').innerHTML=[overview,()=>groups.map((g,k)=>'<section class="panel"><h2>'+g+'</h2>'+statements(k,names.map((_,i)=>i).slice(...ranges[k]))+'</section>').join('')+'<p>Free cash flow = operating cash flow less capital expenditure. Dashes indicate missing or undefined figures.</p>',dcf,sources,peerView,changes][active]()
 if(active===2)project()
 const tab=$('tabs').querySelector('.active');$('tabs').scrollLeft=Math.min(tab.offsetLeft,Math.max(0,tab.offsetLeft+tab.offsetWidth-$('tabs').clientWidth+12))
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b)return
 if(b.dataset.tab!=null){active=+b.dataset.tab;render();$('tabs').scrollIntoView({block:'nearest'})}
 if(b.dataset.m!=null){metric=+b.dataset.m;render()}
 if(b.dataset.case!=null){selected=+b.dataset.case;a=cases[selected];render()}
 if(b.id==='trySEC')searchLive(data.symbol)
 if(b.id==='reset'){resetCases();render()}
})
$('content').oninput=e=>{if(e.target.dataset.b!=null){if(e.target.dataset.b==='3')manual=true;bridge[+e.target.dataset.b]=e.target.value===''?null:+e.target.value;project()}if(e.target.dataset.a!=null){a[+e.target.dataset.a]=e.target.value===''?null:+e.target.value;project()}}
$('import').onclick=()=>$('file').click()
$('file').onchange=async e=>{
 const f=e.target.files[0];if(!f)return
 const id=++version
 try{const d=parse(JSON.parse(await f.text()));if(id===version){loadUS(d);$('status').textContent=''}}
 catch{if(id===version)$('status').textContent='Could not load that file. Choose US GAAP Companyfacts JSON with annual USD figures. Current company unchanged.'}
 e.target.value=''
}
$('restore').onclick=()=>{version++;loadUS(apple);$('status').textContent='';$('q').value='';window.scrollTo(0,0)}
async function searchLive(q){
 const id=++version
 $('status').textContent='Looking up '+q+' on EDGAR…'
 try{
  const r=await fetch('/api?q='+encodeURIComponent(q)),d=await r.json()
  if(version!==id)return
  if(!r.ok){
   const cached=archived(q.toUpperCase())
   if(cached){openReport(cached);$('status').textContent='Live EDGAR unavailable. Showing archived annual filings.';return}
   $('status').textContent=d.error+' Current company unchanged. '
   if(Number.isSafeInteger(d.cik))$('status').insertAdjacentHTML('beforeend',link('https://data.sec.gov/api/xbrl/companyfacts/CIK'+String(d.cik).padStart(10,'0')+'.json','Open JSON to save'))
   return
  }
  if(d.origin.startsWith('SEC archive')&&d.symbol===data.symbol){$('status').textContent='EDGAR unavailable. Keeping your current report and assumptions.';return}
  loadUS(d);$('status').textContent=d.origin.startsWith('SEC archive')?'Live EDGAR unavailable. Showing archived annual filings.':'';$('q').value=''
 }catch{if(id!==version)return
 const cached=archived(q.toUpperCase())
 if(cached){openReport(cached);$('status').textContent='Network unavailable. Showing archived annual filings.';return}
 $('status').textContent='Lookup unavailable. Current company unchanged. Try importing SEC JSON.'}
}
$('export').onclick=()=>{
 const tabs=sheets(data,a,cases,bridge,selected,stamp())
 tabs.Peers=peerSheet()
 tabs.DCF.push(['Implied annual growth (%)',impliedGrowth(last[0],a,bridge)],['Basis',data.origin])
 downloadBook(tabs,data.symbol)
}
quickLinks()
const params=new URLSearchParams(location.search)
const ticker=params.get('ticker')?.toUpperCase()
const featuredRow=featured.find(r=>r[1]===ticker)
load(archived(ticker)||archived('AAPL'))
if(featuredRow)openStock(featuredRow)
else if(params.get('view')==='reader')$('readTab').click()
else if(params.get('market')==='india')openList()
else if(params.get('market')==='us')showUS()
else if(ticker&&!archived(ticker)){$('q').value=ticker;$('search').requestSubmit()}
else if(params.get('view')==='compare'){active=4;render()}
