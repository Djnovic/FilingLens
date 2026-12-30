import {complete} from './model.js'
// Original annual reports present INR crore. Internal amounts always use millions.
const reports={
 INE009A01021:['Infosys Limited','https://www.infosys.com/investors/reports-filings/quarterly-results/2025-2026/q4/documents/consolidated/consol-fy26-annual-finstatement.pdf',
 [162990,49643,34424,26750,24455,97099,148903,42850,52700,96203,4812,35694,2237,-1946,-24161],
 [178650,53915,36254,29474,22201,103489,155967,52322,62670,93297,4902,33986,2727,1946,-39786],
 [222010,96210,4120.108168,null],'Operating profit and gross profit use the IFRS overview. Cash flows use Ind AS. Capex is net of disposals. Claims include leases and minority interests. Shares are the diluted weighted average.'],
 INE467B01029:['Tata Consultancy Services','https://www.tcs.com/content/dam/tcs/investor-relations/financial-statements/2025-26/ar/annual-report-2025-2026.pdf',
 [255324,null,62165,48797,8342,123011,159629,53001,63858,95771,5242,48908,3861,-2318,-47438],
 [267021,null,66838,49454,6417,135705,182372,60914,73894,108478,5560,52094,4037,-12845,-42133],
 [64170,112830,3618.09,null],'EBIT excludes exceptional items and other income. Capex includes PP&E and intangible purchases. Claims include leases, preference capital and minority interests. Approximate shares in millions.'],
 INE002A01018:['Reliance Industries','https://www.ril.com/ar2025-26/RIL_IAR%202026.pdf',
 [980136,null,112308,81309,106502,499270,1950121,453737,940495,1009626,53136,178703,139967,-137535,-31891],
 [1075675,null,121261,95754,145977,594249,2178140,541254,1092274,1085866,57688,192113,122916,-101089,-51549],
 [1459770,5798360,13532,null],'EBIT = pre-tax profit before associates plus finance costs less other income. Capex includes spectrum and intangibles. Claims include borrowings, leases and minority interests. Approximate shares in millions.']
}
export function snapshot(row){
 const entry=Object.hasOwn(reports,row[4])?reports[row[4]]:null
 if(!entry)return null
 const [name,url,prev,now,inputs,note]=entry
 return {name,symbol:row[1],currency:'INR',origin:'Annual reports',inputs,note,years:[prev,now].map((r,i)=>({end:(2025+i)+'-03-31',v:complete(r.map(n=>n==null?null:n*10)),sources:r.map((n,j)=>n==null?null:{tag:'Consolidated',form:'Annual report',url:row[4]==='INE009A01021'&&j<3?'https://www.infosys.com/investors/reports-filings/financials/profit-loss-data.html':url})}))}
}
export function numberCell(s){
 const t=String(s??'').trim().replace(/[,₹%\s]/g,'').replace(/^\((.*)\)$/,'-$1')
 return t&&Number.isFinite(Number(t))?Number(t):null
}
export function csv(text){
 const delimiter=text.split(/\r?\n/)[0].includes('\t')?'\t':','
 const out=[];let row=[],field='',quoted=false
 for(let i=0;i<=text.length;i++){
  const c=text[i]??'\n'
  if(c==='"'){
   if(quoted&&text[i+1]==='"'){field+='"';i++}
   else quoted=!quoted
  }else if(!quoted&&(c===delimiter||c==='\n')){
   row.push(field.trim());field=''
   if(c==='\n'){if(row.some(Boolean))out.push(row);row=[]}
  }else if(c!=='\r')field+=c
 }
 if(quoted||out.length<2||out[0].length<2)throw Error('Choose a CSV with column headings and company rows.')
 return out
}
export const keyName=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'')
export function importRows(text,rows){
 const [headers,...values]=csv(text),norm=headers.map(keyName)
 const col=(...keys)=>norm.findIndex(k=>keys.includes(k))
 const nse=col('NSECODE','NSESYMBOL','SYMBOL','NSE'),bse=col('BSECODE','BSE','SCRIPCODE'),name=col('NAME','COMPANY','COMPANYNAME'),isin=col('ISIN','ISINCODE')
 if(Math.max(nse,bse,name,isin)<0)throw Error('Include Name, NSE Code, BSE Code or ISIN in your export.')
 const byCode=new Map(),byName=new Map()
 const simple=s=>keyName(s).replace(/(LIMITED|LTD)$/,'')
 for(const r of rows){
  if(r[3])byCode.set('B'+r[3],r)
  if(r[0]==='NSE')byCode.set('N'+r[1],r)
  if(!byCode.has(r[4]))byCode.set(r[4],r)
  const k=simple(r[2]);if(!byName.has(k))byName.set(k,r)
  else if(byName.get(k)?.[4]!==r[4])byName.set(k,null)
 }
 return {headers,values:values.map(v=>{
  const r=byCode.get(v[isin])||byCode.get('N'+v[nse]?.toUpperCase())||byCode.get('B'+v[bse])||byName.get(simple(v[name]))
  return {row:r||['CSV',v[nse]||v[bse]||'',v[name]||'Unmatched',v[bse]||'',v[isin]||'',''],v}
 })}
}
export function readQuote(q,symbol,exchange){
 if(!q||q.symbol!==symbol||q.currency!==(exchange==='US'?'USD':'INR')||!(Number(q.close)>0)||!Number.isFinite(+q.close)||!/^\d{4}-\d\d-\d\d/.test(q.datetime))return null
 if(exchange!=='US'&&q.exchange!==exchange)return null
 return {price:+Number(q.close).toFixed(4),date:q.datetime.slice(0,10),source:'Twelve Data'}
}
export function fundamentals(row,parts){
 const [p,b,c]=parts
 const check=d=>d?.meta?.currency==='INR'&&d.meta.symbol===row[1]&&d.meta.exchange===row[0]
 if(!check(p)||!p.income_statement?.length)return null
 const pick=(d,key,end)=>check(d)?d[key]?.find(v=>v.fiscal_date===end):null
 const years=p.income_statement.filter(v=>/^\d{4}-\d\d-\d\d$/.test(v.fiscal_date)&&Number.isFinite(v.sales)).sort((x,y)=>x.fiscal_date.localeCompare(y.fiscal_date)).slice(-5).map(i=>{
  const end=i.fiscal_date,bs=pick(b,'balance_sheet',end),cf=pick(c,'cash_flow',end)
  const cash=bs?.assets?.current_assets,liab=bs?.liabilities
  const vals=[i.sales,i.gross_profit,i.operating_income,i.net_income,cash?.cash_and_cash_equivalents,cash?.total_current_assets,bs?.assets?.total_assets,liab?.current_liabilities?.total_current_liabilities,liab?.total_liabilities,bs?.shareholders_equity?.total_shareholders_equity,cf?.operating_activities?.depreciation,cf?.operating_activities?.operating_cash_flow,cf?.investing_activities?.capital_expenditures,cf?.investing_activities?.investing_cash_flow,cf?.financing_activities?.financing_cash_flow]
  const v=complete(vals.map((n,j)=>Number.isFinite(n)?(j===12?Math.abs(n):n)/1e6:null))
  const short=liab?.current_liabilities?.short_term_debt,long=liab?.non_current_liabilities?.long_term_debt
  return {end,v,inputs:[v[4],Number.isFinite(short)&&Number.isFinite(long)?(short+long)/1e6:null,i.diluted_shares_outstanding>0?i.diluted_shares_outstanding/1e6:null,null],sources:vals.map((n,j)=>Number.isFinite(n)?{tag:'Twelve Data',form:'Provider',url:'https://twelvedata.com/docs#'+(j<4?'income-statement':j<10?'balance-sheet':'cash-flow')}:null)}
 })
 return years.length?{symbol:row[1],name:row[2],currency:'INR',origin:'Twelve Data',years,inputs:years.at(-1).inputs,note:'Using annual provider data in INR. Shares use the diluted weighted average. Debt requires both short and long-term debt values. Check missing figures and minority claims.'}:null
}
// Parse a user-selected annual table copied from the browser, preserving empty cells.
export function pasted(row,text,previous){
 const map=new Map((previous?.origin==='Pasted tables'?previous.years:[]).map(y=>[y.end,{...y,v:[...y.v]}]))
 const months='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')
 let dates=[],recognized=0
 for(const line of text.replaceAll('\u00a0',' ').split(/\r?\n/)){
  const cells=line.split('\t').map(v=>v.trim())
  const annual=cells.map(s=>s.match(/^([A-Z][a-z]{2})\s+(20\d\d)(?:\s+\(S\))?$/))
  if(annual.some(Boolean)){
   const first=annual.findIndex(Boolean)
   dates=annual.slice(first).map(m=>m&&months.includes(m[1])?new Date(Date.UTC(+m[2],months.indexOf(m[1])+1,0)).toISOString().slice(0,10):null)
   if(new Set(dates.filter(Boolean).map(d=>d.slice(0,4))).size!==dates.filter(Boolean).length)dates=[]
   continue
  }
  const key=keyName(cells[0])
  if(!dates.length)continue
  dates.forEach((end,i)=>{
   const n=numberCell(cells[i+1])
   if(!end||n==null)return
   const y=map.get(end)||{end,v:Array(15).fill(null)}
   const ix=({SALES:0,REVENUE:0,NETPROFIT:3,TOTALASSETS:6,DEPRECIATION:10,CASHFROMOPERATINGACTIVITY:11,CASHFROMINVESTINGACTIVITY:13,CASHFROMFINANCINGACTIVITY:14})[key]
   if(ix!=null){y.v[ix]=n*10;recognized++}
   else if(key==='OPERATINGPROFIT')y.ebitda=n*10
   else if(key==='BORROWINGS')y.borrow=n*10
   else if(key==='EQUITYCAPITAL'||key==='SHARECAPITAL')y.capital=n*10
   else if(key==='RESERVES')y.reserves=n*10
   else if(key==='FIXEDASSETSPURCHASED')y.v[12]=Math.abs(n)*10
   else return
   map.set(end,y)
  })
 }
 if(!recognized)throw Error('Include the annual month/year header and rows such as Sales or Net Profit. Copy the table directly, including tabs.')
 const years=[...map.values()].sort((a,b)=>a.end.localeCompare(b.end)).map(y=>{
  if(y.ebitda!=null&&y.v[10]!=null)y.v[2]=y.ebitda-y.v[10]
  if(y.capital!=null&&y.reserves!=null)y.v[9]=y.capital+y.reserves
  if(y.v[6]!=null&&y.v[9]!=null)y.v[8]=y.v[6]-y.v[9]
  y.v=complete(y.v.slice(0,15))
  y.sources=y.v.slice(0,15).map(n=>n==null?null:{tag:'User input',url:'',form:'Pasted'})
  return y
 })
 return {name:row[2],symbol:row[1],origin:'Pasted tables',currency:'INR',years,inputs:[null,years.at(-1).borrow??null,null,null],note:'User-provided annual tables in crore. EBIT = operating profit less depreciation. Equity = capital plus reserves. Liabilities = assets less equity. Only explicit fixed asset purchases count as capex.'}
}

// Use an exported comparison price only for the explicitly selected CSV row.
export function csvQuote(headers,cells){
 const cols=headers.map(keyName)
 const i=cols.findIndex(s=>['CURRENTPRICE','CURRENTPRICERS','CMP','CMPRS','PRICE','LASTPRICE','LTP'].includes(s))
 const n=numberCell(cells[i])
 const date=cells[cols.findIndex(s=>['DATE','PRICEDATE','ASOF'].includes(s))]
 if(!(n>0))return null
 return {price:n,date:/^\d{4}-\d\d-\d\d$/.test(date)?date:'undated',source:'Imported CSV'}
}
