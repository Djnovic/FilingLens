export const topicRules={
 'Guidance':/\b(?:expect(?:s|ed|ing)?|forecast\w*|anticipate\w*|outlook|guidance|targets?|plan to|aim to|projected)\b/i,
 'Risk':/\b(?:risks?|advers\w*|uncertain\w*|material weakness\w*|litigation|lawsuit\w*|impairment\w*|disruption\w*|default|breach\w*|exposure)\b/i,
 'Liquidity':/\b(?:cash|liquidity|debt|borrow\w*|covenant\w*|credit|maturit\w*|refinanc\w*|working capital)\b/i,
 'Performance':/\b(?:sales|revenue\w*|margins?|earnings|profits?|losses|net income|ebitda|operating income)\b/i,
 'Capital allocation':/\b(?:capex|capital expenditure\w*|dividends?|acquisitions?|repurchas\w*|buybacks?|investments?)\b/i
}
export function passages(pages){
 const seen=new Set(),rows=[]
 for(const [page,raw] of pages.entries()){
  const text=raw.replace(/\s+/g,' ').trim()
  for(const sentence of text.split(/(?<=[.!?])\s+(?=[A-Z0-9“(])/)){
   let remaining=sentence
   while(remaining){
    const cut=remaining.length<=620?remaining.length:Math.max(440,remaining.lastIndexOf(' ',620))
    const line=remaining.slice(0,cut).trim()
    remaining=remaining.slice(cut).trim()
    if(!line||seen.has(line))continue
    seen.add(line)
    const words=[...new Set(line.toLowerCase().match(/[\p{L}]{3,}/gu)||[])]
    rows.push({page,text:line,words,topics:Object.keys(topicRules).filter(k=>topicRules[k].test(line))})
    if(rows.length>30000)throw Error('Too many passages. Select a shorter section.')
   }
  }
 }
 return rows
}
export function compareText(current,prior){
 if(!prior.length)return current.map(now=>({now,state:'Current'}))
 const used=new Set(),lookup=new Map(),exact=new Map()
 prior.forEach((p,i)=>{
  exact.set(p.text,i)
  for(const word of p.words){
   if(!lookup.has(word))lookup.set(word,[])
   lookup.get(word).push(i)
  }
 })
 for(const p of current)if(exact.has(p.text))used.add(exact.get(p.text))
 const pairs=current.map(now=>{
  const same=exact.get(now.text)
  if(same!=null)return {now,old:prior[same],state:'Unchanged'}
  const votes=new Map()
  for(const w of now.words){
   const hits=lookup.get(w)
   if(!hits||hits.length>160)continue
   for(const i of hits)if(!used.has(i))votes.set(i,(votes.get(i)||0)+1)
  }
  let best=.56,index=-1
  const terms=new Set(now.words)
  for(const [i,v] of votes){
   if(v<2)continue
   const common=prior[i].words.filter(w=>terms.has(w)).length
   const score=2*common/(now.words.length+prior[i].words.length)
   if(common>=3&&score>best){best=score;index=i}
  }
  if(index<0)return {now,state:'Current only'}
  used.add(index)
  return {now,old:prior[index],state:'Changed'}
 })
 prior.forEach((old,i)=>{if(!used.has(i))pairs.push({old,state:'Prior only'})})
 return pairs
}
