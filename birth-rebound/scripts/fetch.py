"""KOSIS에서 출생·혼인·장래인구추계 표를 받아 birth-rebound/data/raw/<표>.csv 로 저장한다.
열: prd, 분류코드1..n, 분류이름1..n, item, value. 인증키는 환경변수 KOSIS_API_KEY."""
import os,json,csv,time,pathlib,urllib.request,urllib.parse,sys
K=os.environ['KOSIS_API_KEY'];OUT=pathlib.Path(__file__).resolve().parent.parent/'data/raw';OUT.mkdir(parents=True,exist_ok=True)
def req(path,**p):
    p.update(apiKey=K,format='json',jsonVD='Y');u='https://kosis.kr/openapi/'+path+'?'+urllib.parse.urlencode(p);e=None
    for i in range(4):
        try:
            d=json.loads(urllib.request.urlopen(u,timeout=120).read().decode())
            if isinstance(d,dict) and str(d.get('err'))=='40':time.sleep(65);continue
            return d
        except Exception as x:e=type(x).__name__;time.sleep(3)
    return {'err':e}
def grab(t,prd,spans,objs,keep=None):
    rows=[]
    for a,b in spans:
        d=req('Param/statisticsParameterData.do',method='getList',orgId='101',tblId=t,prdSe=prd,startPrdDe=a,endPrdDe=b,itmId='ALL',**{f'objL{i+1}':o for i,o in enumerate(objs)})
        if not isinstance(d,list):print('!!',t,a,b,d);continue
        for x in d:
            n=len(objs);rows.append([x['PRD_DE']]+[x.get(f'C{i+1}') for i in range(n)]+[(x.get(f'C{i+1}_NM') or '').split(' 추계(')[0] for i in range(n)]+[x.get('ITM_NM'),x.get('DT')])
    if keep:rows=[r for r in rows if keep(r) and ' - ' not in r[6]]
    if rows:
        n=len(objs)
        with open(OUT/f'{t}.csv','w',newline='') as f:
            w=csv.writer(f);w.writerow(['prd']+[f'c{i+1}' for i in range(n)]+[f'n{i+1}' for i in range(n)]+['item','value']);w.writerows(rows)
    print(t,len(rows),rows[:1],rows[-1:])
def meta(t):
    d=req('statisticsData.do',method='getMeta',type='ITM',orgId='101',tblId=t);g={}
    if not isinstance(d,list):print(t,d);return
    for x in d:g.setdefault((x.get('OBJ_ID'),x.get('OBJ_NM')),[]).append(str(x.get('ITM_ID'))+':'+str(x.get('ITM_NM')))
    print('==',t)
    for k,v in g.items():print('  ',k,len(v),v[:40])
for t in sys.argv[1:] or ['DT_1BPA102','DT_1BPA004','DT_1B81A22','DT_1B80A01','DT_1B81A08','DT_1B83A06','DT_1B83A02']:meta(t)
dec=lambda a,b,s:[(y,min(y+s-1,b)) for y in range(a,b+1,s)]
grab('DT_1BPA001','Y',dec(1960,2075,29),['1','ALL','ALL'],keep=lambda r:r[2]!='0' and (r[6].endswith('세') or r[3]=='440'))
grab('DT_1BPA101','Y',[(1970,2075)],['ALL'])
grab('DT_1BPA102','Y',dec(2025,2075,17),['ALL','ALL'])
grab('DT_1BPA004','Y',dec(2025,2075,17),['ALL','ALL'])
grab('DT_1B8000F','Y',[(1970,2025)],['ALL'])
grab('DT_1B8000G','M',[(f'{y}01',f'{min(y+9,2026)}12') for y in range(1981,2027,10)],['00','ALL'])
grab('DT_1B81A22','Y',dec(1993,2025,11),['ALL'])
grab('DT_1B80A01','Y',dec(1981,2025,5),['0','ALL','ALL'])
grab('DT_1B81A08','Y',dec(1993,2025,8),['00','ALL','ALL'])
grab('DT_1B81A12','Y',dec(1993,2025,4),['00','ALL','ALL'])
grab('DT_1B83A06','Y',dec(1990,2025,9),['00','ALL'])
grab('DT_1B83A02','Y',dec(1990,2025,6),['000','ALL'])

# 주민등록 여성 인구(한 살 단위, 매월)
rows=[]
for y in range(2022,2027):
    for a in(1,4,7,10):
        d=req('Param/statisticsParameterData.do',method='getList',orgId='101',tblId='DT_1B04006',prdSe='M',startPrdDe=f'{y}{a:02d}',endPrdDe=f'{y}{a+2:02d}',itmId='T4',objL1='00',objL2='ALL')
        if isinstance(d,list):rows+=[[x['PRD_DE'],x.get('C2_NM'),x.get('ITM_NM'),x.get('DT')] for x in d]
if rows:
    with open(OUT/'DT_1B04006.csv','w',newline='') as f:w=csv.writer(f);w.writerow(['prd','age','item','value']);w.writerows(rows)
print('DT_1B04006',len(rows))
