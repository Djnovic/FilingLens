import test from 'node:test'
import assert from 'node:assert/strict'
import {apple,parse,assumptions,value,grid} from './src/model.js'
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
test('seven-sheet export',()=>{
 const tabs=sheets(apple,a)
 assert.equal(Object.keys(tabs).length,7)
 assert.equal(tabs.Sources.length,76)
 assert.equal(workbook(tabs)[0],80)
})
