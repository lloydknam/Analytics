import pathlib,csv
P=pathlib.Path(__file__).parent/'fetch.py'
exec(P.read_text().split("for t in sys.argv[1:]")[0].replace("__file__",repr(str(P))))
for t in ['DT_1B04006','DT_1B040M1']:meta(t)
rows=[]
for t in ['DT_1B04006']:
    for y in range(2022,2027):
        for a,b in((1,3),(4,6),(7,9),(10,12)):
            for itm in ('T4','ALL'):
                d=req('Param/statisticsParameterData.do',method='getList',orgId='101',tblId=t,prdSe='M',startPrdDe=f'{y}{a:02d}',endPrdDe=f'{y}{b:02d}',itmId=itm,objL1='00',objL2='ALL')
                if isinstance(d,list):break
            if not isinstance(d,list):print('KK',t,y,a,d);continue
            if y==2022 and a==1:print('KK',d[:3])
            for x in d:rows.append([x['PRD_DE'],x.get('C2_NM'),x.get('ITM_NM'),x.get('DT')])
print('KK rows',len(rows),rows[:2],rows[-2:],sorted(set(r[2] for r in rows)))
with open(OUT/'reg_pop.csv','w',newline='') as f:
    w=csv.writer(f);w.writerow(['prd','age','item','value']);w.writerows(r for r in rows if '여' in (r[2] or ''))
