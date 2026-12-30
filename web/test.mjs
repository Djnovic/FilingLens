import test from 'node:test'
import assert from 'node:assert/strict'
import {bridgeDefaults,compare,scenarios,apple,parse,assumptions,value,grid} from './src/model.js'
import {workbook,sheets} from './src/excel.js'
const last=apple.years.at(-1).v,a=assumptions(last),rev=last[0]
test('balance sheets reconcile',()=>apple.years.forEach(y=>assert.equal(y.v[6],y.v[8]+y.v[9])))
test('cash outlay sign',()=>assert.equal(last[15],98767))
test('zero growth perpetuity',()=>assert.ok(Math.abs(value(100,[0,20,0,0,10,0]).ev-200)<1e-8))
test('invalid spread or missing input',()=>{
 assert.equal(value(100,[5,20,25,2,3,3]),null)
 assert.equal(value(100,[5,null,25,2,9,3]),null)
})
test('sensitivity centre and direction',()=>{
 const g=grid(rev,a)
 assert.equal(g[2][2],value(rev,a).ev)
 assert.ok(g[1][2]>g[2][2]&&g[2][3]>g[2][2])
})
test('annual selection, amendments, missing facts and traceability',()=>{
 const f={start:'2023-01-01',end:'2023-12-31',filed:'2024-01-12',val:1e6,form:'10-K',accn:'0000000001-24-000001'}
 const result=parse({cik:1,facts:{'us-gaap':{Revenues:{units:{USD:[f,{...f,val:2e6,filed:'2024-02-01',form:'10-K/A'},{...f,val:5e6,filed:'2024-03-01',start:'2023-10-01'}]}}}}}).years[0]
 assert.equal(result.v[0],2)
 assert.equal(result.v[15],null)
 assert.match(result.sources[0].url,/000000000124000001\//)
})
test('eight-sheet export',()=>{
 const tabs=sheets(apple,a)
 assert.equal(Object.keys(tabs).length,8)
 assert.equal(tabs.Sources.length,76)
 assert.equal(workbook(tabs)[0],80)
})
test('per-share bridge and downside',()=>{
 const c=compare(100,[0,20,0,0,10,0],[10,30,10,20])
 assert.ok(Math.abs(c.perShare-18)<1e-8&&Math.abs(c.change+.1)<1e-8)
})
test('missing inputs never default to zero',()=>{
 assert.equal(compare(rev,a,[0,null,10,12]).perShare,null)
 assert.equal(compare(rev,a,[0,0,0,12]).change,null)
 assert.equal(compare(rev,a,[0,0,10,0]).change,null)
})
test('case ordering, base inputs and export',()=>{
 const b=bridgeDefaults(apple),cases=scenarios(a)
 const vals=cases.map(c=>compare(rev,c,b).perShare)
 assert.ok(vals[0]<vals[1]&&vals[1]<vals[2])
 assert.deepEqual(b,[132420,98657,14773.26,255.46])
 assert.deepEqual(sheets(apple,a).Scenarios[13].slice(1),vals)
})

import {snapshot,pasted,readQuote,importRows,csvQuote,fundamentals} from './src/india.js'
import {directoryRows} from './src/directory.js'
const small=['NSE','KCK','KCK INDUSTRIES LTD','','INE0J1E01027','SM']
const infy=['BSE','INFY','Infosys','500209','INE009A01021','A']
test('SME rows are eligible and bonds are excluded',()=>{
 const row={segment:'NSE_EQ',trading_symbol:'KCK',instrument_type:'SM',isin:small[4],name:small[2]}
 assert.deepEqual(directoryRows([row,{...row,instrument_type:'N1'}],'NSE'),[small])
})
test('CSV join by BSE code and NSE symbol, preserve unmatched companies',()=>{
 const x=importRows('Name,BSE Code,NSE Code,Current Price\n"INFY, Limited",500209,,"1,234.56"\nKCK,,KCK,0\nOther,,,15',[infy,small])
 assert.equal(x.values.length,3)
 assert.equal(x.values[0].row,infy)
 assert.equal(x.values[1].row,small)
 assert.equal(x.values[2].row[0],'CSV')
 assert.equal(csvQuote(x.headers,x.values[0].v).price,1234.56)
 assert.equal(csvQuote(x.headers,x.values[1].v),null)
})
test('Do not mix currencies, exchanges or tickers',()=>{
 const q={symbol:'INFY',currency:'INR',exchange:'NSE',close:'111',datetime:'2026-01-10'}
 assert.equal(readQuote(q,'INFY','NSE').price,111)
 assert.equal(readQuote(q,'INFY','BSE'),null)
 assert.equal(readQuote(q,'INFY','US'),null)
 assert.equal(readQuote(q,'INFY1','NSE'),null)
})
test('Annual INR crore tables merge by year, ignore TTM and derive EBIT',()=>{
 const x=pasted(small,'\tMar 2024\tMar 2025\tTTM\nSales +\t90\t100\t120\nOperating Profit\t18\t20\t10\nDepreciation\t2\t4\t3')
 const y=pasted(small,'\tMar 2025\nCash from Operating Activity +\t20\nFixed assets purchased\t-6',x)
 assert.equal(y.years.length,2)
 assert.equal(y.years[1].v[0],1000)
 assert.equal(y.years[1].v[2],160)
 assert.equal(y.years[1].v[15],140)
 assert.equal(y.years[0].v[15],null)
})
test('Reject quarterly rows',()=>assert.throws(()=>pasted(small,'\tMar 2025\tJun 2025\nSales\t3\t2')))
test('Indian workbook carries rupees and source date',()=>{
 const company=snapshot(infy)
 const tabs=sheets(company,a,scenarios(a),company.inputs,1,'Test · 2026-03-31')
 assert.equal(tabs.DCF[0][1],'INR millions')
 assert.equal(tabs['Income statement'][1][2],1786500)
 assert.equal(tabs.Scenarios[16][1],'Test · 2026-03-31')
 assert.ok(tabs.Scenarios[13][0].includes('₹'))
})
test('Provider mismatches are dropped even with a valid ticker',()=>{
 const p={meta:{symbol:'KCK',currency:'INR',exchange:'NSE'},income_statement:[{fiscal_date:'2025-03-31',sales:10000000}]}
 assert.equal(fundamentals(small,[p]).years[0].v[0],10)
 p.meta.currency='USD'
 assert.equal(fundamentals(small,[p]),null)
})
