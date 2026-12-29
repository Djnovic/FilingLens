const $=id=>document.getElementById(id)
const fmt=(n,d=1)=>n==null?'—':n.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d})
const money=n=>n==null?'—':(n<0?'−':'')+'$'+(Math.abs(n)>=1000?fmt(Math.abs(n)/1000)+'B':fmt(Math.abs(n))+'M')
const pct=x=>x==null?'—':fmt(100*x)+'%'
const pair=(l,r)=>'<div class="flex between pair"><span>'+l+'</span><b>'+r+'</b></div>'
const table=(head,rows)=>'<div class="scroll"><table><thead><tr>'+head.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
const link=(url,label)=>url?'<a target="_blank" rel="noopener" href="'+url+'">'+label+' ↗</a>':'—'
const tabs=['Overview','Statements','DCF valuation','Sources']
let data,years,last,a,active=0,metric=0,version=0
function load(d){
 data=d;years=d.years;last=years.at(-1).v;a=assumptions(last);active=0;metric=0
 $('company').textContent=d.name;$('symbol').textContent=d.symbol
 $('meta').textContent=d.origin+'   ·   '+years[0].end+' — '+years.at(-1).end+'   ·   USD'
 render()
}
function statements(k,idx){
 return table(['USD millions',...years.map(y=>y.end)],idx.map(i=>[names[i],...years.map(y=>{
  const n=y.v[i]
  return n==null?'—':i===19?fmt(n,2)+'×':i>=16?pct(n):fmt(n,2)
 })]))
}
function spark(v){
 if(v.some(n=>n==null)||v.length<2)return ''
 const min=Math.min(...v),range=Math.max(...v)-min||1
 return '<svg viewBox="0 0 90 32" aria-hidden="true"><polyline stroke="#954b62" stroke-width="2" fill="none" points="'+v.map((x,i)=>(i*87/(v.length-1)+1)+','+(28-(x-min)*24/range)).join(' ')+'"/></svg>'
}
function chart(){
 const v=years.map(y=>y.v[metric]),valid=v.filter(n=>n!=null)
 if(!valid.length)return '<p class="notice">No values available for this metric.</p>'
 const min=Math.min(0,...valid),max=Math.max(0,...valid),span=max-min||1
 const y=n=>201-(n-min)*166/span,step=530/v.length,width=Math.min(69,step*.61)
 let svg=''
 for(let i=0;i<=4;i++){
  let n=min+i*span/4,pos=y(n)
  svg+='<path d="M76 '+pos+'H610" stroke="#e6e2de" stroke-dasharray="4 3"/><text x="69" y="'+(pos+4)+'" text-anchor="end">'+money(n)+'</text>'
 }
 v.forEach((n,i)=>{
  const x=76+(i+.5)*step
  if(n!=null)svg+='<rect x="'+(x-width/2)+'" y="'+Math.min(y(n),y(0))+'" width="'+width+'" height="'+Math.abs(y(0)-y(n))+'" rx="5" fill="'+(i===v.length-1?'#752a43':'#dcbcc5')+'"><title>'+years[i].end+' · $'+fmt(n,2)+'M</title></rect><text class="amount" x="'+x+'" y="'+(y(n)+(n<0?17:-9))+'" text-anchor="middle">'+money(n)+'</text>'
  svg+='<text x="'+x+'" y="239" text-anchor="middle">'+years[i].end.slice(0,4)+'</text>'
 })
 return '<svg class="chart" viewBox="0 0 620 248" role="img" aria-label="'+names[metric]+' by fiscal year">'+svg+'</svg>'
}
function overview(){
 const cards=[0,2,3,15].map(i=>{
  const n=last[i],old=years.at(-2)?.v[i],diff=n==null||!old?null:(n-old)/Math.abs(old)
  return '<button data-m="'+i+'" class="metric '+(i===metric?'chosen':'')+'"><small>'+names[i]+'</small><strong>'+money(n)+'</strong>'+(diff==null?'<small>No comparison</small>':'<span class="'+(diff>=0?'up':'down')+'">'+(diff>=0?'↗ +':'↘ ')+pct(diff)+'</span> <small>vs prior</small>')+spark(years.map(y=>y.v[i]))+'</button>'
 }).join('')
 return '<div class="metrics">'+cards+'</div><div class="split"><section class="panel"><div class="flex between"><h2>'+names[metric]+' trend</h2><small>Fiscal years · USD</small></div>'+chart()+'</section><section class="panel"><h2>Profitability & liquidity</h2><small>Year ended '+years.at(-1).end+'</small>'+[16,17,18,20,19].map(i=>pair(names[i],i===19?(last[i]==null?'—':fmt(last[i],2)+'×'):pct(last[i]))).join('')+'</section></div><section class="panel"><div class="flex between"><h2>Financial highlights</h2><button class="link" data-tab="1">All statements →</button></div>'+statements(0,[0,1,2,3,6,11,15])+'</section>'
}
function dcf(){
 return '<div class="split"><section class="panel"><div class="flex between"><h2>Five-year assumptions</h2><button class="link" id="reset">Reset inputs</button></div><div class="inputs">'+labels.map((l,i)=>'<label>'+l+' (%)<input type="number" step="any" value="'+(a[i]??'')+'" data-a="'+i+'"></label>').join('')+'</div><small>Illustrative inputs. Only the default EBIT margin comes from the latest year. Net reinvestment includes capex less depreciation plus changes in operating working capital.</small></section><section class="panel valuation" id="ev"></section></div><div id="projections"></div>'
}
function project(){
 const v=value(last[0],a)
 $('ev').innerHTML='<small>Enterprise value · USD</small><div class="big">'+money(v?.ev)+'</div>'+(v?pair('PV of cash flows',money(v.pv))+pair('PV of terminal value',money(v.tv))+pair('Terminal share',pct(v.tv/v.ev)):'Enter valid assumptions with WACC above terminal growth, positive revenue and positive forecast cash flow.')
 $('projections').innerHTML=v?'<section class="panel"><h2>Cash flow forecast</h2>'+table(['USD millions','Year 1','Year 2','Year 3','Year 4','Year 5'],['Revenue','After-tax EBIT','Unlevered FCF','Present value'].map((n,i)=>[n,...v.years.map(y=>fmt(y[i]))]))+'</section><section class="panel"><h2>Enterprise value sensitivity</h2><small>Rows vary WACC. Columns vary perpetual growth. Invalid combinations are blank.</small>'+table(['WACC / growth',...offsets.map(o=>fmt(a[5]+o,2)+'%')],grid(last[0],a).map((row,i)=>[fmt(a[4]+offsets[i],2)+'%',...row.map((v,j)=>i===2&&j===2?'<mark>'+money(v)+'</mark>':money(v))]))+'</section><details><summary>Model method</summary><p>Sales grow at a constant rate. After-tax EBIT equals sales × EBIT margin × (1 − tax rate). Subtract net reinvestment to get unlevered free cash flow. Discount each year at WACC and add the present value of year 5 cash flow × (1 + terminal growth) / (WACC − terminal growth). This estimates enterprise value before the debt and cash bridge. Historical FCF uses operating cash flow less capex.</p></details>':''
}
function sources(){
 return '<section class="panel"><h2>Filing trail</h2><p>Figures are in USD millions. A dash in a statement indicates unavailable data. Each link opens the SEC filing or its document index.</p><p class="muted">For live and imported figures, the latest filed 10-K or 10-K/A wins per metric and period. Comparatives may mix filings. The Apple snapshot uses manually transcribed consolidated statements. Capex is a positive cash outlay.</p></section>'+[...years].reverse().map(y=>'<section class="panel"><h2>'+y.end+'</h2>'+table(['Metric','USD M','Filing','Filed','Source'],y.sources.flatMap((s,i)=>s?[[names[i],fmt(y.v[i],2),link(s.url,s.form),s.filed||'—',s.tag]]:[]))+'</section>').join('')
}
function render(){
 $('tabs').innerHTML=tabs.map((t,i)=>'<button data-tab="'+i+'" class="'+(active===i?'active':'')+'">'+t+'</button>').join('')
 $('content').innerHTML=[overview,()=>groups.map((g,k)=>'<section class="panel"><h2>'+g+'</h2>'+statements(k,names.map((_,i)=>i).slice(...ranges[k]))+'</section>').join('')+'<p>Free cash flow = operating cash flow less capital expenditure. Dashes indicate missing or undefined figures.</p>',dcf,sources][active]()
 if(active===2)project()
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b)return
 if(b.dataset.tab!=null){active=+b.dataset.tab;render();$('tabs').scrollIntoView({block:'nearest'})}
 if(b.dataset.m!=null){metric=+b.dataset.m;render()}
 if(b.id==='reset'){a=assumptions(last);render()}
})
$('content').oninput=e=>{if(e.target.dataset.a!=null){a[+e.target.dataset.a]=e.target.value===''?null:+e.target.value;project()}}
$('import').onclick=()=>$('file').click()
$('file').onchange=async e=>{
 const f=e.target.files[0];if(!f)return
 const id=++version
 try{const d=parse(JSON.parse(await f.text()));if(id===version){load(d);$('status').textContent=''}}
 catch{if(id===version)$('status').textContent='Could not load that file. Choose US GAAP Companyfacts JSON with annual USD figures. Current company unchanged.'}
 e.target.value=''
}
$('restore').onclick=()=>{version++;load(apple);$('status').textContent='';$('q').value='';window.scrollTo(0,0)}
$('search').onsubmit=async e=>{
 e.preventDefault()
 const id=++version,q=$('q').value.trim()
 $('status').textContent='Looking up '+q+' on EDGAR…'
 try{
  const r=await fetch('/api?q='+encodeURIComponent(q)),d=await r.json()
  if(version!==id)return
  if(!r.ok){
   $('status').textContent=d.error+' Current company unchanged. '
   if(Number.isSafeInteger(d.cik))$('status').insertAdjacentHTML('beforeend',link('https://data.sec.gov/api/xbrl/companyfacts/CIK'+String(d.cik).padStart(10,'0')+'.json','Open JSON to save'))
   return
  }
  load(d);$('status').textContent='';$('q').value=''
 }catch{if(id===version)$('status').textContent='Lookup unavailable. Current company unchanged. Try importing SEC JSON.'}
}
$('export').onclick=()=>{
 const url=URL.createObjectURL(new Blob([workbook(sheets(data,a))],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}))
 const el=document.createElement('a');el.download='FilingLens-'+data.symbol+'.xlsx';el.href=url;el.click();setTimeout(()=>URL.revokeObjectURL(url),10000)
}
load(apple)
