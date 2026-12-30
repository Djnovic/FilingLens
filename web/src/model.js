export const groups=['Income statement','Balance sheet','Cash flow','Ratios']
export const names=['Revenue','Gross profit','Operating income','Net income','Cash & equivalents','Current assets','Total assets','Current liabilities','Total liabilities','Equity','Depreciation & amortization','Operating cash flow','Capital expenditure','Investing cash flow','Financing cash flow','Free cash flow','Gross margin','Operating margin','Net margin','Current ratio','FCF margin']
export const ranges=[[0,4],[4,10],[10,16],[16,21]]
const tags=['RevenueFromContractWithCustomerExcludingAssessedTax Revenues SalesRevenueNet','GrossProfit','OperatingIncomeLoss','NetIncomeLoss','CashAndCashEquivalentsAtCarryingValue','AssetsCurrent','Assets','LiabilitiesCurrent','Liabilities','StockholdersEquityIncludingPortionAttributableToNoncontrollingInterest StockholdersEquity','DepreciationDepletionAndAmortization DepreciationAndAmortization','NetCashProvidedByUsedInOperatingActivities','PaymentsToAcquirePropertyPlantAndEquipment','NetCashProvidedByUsedInInvestingActivities','NetCashProvidedByUsedInFinancingActivities']
export function complete(v){
 let f=v[11]==null||v[12]==null?null:v[11]-v[12]
 let ratio=(a,b)=>a==null||!b?null:a/b
 return [...v,f,...[1,2,3].map(i=>ratio(v[i],v[0])),ratio(v[5],v[7]),ratio(f,v[0])]
}
const links=['000032019321000105/aapl-20210925','000032019323000106/aapl-20230930','000032019325000079/aapl-20250927'].map(s=>'https://www.sec.gov/Archives/edgar/data/320193/'+s+'.htm')
export const apple={name:'Apple Inc.',symbol:'AAPL',origin:'SEC snapshot',years:[
 [365817,152836,108949,94680,34940,134836,351002,125481,287912,63090,11284,104038,11085,-14545,-93353],
 [394328,170782,119437,99803,23646,135405,352755,153982,302083,50672,11104,122151,10708,-22354,-110749],
 [383285,169148,114301,96995,29965,143566,352583,145308,290437,62146,11519,110543,10959,3705,-108488],
 [391035,180683,123216,93736,29943,152987,364980,176392,308030,56950,11445,118254,9447,2935,-121983],
 [416161,195201,133050,112010,35934,147957,359241,165631,285508,73733,11698,111482,12715,15195,-120686]
].map((v,i)=>({end:['2021-09-25','2022-09-24','2023-09-30','2024-09-28','2025-09-27'][i],v:complete(v),sources:v.map(()=>({url:links[Math.ceil(i/2)],tag:'Consolidated statements',form:'10-K'}))}))}
function dateOk(s){return typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().startsWith(s)}
export function parse(data,symbol='JSON'){
 const g=data?.facts?.['us-gaap'], ends=new Set()
 if(!g)throw Error('Use an SEC Companyfacts JSON file with US GAAP figures.')
 const maps=tags.map((options,i)=>{
  const map=new Map()
  for(const tag of options.split(' '))for(const f of g[tag]?.units?.USD||[]){
   if(!['10-K','10-K/A'].includes(f.form)||!Number.isFinite(f.val)||!dateOk(f.end)||!dateOk(f.filed)||f.filed<f.end)continue
   if(i>=4&&i<=9){if(f.start!=null)continue}
   else{
    const days=1+(Date.parse(f.end)-Date.parse(f.start))/86400000
    if(!dateOk(f.start)||days<350||days>380)continue
    ends.add(f.end)
   }
   if(map.has(f.end)&&map.get(f.end).filed>=f.filed)continue
   const acc=f.accn,cik=Number(data.cik)
   const url=Number.isSafeInteger(cik)&&cik>0&&/^\d{10}-\d{2}-\d{6}$/.test(acc)?'https://www.sec.gov/Archives/edgar/data/'+cik+'/'+acc.replaceAll('-','')+'/'+acc+'-index.html':''
   map.set(f.end,{url,tag,form:f.form,filed:f.filed,val:f.val/1e6})
  }
  return map
 })
 if(!ends.size)throw Error('No supported annual USD 10-K figures found.')
 const shareFact=(g.CommonStockSharesOutstanding?.units?.shares||[])
  .filter(f=>['10-K','10-K/A'].includes(f.form)&&f.end===[...ends].sort().at(-1)&&!f.start&&dateOk(f.filed)&&Number.isFinite(f.val)&&f.val>0)
  .sort((a,b)=>b.filed.localeCompare(a.filed))[0]
 return {shares:shareFact?shareFact.val/1e6:null,name:String(data.entityName||'Imported company').slice(0,120),symbol,origin:symbol==='JSON'?'Local import':'SEC Companyfacts',years:[...ends].sort().slice(-5).map(end=>{
  const sources=maps.map(m=>m.get(end)??null)
  return {end,sources,v:complete(sources.map(s=>s?.val??null))}
 })}
}
export const labels=['Revenue growth','EBIT margin','Tax rate','Net reinvestment / sales','WACC','Terminal growth']
export function assumptions(y){
 return [5,y[17]==null?null:+(100*y[17]).toFixed(2),21,3,10,2.5]
}
export function value(revenue,inputs){
 if(!(revenue>0)||inputs.length!==6||!inputs.every(Number.isFinite))return null
 const [growth,margin,tax,invest,w,g]=inputs.map(v=>v/100)
 if(w<=g||w<=0||g<=-1||growth<=-1||tax<0||tax>1||inputs.some(x=>Math.abs(x)>500))return null
 const years=Array.from({length:5},(_,i)=>{
  const sales=revenue*(1+growth)**(i+1),nopat=sales*margin*(1-tax),fcff=nopat-sales*invest
  return [sales,nopat,fcff,fcff/(1+w)**(i+1)]
 })
 if(years[4][2]<=0)return null
 const pv=years.reduce((s,y)=>s+y[3],0),tv=years[4][2]*(1+g)/(w-g)/(1+w)**5
 return {years,pv,tv,ev:pv+tv}
}
export const offsets=[-1,-.5,0,.5,1]
export function grid(rev,a){return offsets.map(dw=>offsets.map(dg=>value(rev,[...a.slice(0,4),a[4]+dw,a[5]+dg])?.ev??null))}

