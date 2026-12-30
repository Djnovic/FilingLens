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
