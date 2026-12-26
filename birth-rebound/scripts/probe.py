"""KOSIS 통계표 탐색: 검색어별 표 목록과 후보 표의 분류·항목·수록기간을 출력한다."""
import os,json,urllib.request,urllib.parse,re,time
K=os.environ['KOSIS_API_KEY']
def get(path,**p):
    p.update(apiKey=K,format='json',jsonVD='Y')
    u='https://kosis.kr/openapi/'+path+'?'+urllib.parse.urlencode(p)
    for i in range(3):
        try:
            t=urllib.request.urlopen(u,timeout=60).read().decode('utf-8','replace')
            try:return json.loads(t)
            except Exception:return json.loads(re.sub(r'([{,])\s*([A-Za-z_0-9]+)\s*:',r'\1"\2":',t))
        except Exception as e: err=type(e).__name__; time.sleep(2)
    return {'err':err}
for q in ['장래인구추계 성 및 연령별 추계인구','장래인구추계 합계출산율 가정','장래인구추계 인구변동요인','모의 연령별 출산율','모의 연령별 출생 각세','결혼생활기간별 출생','동거기간별 출생','출산순위별 출생','월별 출생','연령별 혼인율','연령별 혼인 초혼','장래인구추계 연령별 출산율','혼인상태별 인구 연령별 여자','출생아수 합계출산율']:
    r=get('statisticsSearch.do',method='getList',searchNm=q,resultCount=25)
    print('##',q)
    if isinstance(r,list):
        for x in r: print(x.get('ORG_ID'),x.get('TBL_ID'),x.get('TBL_NM'),x.get('STRT_PRD_DE'),x.get('END_PRD_DE'),'|',x.get('MT_ATITLE','')[:70])
    else: print(r)
for t in ['DT_1BPA001','DT_1BPA002','DT_1BPA003','DT_1BPA101','DT_1BPA201','DT_1B8000F','DT_1B8000G','DT_1B81A01','DT_1B81A21','DT_1B81A17','DT_1B81A03','DT_1B81A16','DT_1B83A05','DT_1B83A35']:
    print('==',t,[x.get('PRD_SE','')+str(x.get('STRT_PRD_DE'))+'-'+str(x.get('END_PRD_DE')) for x in (get('statisticsData.do',method='getMeta',type='PRD',orgId='101',tblId=t) or []) if isinstance(x,dict)])
    r=get('statisticsData.do',method='getMeta',type='ITM',orgId='101',tblId=t)
    if isinstance(r,list):
        g={}
        for x in r:g.setdefault((x.get('OBJ_ID'),x.get('OBJ_NM')),[]).append(x.get('ITM_ID')+':'+x.get('ITM_NM'))
        for k,v in g.items(): print('  ',k,len(v),v[:14],v[-2:])
    else: print(r)