export const caseNames=['Bear','Base','Bull']
export const bridgeLabels=['Cash + investments ($M)','Debt + other claims ($M)','Shares outstanding (M)','Reference price ($)']
export function scenarios(base){
 return [-1,0,1].map(k=>base.map((n,i)=>n==null?null:+(n+k*[2,2,0,0,-1,.5][i]).toFixed(4)))
}
export function bridgeDefaults(company){
 if(company===apple)return [35934+18763+77723,7979+12350+78328,14773.26,255.46]
 return [company.years.at(-1).v[4],null,company.shares??null,null]
}
export function compare(revenue,inputs,bridge){
 const v=value(revenue,inputs)
 const [cash,debt,shares,price]=bridge
 const equity=v&&Number.isFinite(cash)&&cash>=0&&Number.isFinite(debt)&&debt>=0?v.ev+cash-debt:null
 const perShare=equity!=null&&equity>=0&&Number.isFinite(shares)&&shares>0?equity/shares:null
 const change=perShare!=null&&Number.isFinite(price)&&price>0?perShare/price-1:null
 return {ev:v?.ev??null,equity,perShare,change}
}

import {archive} from './archive.js'
export function archived(query){
 const {pool,out}=archive
 const symbol=query==='GOOG'?'GOOGL':Object.keys(out).find(k=>k===query||String(out[k][0])===String(Number(query)))
 if(!symbol)return null
 const [,name,shares,records]=out[symbol]
 const years=records.map(([end,items])=>{
  const sources=items.map(s=>s?{val:s[0],url:pool[s[1]],tag:pool[s[2]],filed:pool[s[3]],form:pool[s[4]]}:null)
  return {end,sources,v:complete(sources.map(s=>s?.val??null))}
 })
 const defaults=symbol==='AAPL'&&years.at(-1).end==='2026-09-26'?{inputs:[36305+20417+80213,1997+9906+68208,shares,null],appleBridge:true}:{}
 return {...defaults,name,shares,cik:out[symbol][0],symbol:query==='GOOG'?query:symbol,years,origin:'SEC archive · latest filing '+years.flatMap(y=>y.sources.map(s=>s?.filed||'')).sort().at(-1)}
}
// Constant operating assumptions make EV proportional to each positive power of revenue growth.
export function impliedGrowth(rev,inputs,bridge){
 const [cash,debt,shares,price]=bridge
 if(!bridge.every(Number.isFinite)||cash<0||debt<0||!(price>0&&shares>0))return null
 const target=price*shares+debt-cash
 const ev=g=>value(rev,[g,...inputs.slice(1)])?.ev
 let low=-90,high=100
 if(!(ev(low)<=target&&target<=ev(high)))return null
 for(let i=0;i<55;i++){
  const mid=(low+high)/2
  if(ev(mid)<target)low=mid
  else high=mid
 }
 return (low+high)/2
}
export function peerFigures(d){
 const now=d.years.at(-1),prior=d.years.at(-2),v=now.v
 const days=(Date.parse(now.end)-Date.parse(prior?.end))/86400000
 const growth=days>=350&&days<=380&&prior.v[0]>0&&v[0]!=null?v[0]/prior.v[0]-1:null
 return [d.symbol,now.end,v[0],growth,v[17],v[18],v[20],v[3]>0&&v[11]!=null?v[11]/v[3]:null]
}
