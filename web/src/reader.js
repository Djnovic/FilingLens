let reviewVersion=0,reviewData=[],reviewMatches=[],reviewTopic='All',reviewPage=0,documents=[]
const locationText=(i,p)=>documents[i].name+' · '+(documents[i].pdf?'PDF page ':'section ')+(p.page+1)
async function readSource(id,run){
 const f=$(id+'File').files[0]
 const name=f?.name||(id==='current'?'Current text':'Previous text')
 const pdf=/\.pdf$/i.test(name)
 let pages=[],chars=0
 if(f?.size>25*1024*1024)throw Error('Select a file smaller than 25 MB.')
 if(pdf){
  const lib=await import('/pdf.min.mjs')
  lib.GlobalWorkerOptions.workerSrc='/pdf.worker.min.mjs'
  const task=lib.getDocument({data:await f.arrayBuffer(),isEvalSupported:false,useWorkerFetch:false,disableFontFace:true})
  try{
   const doc=await task.promise
   if(doc.numPages>650)throw Error('Split PDFs longer than 650 pages before loading.')
   for(let i=1;i<=doc.numPages;i++){
    if(run!==reviewVersion)throw Error('Cancelled')
    $('readStatus').textContent='Reading '+name+' · '+i+' / '+doc.numPages
    const page=await doc.getPage(i)
    const content=await page.getTextContent()
    const text=content.items.map(x=>x.str||'').join(' ').replace(/\s+/g,' ').trim()
    pages.push(text);page.cleanup()
    chars+=text.length
    if(chars>4000000)throw Error('Too much text. Select a smaller section.')
   }
  }finally{await task.destroy()}
 }else{
  const text=f?await f.text():$(id+'Text').value
  if(text.length>4000000)throw Error('Too much text. Select a smaller section.')
  if(text.trim())pages=text.split(/\f|\n\s*\n/).map(s=>s.replace(/\s+/g,' ').trim()).filter(Boolean)
 }
 if((f||id==='current')&&!pages.some(Boolean))throw Error('Add readable text to '+name+'. Scanned documents need OCR first.')
 return {name,pages,pdf}
}
function invalidateReview(){
 reviewVersion++;reviewData=[];reviewMatches=[];documents=[];reviewPage=0;reviewTopic='All'
 $('readStatus').textContent='';$('readResults').hidden=true
 $('passages').replaceChildren();$('pageText').replaceChildren();$('contextTitle').textContent=''
 $('matchType').value='';$('phrase').value='';$('topics').replaceChildren();$('analyze').disabled=false
}
function forgetDocs(){
 for(const id of ['current','previous']){$(id+'Text').value='';$(id+'File').value=''}
 invalidateReview()
}
for(const id of ['current','previous']){
 $(id+'File').onchange=()=>{$(id+'Text').value='';invalidateReview()}
 $(id+'Text').oninput=()=>{$(id+'File').value='';invalidateReview()}
}
$('forgetDocs').onclick=forgetDocs
$('readTab').onclick=()=>{
 version++;market(mode);$('explore').hidden=true;$('status').textContent='';$('reader').hidden=false
}
$('readDemo').onclick=()=>{
 forgetDocs()
 $('currentText').value='We expect capital expenditures of $48 million in 2027. Revenue increased by 12% as subscription sales grew. Liquidity could be affected by refinancing risk. Our revolving credit facility remains undrawn.'
 $('previousText').value='We expect capital expenditures of $30 million in 2027. Revenue increased by 8% as subscription sales grew. Our revolving credit facility remains undrawn. We plan to open two distribution facilities.'
 $('analyze').click()
}
$('analyze').onclick=async()=>{
 invalidateReview()
 const run=reviewVersion
 $('analyze').disabled=true
 try{
  const current=await readSource('current',run)
  if(run!==reviewVersion)return
  const prior=await readSource('previous',run)
  if(run!==reviewVersion)return
  documents=[current,prior]
  const now=passages(current.pages),old=passages(prior.pages)
  reviewData=compareText(now,old)
  $('readStatus').textContent=documents.filter(d=>d.pages.length).map(d=>{
   const blank=d.pages.filter(t=>!t).length
   return d.name+' · '+d.pages.length+(d.pdf?' PDF pages':' sections')+(blank?' · '+blank+' without readable text':'')
  }).join('   /   ')
  $('matchType').hidden=!old.length
  $('readResults').hidden=false;filterReview()
 }catch(err){
  if(run===reviewVersion)$('readStatus').textContent='Unable to read this document. '+err.message+' Try pasting plain text.'
 }finally{if(run===reviewVersion)$('analyze').disabled=false}
}
function filterReview(){
 const term=$('phrase').value.toLowerCase().trim(),kind=$('matchType').value
 const subset=reviewData.filter(x=>(!kind||x.state===kind)&&[x.now,x.old].some(p=>p&&p.text.toLowerCase().includes(term)))
 const topics=['All',...Object.keys(topicRules)]
 const groups=topics.map(t=>t==='All'?subset:subset.filter(x=>x.now?.topics.includes(t)||x.old?.topics.includes(t)))
 $('topics').innerHTML=topics.map((t,i)=>'<button data-topic="'+t+'" aria-pressed="'+(t===reviewTopic)+'">'+t+' · '+groups[i].length+'</button>').join('')
 reviewMatches=groups[topics.indexOf(reviewTopic)]
 reviewPage=0;drawReview()
}
function drawReview(){
 const from=reviewPage*10
 $('saveEvidence').disabled=!reviewMatches.length
 $('matchCount').textContent=reviewMatches.length+' matches'
 $('readPrev').disabled=!reviewPage;$('readNext').disabled=from+10>=reviewMatches.length
 $('readPage').textContent=(reviewPage+1)+' / '+Math.max(1,Math.ceil(reviewMatches.length/10))
 $('passages').innerHTML=reviewMatches.slice(from,from+10).map(({now,old,state},i)=>{
  const part=(p,n)=>{
   if(!p)return '<div class="muted">No matched passage</div>'
   const other=n?now:old
   const numbers=other?.text.match(/[₹$€£]?\d[\d,.]*%?/g)||[]
   const body=p.text.split(/([₹$€£]?\d[\d,.]*%?)/g).map((m,i)=>i%2&&state==='Changed'&&!numbers.includes(m)?'<mark>'+m+'</mark>':esc(m)).join('')
   return '<div><button class="link" data-show="'+(from+i)+'" data-doc="'+n+'">'+(n?'Prior':'Current')+' · '+esc(locationText(n,p))+' ↗</button><p>'+body+'</p></div>'
  }
  return '<article class="panel"><div class="eyebrow">'+state+'</div><div class="'+(documents[1].pages.length?'readGrid':'')+'">'+part(now,0)+(documents[1].pages.length?part(old,1):'')+'</div></article>'
 }).join('')||'<p class="notice">No passages match these filters.</p>'
}
$('reader').addEventListener('click',e=>{
 const d=e.target.dataset
 if(d.topic){reviewTopic=d.topic;filterReview()}
 if(d.show!=null){
  const n=+d.doc,p=reviewMatches[+d.show][n?'old':'now'],text=documents[n].pages[p.page]
  $('contextTitle').textContent=locationText(n,p)
  const at=text.indexOf(p.text)
  const highlight=document.createElement('mark');highlight.textContent=p.text
  $('pageText').replaceChildren(text.slice(0,at),highlight,text.slice(at+p.text.length))
  $('context').showModal();highlight.scrollIntoView({block:'center'})
 }
})
$('contextClose').onclick=()=>$('context').close()
$('phrase').oninput=$('matchType').onchange=filterReview
$('readPrev').onclick=()=>{reviewPage--;drawReview();$('readResults').scrollIntoView()}
$('readNext').onclick=()=>{reviewPage++;drawReview();$('readResults').scrollIntoView()}
$('saveEvidence').onclick=()=>downloadBook({Evidence:[['Match','Topics','Current source','Current excerpt','Prior source','Prior excerpt'],...reviewMatches.map(x=>[x.state,[...new Set([...(x.now?.topics||[]),...(x.old?.topics||[])])].join(', '),x.now&&locationText(0,x.now),x.now?.text,x.old&&locationText(1,x.old),x.old?.text])]},'evidence')
