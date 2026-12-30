"""Create an independent IFRS supplement from the same SEC ZIP files as pack_us.py."""
import datetime, gzip, json, re, sys, zipfile
from pathlib import Path
root=Path(sys.argv[1])
out=Path('web/data')
ids={str(r[0]) for r in json.load(gzip.open(out/'issuers.gz'))}
ids-=json.load(gzip.open(out/'annual.gz'))[1].keys()
tags='Revenue GrossProfit ProfitLossFromOperatingActivities ProfitLoss CashAndCashEquivalents CurrentAssets Assets CurrentLiabilities Liabilities Equity AdjustmentsForDepreciationAndAmortisationExpense CashFlowsFromUsedInOperatingActivities PurchaseOfPropertyPlantAndEquipmentClassifiedAsInvestingActivities CashFlowsFromUsedInInvestingActivities CashFlowsFromUsedInFinancingActivities'.split()
index={s.encode():i for i,s in enumerate(tags)}
def day(s):return datetime.datetime.strptime(s,'%Y%m%d').date()
supp={}
for path in sorted(root.glob('20??q?.zip'),reverse=True):
 with zipfile.ZipFile(path) as z:
  docs={}
  for line in z.open('sub.txt'):
   r=line.decode(errors='replace').split('\t')
   if r[1] in ids and r[1] not in supp and r[25] in ('20-F','40-F','10-K') and r[28]=='FY':
    docs[r[0].encode()]=(r[1],r[26],r[29],r[25],{})
  print(path,len(docs),flush=True)
  for line in z.open('num.txt'):
   if line[:20] not in docs:continue
   acc,t,tax,end,q,u,seg,coreg,val,*_=line.split(b'\t')
   if t not in index or not tax.startswith((b'ifrs/',b'ifrs-full/')) or not re.fullmatch(b'[A-Z]{3}',u) or seg or coreg or not val:continue
   i=index[t]
   if q!=(b'0' if 4<=i<=9 else b'4'):continue
   cik,period,filed,form,units=docs[acc]
   end=end.decode()
   if end>period:continue
   v=units.setdefault(u.decode(),{}).setdefault(end,[None]*15)
   n=float(val)
   if i==12:n=abs(n)
   v[i]=[i,int(n) if n.is_integer() else n]
  for acc,(cik,period,filed,form,units) in docs.items():
   if cik in supp and supp[cik][1]>=filed:continue
   candidates=[]
   for unit,ys in units.items():
    if period not in ys:continue
    pts=[]
    for end,v in sorted(ys.items(),reverse=True):
     if not any(v[i] for i in (0,2,3,11)):continue
     if not pts and end!=period:break
     if pts and not 345<=(day(pts[-1][0])-day(end)).days<=385:continue
     pts.append([end,v])
     if len(pts)==3:break
    if pts:candidates.append((sum(bool(x) for _,v in pts for x in v),unit,pts[::-1]))
   if candidates:
    _,u,pts=max(candidates,key=lambda x:(x[0],x[1]=='USD'))
    supp[cik]=[acc.decode(),filed,form,pts,u]
  print(len(supp),flush=True)
assert supp
(out/'ifrs.gz').write_bytes(gzip.compress(json.dumps([tags,supp],separators=(',',':')).encode(),mtime=0))
