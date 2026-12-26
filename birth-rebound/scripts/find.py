import sys;sys.argv=['x','DT_1B8000G']
import runpy,pathlib
src=(pathlib.Path(__file__).parent/'fetch.py').read_text().split("for t in sys.argv[1:]")[0]
exec(src.replace("__file__",repr(str(pathlib.Path(__file__).parent/'fetch.py'))))
seen={}
for q in ['모의 연령별 출산율','합계출산율','출산순위별 출생','결혼생활기간별 출생','동거기간별 출생','월.분기.연간 인구동향','인구동향','출생','혼인']:
    d=req('statisticsSearch.do',method='getList',searchNm=q,orgId='101',resultCount='200')
    if not isinstance(d,list):print(q,d);continue
    for x in d:
        t=x.get('TBL_ID')
        if t in seen:continue
        seen[t]=1
        if '2026' in str(x.get('END_PRD_DE','')) or any(w in x.get('TBL_NM','') for w in('월','분기')):print(t,x.get('TBL_NM'),x.get('STRT_PRD_DE'),x.get('END_PRD_DE'))
