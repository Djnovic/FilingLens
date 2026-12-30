let plot='area'
function plotChart(){
 const values=years.map(y=>y.v[metric]),points=values.filter(Number.isFinite)
 if(!points.length)return '<p class="notice">No observations for this metric.</p>'
 const bars=plot==='bars'||values.length<2||points.length!==values.length
 const low=Math.min(...points),high=Math.max(...points),pad=(high-low||Math.abs(high)||1)*.22
 const lo=bars?Math.min(0,low):low-pad,hi=bars?Math.max(0,high):high+pad
 const step=461/(bars?values.length:values.length-1),py=n=>214-(n-lo)*181/(hi-lo||1)
 const coords=values.map((v,i)=>[126+(i+(bars?.5:0))*step,py(v)])
 let svg='<defs><linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop stop-color="var(--accent)" stop-opacity=".28"/><stop offset="1" stop-color="var(--accent)" stop-opacity=".01"/></linearGradient></defs>'
 for(let i=0;i<5;i++){
  const n=lo+(hi-lo||1)*i/4,y=py(n)
  svg+='<path stroke="var(--grid)" stroke-dasharray="3 5" d="M80 '+y+'H600"/><text x="71" y="'+(y+4)+'" text-anchor="end">'+money(n)+'</text>'
 }
 if(!bars){
  const path='M'+coords.map(p=>p.join(' ')).join(' L')
  svg+='<path d="'+path+' V214 H88 Z" fill="url(#fade)"/><path d="'+path+'" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linejoin="round"/>'
 }
 coords.forEach(([x,y],i)=>{
  const n=values[i],w=Math.min(63,step*.55)
  svg+='<text x="'+x+'" y="244" text-anchor="middle">'+years[i].end.slice(0,4)+'</text>'
  if(n==null)return
  svg+='<g class="point" tabindex="0" data-point="'+i+'" aria-label="'+years[i].end+' '+money(n)+'">'
  svg+=bars?'<rect x="'+(x-w/2)+'" y="'+Math.min(y,py(0))+'" width="'+w+'" height="'+Math.abs(y-py(0))+'" rx="4" fill="var(--accent)" opacity="'+(i===values.length-1?1:.6)+'"/>':'<circle cx="'+x+'" cy="'+y+'" r="5" stroke="var(--accent)" stroke-width="3" fill="var(--card)"/>'
  svg+='<text class="amount" text-anchor="middle" x="'+x+'" y="'+(y+(bars&&n<0?16:-14))+'">'+money(n)+'</text><rect x="'+(x-30)+'" width="60" y="0" height="220" fill="transparent"/></g>'
 })
 return '<div class="viz"><svg viewBox="0 0 640 258" class="chart" aria-label="'+names[metric]+' by fiscal year">'+svg+'</svg><span class="plotTip" hidden></span></div>'
}
function trendView(){
 return '<section class="panel"><div class="flex between"><h2>'+names[metric]+'</h2><div class="chartMode">'+['area','bars'].map((m,i)=>'<button data-plot="'+m+'" aria-pressed="'+(plot===m)+'">'+['Trend','Bars'][i]+'</button>').join('')+'</div></div><small>Fiscal year end · '+unit()+'</small>'+plotChart()+'</section>'
}
function ratiosView(){
 return '<section class="panel ratios"><h2>Profitability & liquidity</h2><small>Year ended '+years.at(-1).end+'</small>'+[16,17,18,20,19].map(i=>{
  const n=last[i],ratio=i===19
  return '<div class="ratio"><span>'+names[i]+'</span><b>'+(ratio?n==null?'—':fmt(n,2)+'×':pct(n))+'</b>'+(ratio?'':'<div class="track"><i style="width:'+Math.min(100,Math.abs(n||0)*100)+'%;background:var('+(n<0?'--negative':'--accent')+')"></i></div>')+'</div>'
 }).join('')+'</section>'
}
function changes(){
 if(years.length<2)return '<section class="panel">Two periods are required to compare figures.</section>'
 const now=years.at(-1),before=years.at(-2)
 const items=[]
 const rows=[]
 for(const i of [0,2,3,15,11,12,17,18,20,4,6,8,9,1,5,7,10,13,14]){
  const x=before.v[i],y=now.v[i]
  if(x==null||y==null)continue
  const margin=i>=16,diff=y-x
  const change=margin?fmt(diff*100,2)+' pp':money(diff)
  const rel=margin||x<=0?'—':pct(diff/x)
  const asText=margin?pct:money
  const source=p=>{
   const urls=[...new Set((i===15?[11,12]:margin?[[1,2,3,0,15][i-16],0]:[i]).flatMap(k=>k===15?[11,12]:[k]).map(k=>p.sources[k]?.url).filter(Boolean))]
   return urls.map((u,k)=>link(u,urls.length>1?'Filing '+(k+1):'Filing')).join(' ')||'—'
  }
  rows.push([names[i],asText(x),asText(y),(diff>0?'+':'')+change,rel,source(before),source(now)])
  if([0,17,15,3,11,6].includes(i))items.push([i,'<article><strong>'+(diff>0?'+':'')+change+'</strong><p>'+names[i]+' '+(diff>0?'rose':diff<0?'fell':'was unchanged')+' from '+asText(x)+' to '+asText(y)+'.</p></article>'])
 }
 const priority=[0,17,15,3,11,6]
 return '<section class="panel"><h2>What changed</h2><p class="muted">'+before.end+' → '+now.end+' · '+unit()+' · pp = percentage points</p><div class="delta">'+items.sort((a,b)=>priority.indexOf(a[0])-priority.indexOf(b[0])).slice(0,3).map(x=>x[1]).join('')+'</div>'+ (rows.length?table(['Measure',before.end,now.end,'Change','Relative','Prior source','Latest source'],rows):'<p>No comparable figures.</p>')+'<p class="muted">Only measures present in both periods are shown. Relative changes require a positive starting value. Free cash flow is operating cash flow less capital spending. See Sources for tags and filing dates.</p></section>'
}
document.addEventListener('click',e=>{if(e.target.dataset.plot){plot=e.target.dataset.plot;render()}})
for(const event of ['pointerover','focusin','pointerout','focusout'])document.addEventListener(event,e=>{
 const g=e.target.closest?.('[data-point]')
 if(!g)return
 const tip=g.closest('.viz').querySelector('.plotTip')
 const i=+g.dataset.point
 tip.hidden=event.endsWith('out')
 tip.style.left=Math.max(31,Math.min(69,100*i/Math.max(1,years.length-1)))+'%'
 tip.textContent=years[i].end+' · '+sign()+fmt(years[i].v[metric],2)+'M'
})
