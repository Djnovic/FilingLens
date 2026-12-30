// Decode only the report being inspected. Keep SEC accession numbers as strings.
import {complete} from './model.js'
const iso=s=>s.slice(0,4)+'-'+s.slice(4,6)+'-'+s.slice(6)
export function annualReport(row,pack){
 const [cik,name,symbol]=row
 const record=pack[1][cik]
 if(!record)return null
 const [acc,filed,form,periods,currency='USD']=record
 const url='https://www.sec.gov/Archives/edgar/data/'+cik+'/'+acc.replaceAll('-','')+'/'+acc+'-index.html'
 const years=periods.map(([end,values])=>{
  const sources=values.map(x=>x?{url,filed:iso(filed),form,tag:pack[0][x[0]]}:null)
  return {end:iso(end),sources,v:complete(values.map(x=>x?x[1]/1e6:null))}
 })
 return {cik,symbol,name,years,currency,ifrs:!!record[4],origin:'SEC '+(record[4]?'IFRS · ':'')+form+' · filed '+iso(filed),bulk:true}
}
export function stats(record){
 if(!record)return []
 const [end,values]=record[3].at(-1)
 const sales=values[0]?.[1],profit=values[3]?.[1],cfo=values[11]?.[1],capex=values[12]?.[1]
 const mil=n=>n==null?null:n/1e6
 return [iso(end),mil(sales),mil(profit),sales>0&&profit!=null?profit/sales:null,cfo!=null&&capex!=null?mil(cfo-capex):null]
}
