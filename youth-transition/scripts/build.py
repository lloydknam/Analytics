"""raw.txt(원문 통계표) → data.json, youth_transition.csv. 검사와 파생값 출력 포함."""
import json,csv,pathlib
D=pathlib.Path(__file__).resolve().parent.parent/'data'
N=dict(esc='등록미취업 탈출률',exit='등록취업 이탈률',hin='고소득계층 진입률',qin='양질의 일자리계층 진입률',nstay='등록미취업 지속률',lstay='저소득계층 지속률',ustay='고용 불안정 저소득계층 지속률',estay='등록취업 지속률',hstay='고소득계층 지속률',qstay='양질의 일자리계층 지속률')
R={}
for l in (D/'raw.txt').read_text().splitlines():
    if not l or l[0]=='#':continue
    k,g,s,v=l.split('|');v=[float(x) for x in v.split()]
    assert len(v)==7,l
    assert (k,g,s) not in R,l
    R[k,g,s]=v
bad=0
for (k,g,s),v in R.items():
    if k.endswith('stay') and any(a<=b for a,b in zip(v,v[1:])):print('지속률 역전',k,g,s);bad+=1
    if s=='T' and (k,g,'M') in R:
        for t,m,f in zip(v,R[k,g,'M'],R[k,g,'F']):
            if not min(m,f)-.05<=t<=max(m,f)+.05:print('전체가 남녀 범위 밖',k,g,t,m,f);bad+=1
# 인원표(십만 명): 원문 4쪽. out=탈출 행, inn=이탈 행으로 적힌 값
stay=[93.0,95.4,97.1,95.5,96.1,96.5,95.3];rowA=[6.4,6.3,6.4,5.5,4.9,4.9,4.7];rowB=[8.1,7.7,7.2,7.6,7.0,5.9,5.5];ns=[15.0,13.9,13.6,12.4,10.9,10.0,9.4]
print('원문 행 이름대로 / 바꿔서 계산한 탈출률, 이탈률 vs 발표')
for i in range(7):
    a,b=rowA[i],rowB[i]
    print(f"{2018+i} 탈출 {a/(a+ns[i])*100:.1f} / {b/(b+ns[i])*100:.1f} vs {R['esc','전국','T'][i]}   이탈 {b/(b+stay[i])*100:.1f} / {a/(a+stay[i])*100:.1f} vs {R['exit','전국','T'][i]}")
out={}
for (k,g,s),v in R.items():out.setdefault(k,{}).setdefault(g,{})[s]=v
(D/'data.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':')))
with open(D/'youth_transition.csv','w',newline='',encoding='utf-8-sig') as f:
    w=csv.writer(f);w.writerow(['지표','구분','성별','연도','값(%)'])
    for (k,g,s),v in R.items():
        for i,x in enumerate(v):w.writerow([N[k],g,dict(T='전체',M='남자',F='여자')[s],2018+i,x])
print(len(R),'행',len(R)*7,'값, 문제',bad)
if __name__=='__main__':
    hz=lambda v:[round((1-b/a)*100,1) for a,b in zip([100]+v,v)]
    for k in('nstay','lstay','ustay','hstay','estay'):
        print(k,*[(s,hz(R[k,'전국',s])) for s in'TMF'])
    ss=lambda e,x:x/(x+e)*100
    for g in('전국','수도권','중부권','대경권','동남권','서남권'):
        print(g,*[(s,round(ss(R['esc',g,s][0],R['exit',g,s][0]),1),round(ss(R['esc',g,s][6],R['exit',g,s][6]),1)) for s in'TMF'])
    e,x=R['esc','전국','T'],R['exit','전국','T']
    d=ss(e[0],x[0])-ss(e[6],x[6]);sx=((ss(e[0],x[0])-ss(e[0],x[6]))+(ss(e[6],x[0])-ss(e[6],x[6])))/2
    print('정상상태 하락',round(d,2),'이탈 기여',round(sx/d*100))
    for k in('esc','qin'):
        print(k,'이동 프리미엄',[round(a-b,1) for a,b in zip(R[k,'수도권으로 이동','T'],R[k,'비수도권 잔류','T'])],[round(a-b,1) for a,b in zip(R[k,'비수도권으로 이동','T'],R[k,'수도권','T'])])
    for k in N:print(k,'성별격차',[round(a-b,1) for a,b in zip(R[k,'전국','M'],R[k,'전국','F'])])
    for g in('수도권','중부권','대경권','동남권','서남권'):print(g,'남-여 양질진입',round(R['qin',g,'M'][6]-R['qin',g,'F'][6],1),'취업지속',round(R['estay',g,'M'][6]-R['estay',g,'F'][6],1))
