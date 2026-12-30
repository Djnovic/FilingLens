// Only hold user-added reports in the current tab.
const localPeers=new Map()
const featured=[
 ['NSE','INFY','Infosys Limited','','INE009A01021','EQ'],
 ['NSE','TCS','Tata Consultancy Services','','INE467B01029','EQ'],
 ['NSE','RELIANCE','Reliance Industries','','INE002A01018','EQ']
]
const peerKey=d=>[d.bulk?'SEC':'',d.currency||'USD',d.symbol,d.symbol==='JSON'?d.name:''].join('|')
let peerOrder=2,descending=true,peerSet=[]
function peers(){
 const pool=new Map()
 const pack=isIndia()?featured.map(snapshot):Object.keys(archive.out).map(archived)
 for(const d of [...pack,...localPeers.values(),data]){
  if((d.currency||'USD')===unit())pool.set(peerKey(d),d)
 }
 return [...pool.values()].sort((x,y)=>{
  const l=peerFigures(x)[peerOrder],r=peerFigures(y)[peerOrder]
  if(l==null||r==null)return (l==null)-(r==null)
  return (descending?-1:1)*(typeof l==='string'?l.localeCompare(r):l-r)
 })
}
const peerHeaders=()=>['Company','FY end','Sales · '+unit()+' M','Sales YoY','EBIT margin','Net margin','FCF margin','CFO / earnings']
function peerView(){
 peerSet=peers()
 const saved=localPeers.has(peerKey(data))
 return '<section class="panel"><div class="flex between"><h2>Compare annual results</h2><button id="pin">'+(saved?'Remove from saved':'Save current report')+'</button></div><p class="muted">Same currency only · latest year per report. Select a column to rank or a company to open its sources. Saved reports stay in this tab.</p>'+
 table(peerHeaders().map((h,i)=>'<button class="link" data-sort="'+i+'">'+h+(i===peerOrder?(descending?' ↓':' ↑'):'')+'</button>'),peerSet.map((d,i)=>{
  const [sym,end,rev,g,op,net,fcf,conv]=peerFigures(d)
  return ['<button class="link" data-peer="'+i+'">'+(d===data?'● ':'')+esc(sym==='JSON'?d.name:sym)+'</button>',end,fmt(rev),...[g,op,net,fcf].map(pct),conv==null?'—':fmt(conv,2)+'×']
 }))+'<p class="muted">Year-over-year growth requires consecutive years and positive prior sales. Cash conversion divides operating cash flow by positive net income. An em dash indicates insufficient data.</p></section>'
}
function peerSheet(){
 return [[...peerHeaders().map((h,i)=>i>=3&&i<=6?h+' (%)':h),'Name','Basis','Revenue source'],...peers().map(d=>[
 ...peerFigures(d).map((v,i)=>v!=null&&i>=3&&i<=6?v*100:v),d.name,d.origin,d.years.at(-1).sources[0]?.url||''])]
}
function reversePanel(){
 const g=impliedGrowth(last[0],a,bridge)
 if(g==null)return '<section class="panel"><h2>Reverse DCF</h2><p>Enter a positive reference price and share count, cash, claims and valid operating assumptions. The model tests annual growth from −90% to 100%.</p></section>'
 const gap=Number.isFinite(a[0])?g-a[0]:null
 return '<section class="panel reverse"><div><div class="eyebrow">Reverse DCF · '+caseNames[selected]+'</div><h2>'+fmt(g,2)+'% annual sales growth</h2><p>At '+usd(bridge[3])+' per share, the model needs sales of '+money(last[0]*(1+g/100)**5)+' in year five.'+(gap==null?'':Math.abs(gap)<.005?' That matches your assumption.':' That growth rate is '+fmt(Math.abs(gap),2)+' percentage points '+(gap<0?'below':'above')+' your assumption.')+'</p><small>Holds margin, tax, reinvestment, WACC, terminal growth and the equity bridge fixed. This is a scenario, not a forecast.</small></div></section>'
}
function quickLinks(){
 $('quick').innerHTML='<small>Annual reports</small>'+['MSFT','NVDA','GOOGL','INFY','TCS','RELIANCE','AAPL'].map(s=>'<button data-fast="'+s+'">'+s+'</button>').join('')
}
function openReport(d,source=false){
 version++
 if(d!==data){
  newView()
  market(d.currency==='INR'&&!d.bulk?'IN':'US')
  load(d)
 }
 $('explore').hidden=true
 market(isIndia()?'IN':'US')
 $('status').textContent=''
 $('q').value=''
 if(source){active=3;render()}
 window.scrollTo(0,0)
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b)return
 if(b.id==='pin'){
  const key=peerKey(data)
  if(localPeers.has(key))localPeers.delete(key)
  else localPeers.set(key,data)
  render()
 }
 if(b.dataset.sort!=null){
  const k=+b.dataset.sort
  descending=k===peerOrder?!descending:k!==0
  peerOrder=k;render()
 }
 if(b.dataset.peer!=null)openReport(peerSet[+b.dataset.peer],true)
 if(b.dataset.fast){
  const s=b.dataset.fast
  const row=featured.find(r=>r[1]===s)
  if(row)openStock(row)
  else openReport(archived(s))
 }
})
function downloadBook(tabs,name){
 const url=URL.createObjectURL(new Blob([workbook(tabs)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}))
 const el=document.createElement('a')
 el.download='FilingLens-'+name+'.xlsx';el.href=url;el.click()
 setTimeout(()=>URL.revokeObjectURL(url),10000)
}
