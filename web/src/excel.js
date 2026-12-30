import {bridgeDefaults,bridgeLabels,caseNames,compare,scenarios,value,grid,groups,ranges,names,labels,offsets} from './model.js'
// Minimal uncompressed ZIP with inline strings so imported text never executes as a formula.
function zip(entries){
 const enc=new TextEncoder(),local=[],central=[]
 let offset=0
 function nums(...args){return args.flatMap(([n,b])=>Array.from({length:b},(_,i)=>n>>>(i*8)&255))}
 for(const [name,text] of Object.entries(entries)){
  const path=enc.encode(name),data=enc.encode(text)
  let crc=-1
  for(const b of data){crc^=b;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
  const common=nums([20,2],[0,2],[0,2],[0,2],[33,2],[~crc,4],[data.length,4],[data.length,4],[path.length,2],[0,2])
  local.push(80,75,3,4,...common,...path)
  for(const b of data)local.push(b)
  central.push(80,75,1,2,20,0,...common,...Array(10).fill(0),...nums([offset,4]),...path)
  offset=local.length
 }
 const count=Object.keys(entries).length
 return new Uint8Array([...local,...central,80,75,5,6,...nums([0,4],[count,2],[count,2],[central.length,4],[local.length,4],[0,2])])
}
export function sheets(data,a,cases=scenarios(a),bridge=bridgeDefaults(data),selection=1,reference=null){
 const ys=data.years,rev=ys.at(-1).v[0],v=value(rev,a)
 const tabs={}
 groups.forEach((g,k)=>{
  const [start,end]=ranges[k]
  tabs[g]=[[data.name+' · USD millions',...ys.map(y=>y.end)],...names.slice(start,end).map((n,j)=>[n+(k===3&&j!==3?' (%)':''),...ys.map(y=>y.v[start+j]==null?null:y.v[start+j]*(k===3&&j!==3?100:1))])]
 })
 tabs.DCF=[['Illustrative DCF','USD millions'],['Base year',ys.at(-1).end],['Base revenue',rev],...labels.map((l,i)=>[l+' (%)',a[i]])]
 if(v){
  tabs.DCF.push(['Year','Revenue','NOPAT','FCFF','PV of FCFF'],...v.years.map((r,i)=>[i+1,...r]),['PV of terminal value',v.tv],['Enterprise value',v.ev])
  tabs.Sensitivity=[['WACC / growth (%)',...offsets.map(o=>o+a[5])],...grid(rev,a).map((r,i)=>[a[4]+offsets[i],...r])]
 }else tabs.DCF.push(['No valid valuation'])
 tabs.Sources=[['Metric','Period end','USD millions','Source','Filed','Form','SEC link'],...ys.flatMap(y=>y.sources.flatMap((s,i)=>s?[[names[i],y.end,y.v[i],s.tag,s.filed,s.form,s.url]]:[]))]
 tabs.Scenarios=[['Scenario comparison',...caseNames],...labels.map((l,i)=>[l+' (%)',...cases.map(c=>c[i])]),
  ...bridgeLabels.map((l,i)=>[l,bridge[i],bridge[i],bridge[i]]),
  ...['ev','equity','perShare','change'].map((key,i)=>[['Enterprise value ($M)','Equity value ($M)','Value per share ($)','Upside / downside (%)'][i],...cases.map(c=>{
    const n=compare(rev,c,bridge)[key]
    return n==null?null:n*(key==='change'?100:1)
  })]),['Selected case',caseNames[selection]],['Reference price',reference||(data.symbol==='AAPL'&&data.origin==='SEC snapshot'&&bridge[3]===255.46?'2025-09-26 close':'Manual input')],['Illustrative scenarios only']]
 if(data.currency&&data.currency!=='USD'){
  const unitName=data.currency+' millions'
  for(const rows of Object.values(tabs))for(const row of rows){
   if(typeof row[0]==='string')row[0]=row[0].replaceAll('USD millions',unitName).replaceAll('$',data.currency==='INR'?'₹':data.currency+' ')
  }
  tabs.Sources[0][2]=unitName;tabs.Sources[0][6]='Source link'
  tabs.Sources.push(['Basis',data.note||data.origin])
  tabs.DCF[0][1]=unitName
 }
 return tabs
}
function column(n){
 let s=''
 for(n++;n>0;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s
 return s
}
export function workbook(tabs){
 const x=s=>String(s).replace(/[\x00-\x08\x0b-\x1f]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 const schema='http://schemas.openxmlformats.org/',rel=schema+'officeDocument/2006/relationships',main=schema+'spreadsheetml/2006/main'
 const rs=c=>'<Relationships xmlns="'+schema+'package/2006/relationships">'+c+'</Relationships>'
 const relation=(i,t,p)=>'<Relationship Id="rId'+i+'" Type="'+rel+'/'+t+'" Target="'+p+'"/>'
 const files={'_rels/.rels':rs(relation(1,'officeDocument','xl/workbook.xml'))}
 let types='<Types xmlns="'+schema+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
 let book='<workbook xmlns="'+main+'" xmlns:r="'+rel+'"><sheets>',links=''
 const type=(f,t)=>'<Override PartName="/xl/'+f+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.'+t+'+xml"/>'
 Object.entries(tabs).forEach(([title,rows],i)=>{
  let n=i+1,f='worksheets/sheet'+n
  types+=type(f,'worksheet')
  links+=relation(n,'worksheet',f+'.xml')
  book+='<sheet name="'+title+'" sheetId="'+n+'" r:id="rId'+n+'"/>'
  files['xl/'+f+'.xml']='<worksheet xmlns="'+main+'"><cols><col min="1" max="1" width="36" customWidth="1"/><col min="2" max="32" width="21" customWidth="1"/></cols><sheetData>'+rows.map((r,j)=>'<row r="'+(j+1)+'">'+r.map((c,k)=>{
   const start='<c r="'+column(k)+(j+1)+'"'
   return c==null?'':Number.isFinite(c)?start+' s="2"><v>'+c+'</v></c>':start+' s="'+(j===0?1:0)+'" t="inlineStr"><is><t>'+x(c)+'</t></is></c>'
  }).join('')+'</row>').join('')+'</sheetData></worksheet>'
 })
 files['xl/styles.xml']='<styleSheet xmlns="'+main+'"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FFFFFFFF"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF692C43"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFill="1" applyFont="1"/><xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'
 files['[Content_Types].xml']=types+type('workbook','sheet.main')+type('styles','styles')+'</Types>'
 files['xl/_rels/workbook.xml.rels']=rs(links+relation(99,'styles','styles.xml'))
 files['xl/workbook.xml']=book+'</sheets></workbook>'
 return zip(files)
}
