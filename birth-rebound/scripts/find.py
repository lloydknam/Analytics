import pathlib
P=pathlib.Path(__file__).parent/'fetch.py'
exec(P.read_text().split("for t in sys.argv[1:]")[0].replace("__file__",repr(str(P))))
for t in ['DT_1SSFA056R','DT_1SSFA196R']:
    meta(t)
    for y in ('2018','2020','2022','2024','2026'):
        for n in (2,1,3):
            d=req('Param/statisticsParameterData.do',method='getList',orgId='101',tblId=t,prdSe='F',startPrdDe=y,endPrdDe=y,itmId='ALL',**{f'objL{i+1}':'ALL' for i in range(n)})
            if isinstance(d,list):break
        if not isinstance(d,list):print('KK',t,y,d);continue
        for x in d[:18]:print('KK',t,y,x.get('C1_NM'),x.get('C2_NM'),x.get('ITM_NM'),x.get('DT'))
