import sys;sys.argv=['x','DT_1B8000G']
import runpy,pathlib
src=(pathlib.Path(__file__).parent/'fetch.py').read_text().split("for t in sys.argv[1:]")[0]
exec(src.replace("__file__",repr(str(pathlib.Path(__file__).parent/'fetch.py'))))
seen={}
for q in ['모의 연령별 출산율 월 분기','시도 합계출산율 모의 연령별 출산율','결혼생활기간별 출생 분기','동거기간별 출산순위별 출생 분기','출산순위별 출생 월 분기','연령별 혼인 분기','월별 연령별 출산율']:
    d=req('statisticsSearch.do',method='getList',searchNm=q,orgId='101',resultCount='40')
    if not isinstance(d,list):print(q,d);continue
    for x in d:
        t=x.get('TBL_ID')
        if t in seen:continue
        seen[t]=1
        if str(x.get('END_PRD_DE','')).startswith('2026'):print(t,x.get('TBL_NM'),x.get('STRT_PRD_DE'),x.get('END_PRD_DE'))
