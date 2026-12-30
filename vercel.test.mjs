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
