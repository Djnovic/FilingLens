import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import filings from './api/filings.js'
import directory from './api/directory.js'

test('Vercel output contains the app with both server routes',()=>{
 execFileSync(process.execPath,['build.js','--vercel'],{cwd:'web'})
 const html=readFileSync('public/index.html','utf8')
 assert.ok(html.includes('/api/filings?q=') && html.includes('/api/directory'))
 assert.ok(!html.includes('/*APP*/'))
 new Function(html.split('<script type="module">')[1].split('</script>')[0])
})
test('Reject invalid lookup and unsupported methods',async()=>{
 assert.equal((await filings.fetch(new Request('https://localhost/api/filings?q=!'))).status,400)
 assert.equal((await directory.fetch(new Request('https://localhost/api/directory',{method:'POST'}))).status,405)
})

import {archived,impliedGrowth,peerFigures,compare,apple} from './web/src/model.js'
import {archive} from './web/src/archive.js'
import {workbook} from './web/src/excel.js'
test('Archive keeps annual source links and ticker/CIK identity',()=>{
 assert.equal(Object.keys(archive.out).length,12)
 for(const ticker of Object.keys(archive.out)){
  const d=archived(ticker)
  assert.equal(archived(String(d.cik)).symbol,ticker)
  assert.equal(d.years.length,5)
  for(const y of d.years)for(const s of y.sources)if(s)assert.ok(s.url.includes('/edgar/data/'+d.cik+'/'))
 }
 assert.equal(archived('0000789019').symbol,'MSFT')
 assert.equal(archived('UNKNOWN'),null)
})
test('Offline lookup uses labelled archives only when available',async t=>{
 t.mock.method(globalThis,'fetch',async()=>new Response(null,{status:503}))
 for(const [q,status] of [['MSFT',200],['0000789019',200],['111',502]]){
  const r=await filings.fetch(new Request('https://localhost/api/filings?q='+q))
  assert.equal(r.status,status)
  if(status===200)assert.match((await r.json()).origin,/SEC archive/)
 }
})
test('Reverse DCF recovers revenue growth from equity prices',()=>{
 for(const g of [-30,0,17,85]){
  const a=[g,25,20,2,10,2],bridge=[20,5,10,null]
  bridge[3]=compare(100,a,bridge).perShare
  assert.ok(Math.abs(impliedGrowth(100,a,bridge)-g)<1e-8)
  bridge[1]=null
  assert.equal(impliedGrowth(100,a,bridge),null)
 }
})
test('Peer growth excludes gaps and missing comparatives',()=>{
 assert.equal(peerFigures({...apple,years:[apple.years[0],apple.years[4]]})[3],null)
 assert.equal(peerFigures({...apple,years:apple.years.slice(-1)})[3],null)
 assert.ok(peerFigures(apple)[3]>0)
})
test('Wide screen workbooks use Excel coordinates beyond Z',()=>{
 const book=workbook({Listings:[Array(30).fill('Metric')]})
 assert.ok(Buffer.from(book).includes('r="AD1"'))
})

import {annualReport,stats} from './web/src/us.js'
import {gunzipSync} from 'node:zlib'
const bulk=k=>JSON.parse(gunzipSync(readFileSync('web/data/'+k+'.gz')))
test('SEC market directory and annual statements retain filing identity and correct units',()=>{
 const rows=bulk('issuers'),pack=bulk('annual')
 assert.ok(rows.length>10000)
 assert.equal(new Set(rows.map(r=>r[2])).size,rows.length)
 const byCik=new Map(rows.map(r=>[r[0],r]))
 assert.ok(Object.keys(pack[1]).length>5000)
 for(const [id,record] of Object.entries(pack[1])){
  assert.ok(byCik.has(+id))
  const d=annualReport(byCik.get(+id),pack)
  const [end,sales,net,margin,fcf]=stats(record),y=d.years.at(-1)
  assert.equal(y.end,end)
  assert.equal(y.v[0],sales)
  assert.equal(y.v[3],net)
  if(sales>0&&net!=null)assert.ok(Math.abs(y.v[18]-margin)<1e-7)
  if(fcf!=null)assert.ok(Math.abs(y.v[15]-fcf)<1e-6)
  for(const year of d.years){
   assert.ok(year.v.every(x=>x==null||Number.isFinite(x)))
   for(const s of year.sources)if(s){
    assert.ok(s.tag&&s.url.includes('/edgar/data/'+id+'/'))
    assert.ok(year.end<=s.filed)
   }
  }
 }
})
test('Dark-first build contains public attribution and crawl assets',()=>{
 const html=readFileSync('public/index.html','utf8')
 assert.match(html,/FilingLens by Djnovic/)
 assert.match(html,/color-scheme:dark/)
 assert.match(html,/application\/ld\+json/)
 assert.match(readFileSync('public/robots.txt','utf8'),/sitemap.xml/)
 assert.match(readFileSync('public/sitemap.xml','utf8'),/filinglens-xi.vercel.app/)
})

import {passages,compareText} from './web/src/evidence.js'
test('Reader preserves exact matches, page numbers, numeric changes and unmatched text',()=>{
 const now=passages(['The business has no outstanding debt.','We expect revenue growth of 18%. A new litigation risk arose.'])
 const prior=passages(['We expect revenue growth of 12%. The business has no outstanding debt. Staff worked from home.'])
 const pairs=compareText(now,prior)
 assert.deepEqual(pairs.map(x=>x.state),['Unchanged','Changed','Current only','Prior only'])
 assert.equal(pairs[1].now.page,1)
 assert.ok(pairs[1].now.topics.includes('Guidance'))
 assert.ok(pairs[2].now.topics.includes('Risk'))
 assert.equal(compareText(now,[])[0].state,'Current')
})
test('IFRS lines preserve native currencies, source dates and correct units',()=>{
 const pack=bulk('ifrs'),ids=new Map(bulk('issuers').map(r=>[String(r[0]),r]))
 const us=bulk('annual')[1]
 assert.ok(Object.keys(pack[1]).length>=500)
 const currencies=new Set()
 for(const [id,record] of Object.entries(pack[1])){
  assert.equal(us[id],undefined)
  const d=annualReport(ids.get(id),pack)
  assert.ok(d.ifrs)
  assert.match(d.currency,/^[A-Z]{3}$/)
  currencies.add(d.currency)
  for(const y of d.years){
   assert.ok(y.v.every(v=>v==null||Number.isFinite(v)))
   for(const s of y.sources)if(s)assert.ok(s.tag&&s.url.includes('/data/'+id+'/')&&s.filed>=y.end)
  }
  assert.equal(d.years.at(-1).v[0],stats(record)[1])
 }
 assert.ok(currencies.size>=20)
})
