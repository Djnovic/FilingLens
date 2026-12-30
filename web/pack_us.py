"""Run python web/pack_us.py <folder> from repo root with SEC ticker JSON and quarterly SEC financial statement ZIPs."""
from pathlib import Path
import json,zipfile,sys,datetime,gzip,re
base=Path(sys.argv[1])
out=Path('web/data')
out.mkdir(exist_ok=True)
def save(name,obj):
 data=json.dumps(obj,ensure_ascii=False,separators=(',',':')).encode()
 buf=gzip.compress(data,compresslevel=9,mtime=0)
 (out/(name+'.gz')).write_bytes(buf)
 print(name,len(obj),len(buf),flush=True)
rows=json.loads((base/'company_tickers_exchange.json').read_text())['data']
assert all(isinstance(c,int) and t and n for c,n,t,x in rows)
ids={str(r[0]) for r in rows}
tags=re.search(r'const tags=(.*)',Path('web/src/model.js').read_text())[1].replace("'",'"')
tags=json.loads(tags)
tags[12]+=' PaymentsToAcquireProductiveAssets'
labels=[t for group in tags for t in group.split()]
lookup={t.encode():(i,labels.index(t)) for i,group in enumerate(tags) for t in group.split()}
def date(s):return datetime.datetime.strptime(s,'%Y%m%d').date()
latest={}
for path in sorted(base.glob('20??q?.zip'),reverse=True):
 if not zipfile.is_zipfile(path):continue
 z=zipfile.ZipFile(path)
 docs={}
 for line in z.open('sub.txt'):
  info=line.decode(errors='replace').strip().split('\t')
  adsh,cik=info[:2]
  if cik not in ids or cik in latest or info[25] not in ('10-K','20-F','40-F') or info[28]!='FY':continue
  docs[adsh.encode()]=[cik,info[26],info[29],info[25],{}]
 print(path,len(docs),flush=True)
 for line in z.open('num.txt'):
  if line[:20] not in docs:continue
  a,t,tax,end,q,u,seg,coreg,val,*_=line.split(b'\t')
  if t not in lookup or u!=b'USD' or seg or coreg or not val or not tax.startswith(b'us-gaap/'):continue
  i,k=lookup[t]
  if q!=(b'0' if 4<=i<=9 else b'4'):continue
  cik,period,filed,form,years=docs[a]
  end=end.decode()
  if end>period:continue
  v=years.setdefault(end,[None]*15)
  if v[i] is None or k<v[i][0]:v[i]=[k,float(val)]
 for a,(cik,period,filed,form,years) in docs.items():
  if cik in latest and latest[cik][1]>=filed:continue
  points=[]
  for end,v in sorted(years.items(),reverse=True):
   if not any(v[i] for i in [0,2,3,11]):continue
   if not points and end!=period:break
   if points and not 345<=(date(points[-1][0])-date(end)).days<=385:continue
   points.append([end,[None if x is None else [x[0],int(x[1]) if x[1].is_integer() else x[1]] for x in v]])
   if len(points)==3:break
  if points:latest[cik]=[a.decode(),filed,form,points[::-1]]
 print('reports',len(latest),flush=True)
save('issuers',rows)
save('annual',[labels,latest])
