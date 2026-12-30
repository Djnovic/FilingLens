import {fetchBoard} from './src/directory.js'
import {writeFileSync} from 'node:fs'
const rows=[]
for(const exchange of ['NSE','BSE'])rows.push(...await fetchBoard(exchange))
writeFileSync('directory.json',JSON.stringify({rows,time:Date.now()}))
console.log(rows.length,'exchange listings',new Set(rows.map(r=>r[4])).size,'ISINs')
