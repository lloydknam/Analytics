"""원자료(data/raw)로 분해 계산을 하고 data/data.json, data/birth_rebound.csv 를 만든 뒤 index.html 에 넣는다."""
import json,re,csv,pathlib
import numpy as np,pandas as pd
R=pathlib.Path(__file__).resolve().parent.parent;rd=lambda t:pd.read_csv(R/f'data/raw/{t}.csv',dtype=str)
num=lambda s:pd.to_numeric(s,errors='coerce')
# 1) 추계인구(남녀 각세)
p=rd('DT_1BPA001').assign(v=lambda d:num(d.value),y=lambda d:d.prd.astype(int),a=lambda d:d.n3.str.extract(r'(\d+)')[0].astype(int))
N={s:p[p.c2==s].pivot(index='a',columns='y',values='v') for s in '12'};W=N['2'];Y=list(W.columns)
assert len(W)==101 and Y==list(range(1960,2076))
# 2) 출생: 모의 각세, 각세 출산율
b=rd('DT_1B80A01');b=b[(b.c3=='00')&b.n2.str.match(r'^\d+세$')];B=b.assign(v=num(b.value),y=b.prd.astype(int),a=b.n2.str[:-1].astype(int)).pivot(index='a',columns='y',values='v').fillna(0).loc[15:49]
f=rd('DT_1B81A22');F=f.assign(v=num(f.value),y=f.prd.astype(int),a=f.item.str.extract(r'(\d+)세')[0].astype(int)).pivot(index='a',columns='y',values='v')
P=(B/F*1000);P=P.where(F>=1,W.loc[15:49,P.columns])   # 공표 출산율의 분모(주민등록 연앙인구)를 되돌린 값
G=[('15~29세',15,29),('30~34세',30,34),('35~39세',35,39),('40세 이상',40,49)]
def kit(D,y0,y1):
    r0,r1=B[y0]/D[y0],B[y1]/D[y1]
    s=(D[y1]-D[y0])*(r0+r1)/2;q=(r1-r0)*(D[y0]+D[y1])/2
    assert abs(s.sum()+q.sum()-(B[y1].sum()-B[y0].sum()))<1e-6
    return s,q
per=[(2015,2023),(2023,2024),(2024,2025),(2023,2025)];dec={}
for y0,y1 in per:
    s,q=kit(P,y0,y1);s2,_=kit(W.loc[15:49],y0,y1)
    dec[f'{y0}-{y1}']=dict(s=[round(s.loc[a:c].sum()) for _,a,c in G],r=[round(q.loc[a:c].sum()) for _,a,c in G],S=round(s.sum()),R=round(q.sum()),S2=round(s2.sum()))
# 3) 월별 출생·혼인과 결혼기간별 출생
g=rd('DT_1B8000G').assign(v=lambda d:num(d.value));bm=g[g.c2=='10'].set_index('prd').v.sort_index();mm=g[g.c2=='20'].set_index('prd').v.sort_index()
d=rd('DT_1B81A08');d=d[d.c2=='00'];D=d.assign(v=num(d.value),y=d.prd.astype(int)).pivot(index='c3',columns='y',values='v')
ix={k:i for i,k in enumerate(mm.index)};M=mm.values
def expo(y,i):  # 결혼 i년 차 부부의 연평균 수: 매월 시점의 직전 12i~12i+12개월 혼인
    s=0
    for mo in range(1,13):
        a=ix[f'{y}{mo:02d}']-12*i;s+=(M[a]+M[a-12])/2+M[a-11:a].sum()
    return s/12
ys=range(2005,2026);E=pd.DataFrame({y:[expo(y,i) for i in range(10)] for y in ys})
BD=D.loc[['01','03','06','09','12','15','18','21','24','27'],list(ys)].reset_index(drop=True);Rt=BD/E
def couple(a,c):
    q=((E[c]-E[a])*(Rt[a]+Rt[c])/2);w=((Rt[c]-Rt[a])*(E[a]+E[c])/2)
    late=D.loc[['30','40','50'],c].sum()-D.loc[['30','40','50'],a].sum();non=D.loc['95',c]-D.loc['95',a];tot=D.loc['00',c]-D.loc['00',a]
    assert abs(q.sum()+w.sum()+late+non-tot)<1
    return dict(q=round(q.sum()),w=round(w.sum()+late),n=int(non),t=int(tot)),w
cp,w=couple(2023,2025);cum=Rt.sum()
back=float((np.minimum(Rt[2025],np.maximum(Rt[2019],Rt[2023]))-Rt[2023]).clip(lower=0).mul((E[2023]+E[2025])/2).sum()/w.sum())
# 4) 혼인: 연령구조 대 혼인율
h=rd('DT_1B83A02');H=h.assign(v=num(h.value),y=h.prd.astype(int)).pivot(index='n2',columns='y',values='v')
ag={f'{a}세':[a] for a in range(15,40)};ag.update({f'{a} - {a+4}세':list(range(a,a+5)) for a in(40,45,50,55)})
PP=pd.DataFrame({k:W.loc[v].sum() for k,v in ag.items()}).T;r=H.loc[list(ag)]/PP[H.columns]
ms=((PP[2025]-PP[2022])*(r[2022]+r[2025])/2).sum();mr=((r[2025]-r[2022])*(PP[2022]+PP[2025])/2).sum()
std=r.mul(PP[2019],axis=0).sum()
# 4-1) 코로나로 미룬 결혼: 표준화 혼인율의 2019년 이전 추세를 이어 '코로나가 없었을 때'를 만들고, 결손을 이후 초과분이 먼저 메운다고 놓는다
MY=mm.groupby(mm.index.str[:4]).sum();MY.index=MY.index.astype(int);keep=M.copy()
def delay(a0,slow=1.0):
    k,_=np.polyfit(range(a0,2020),np.log(std.loc[a0:2019]),1);c=np.polyval(np.polyfit(range(a0,2020),np.log(std.loc[a0:2019]),1),2019)
    if slow!=1:c=np.log(std[2019])
    T={y:MY[y]*np.exp(c+k*slow*(y-2019))/std[y] for y in range(2020,2026)};d=D0=0;C={}
    for y,t in T.items():
        g=MY[y]-t
        if g<0:d-=g;D0-=g;C[y]=MY[y]
        else:u=min(g,d);d-=u;C[y]=t+u
    def ex(P):
        global M
        M=np.array([v*(P[int(q[:4])]/MY[int(q[:4])] if int(q[:4]) in P else 1) for q,v in zip(mm.index,keep)])
        o=pd.DataFrame({y:[expo(y,i) for i in range(10)] for y in(2023,2025)});M=keep;return (o[2025]-o[2023])*(Rt[2023]+Rt[2025])/2
    e=ex(C)-ex(T);return T,D0,d,e
T0,D0,left,de=delay(2012);tot=cp['t']
x3=np.log(mm).diff(12).rolling(3,center=True).mean();y3=np.log(bm).diff(12).rolling(3,center=True).mean()
lag=[round(float(pd.concat([x3.shift(k),y3],axis=1).loc['201901':'202610'].dropna().corr().iloc[0,1]),2) for k in range(37)]
cv=dict(m=[int(MY[y]) for y in range(2012,2026)],T=[round(v) for v in T0.values()],D0=round(D0),left=round(left),de=[round(v) for v in de],sum=round(de.sum()),pct=round(de.sum()/tot*100),
 rng=[round(delay(a)[3].sum()/tot*100) for a in(2012,2013,2014,2015,2016)],mild=round(delay(2010)[3].sum()/tot*100),half=round(delay(2012,.5)[3].sum()/tot*100),flat=round(delay(2012,0.0)[3].sum()/tot*100),
 bd=[int(v) for v in BD[2025]-BD[2023]],new=round((BD.loc[:1,2025]-BD.loc[:1,2023]).sum()/tot*100),lag=lag)
# 5) 세대 메아리: (가) 출산율을 묶고 여성 수만 움직인 연쇄지수, (나) 1991~2001년생의 볼록한 부분이 없었을 때
W5=W.loc[15:49];rr={y:B[min(y,2025)]/W5[min(y,2025)] for y in range(1981,2051)};wave={}
for y in range(1982,2051):
    m=(rr[y]+rr[y-1])/2;wave[y]=float(((W5[y]*m).sum()/(W5[y-1]*m).sum()-1)*100)
def echo(lo,hi,y):  # lo·hi년생 사이 세대의 크기를 매끄럽게 이어(로그 보간) 실제와 비교
    A,Z=W.loc[y-lo,y],W.loc[y-hi,y];return sum((W.loc[y-c,y]-A*(Z/A)**((c-lo)/(hi-lo)))*rr[y][y-c] for c in range(lo+1,hi) if 15<=y-c<=49)
EV=[(1990,2002),(1990,1999),(1990,2001),(1987,2004),(1989,2003)];inc=B[2025].sum()-B[2023].sum()
def mo(y0,y1,a,b):
    q=[(y-k,B.loc[k,y]) for y in range(y0,y1+1) for k in B.index];return round(sum(v for c,v in q if a<=c<=b)/sum(v for _,v in q)*100)
ec=dict(wave=[round(wave[y],2) for y in range(1982,2051)],gain=[round(echo(1987,2004,y)) for y in range(2017,2046)],add=round(echo(1990,2002,2025)-echo(1990,2002,2023)),
 pct=[round((echo(a,b,2025)-echo(a,b,2023))/inc*100,1) for a,b in EV],lvl=[round(echo(a,b,2025)) for a,b in EV],mo=[mo(1981,1983,1955,1963),mo(1991,1995,1964,1974),mo(2024,2025,1991,1995)])
# 5-1) 평균 출산연령 진입 가설: 각 세 분해, 평균 출산연령의 여성 수와 합계출산율
AG=list(range(27,43));age={}
for y0,y1 in((2023,2025),(2023,2024),(2024,2025)):
    s,q=kit(P,y0,y1);age[f'{y0}-{y1}']=dict(s=[round(s[a]) for a in AG],r=[round(q[a]) for a in AG])
s,q=kit(P,2023,2025);TT=s.sum()+q.sum()
hy=dict(size=round(s.loc[32:34].sum()),sizep=round(s.loc[32:34].sum()/TT*100,1),rate=round(q.loc[32:34].sum()),old=round(q.loc[35:].sum()),oldp=round(q.loc[35:].sum()/TT*100,1),s33=round(s[33]),r33=round(q[33]),f33=[float(F.loc[33,y]) for y in(2023,2025)],p33=[round(P.loc[33,y]) for y in(2023,2024,2025)],
 cum33={c:round(sum(F.loc[a,c+a] for a in range(15,34))/1000,3) for c in(1988,1990,1992)})
TF=F.sum()/1000;mean=(F.T@(F.index+.5))/F.sum();mb=(B.T@(B.index+.5))/B.sum()
def atm(y):
    x=mean[y]-.5;k=int(x);return W.loc[k,y]*(k+1-x)+W.loc[k+1,y]*(x-k)
zs=pd.Series({y:atm(y) for y in range(1993,2026)});dz=(zs.pct_change()*100).loc[1994:];dt=(TF.pct_change()*100).loc[1994:]
hy.update(mean=round(mb[2025],1),r=round(float(np.corrcoef(dz,dt)[0,1]),2),sc=[[y,round(dz[y],1),round(dt[y],1)] for y in dz.index],w33=[round(W.loc[33,y]) for y in range(2005,2046)])
# 6) 2025년 출산율 고정, 2050년까지
f25=B[2025]/W.loc[15:49,2025];const={y:float((W.loc[15:49,y]*f25).sum()) for y in range(2015,2051)}
# 7) 2026년: 10개월 실적 + 11·12월 가정(전년비 +11%, 10월 증가율)
b26=bm['202601':'202610'].sum()+bm['202511':'202512'].sum()*1.11
s26=const[2026]-const[2025]
ex=[(k,int(v-bm['2023'+k[4:]])) for k,v in bm['202401':].items()]
tot2=sum(v for k,v in ex if k<'202601');tm={c:sum(v for k,v in ex if k<=c)/tot2 for c in('202409','202503','202509')}
z=rd('DT_1B8000F');ser=lambda c:{int(k):float(v) for k,v in zip(z[z.c1==c].prd,z[z.c1==c].value)}
bi,tf=ser('11'),ser('30')
# 8) 올해 1~10월 대 바닥이던 2023년 1~10월. 세 가설을 같은 잣대(그 요인이 없었다면 증가분이 얼마나 작았을까)로 잰다
J=lambda x,y:float(x[f'{y}01':f'{y}10'].sum())
by={y:J(bm,y) for y in range(2019,2027)};inc6=by[2026]-by[2023]
q=rd('DT_1B04006');q=q[q.age.str.match(r'^\d+세$')].assign(a=lambda d:d.age.str[:-1].astype(int),v=lambda d:num(d.value),y=lambda d:d.prd.str[:4].astype(int),m=lambda d:d.prd.str[4:].astype(int))
RP=q[q.m<=10].groupby(['a','y']).v.mean().unstack();fr=lambda y:F[min(y,2025)]/1000   # 2026년 각세 출산율은 미공표 → 2025년 모양을 유지하고 총수에 맞춘다
ebar={y:float((RP.loc[15:49,y]*fr(y)).sum()) for y in(2023,2025,2026)};sc={y:by[y]/ebar[y] for y in ebar}
g25=float((RP.loc[15:49,2026]*fr(2025)).sum()/(RP.loc[15:49,2023]*fr(2025)).sum());net6=by[2023]*(g25-1)*(1+by[2026]/by[2023]/g25)/2
kt=np.polyfit(range(1971,1988),[np.log(bi[y]) for y in range(1971,1988)],1)   # 1971~1987년 출생 감소 추세
def gen(y,lo,hi):
    if lo:A,Z=RP.loc[y-lo,y],RP.loc[y-hi,y];w=lambda c:RP.loc[y-c,y]-A*(Z/A)**((c-lo)/(hi-lo))
    else:w=lambda c:RP.loc[y-c,y]*(1-min(1,np.exp(np.polyval(kt,c))/bi[c]))
    return float(sum(w(c)*fr(y)[y-c] for c in range((lo or 1987)+1,hi if lo else hi+1) if 15<=y-c<=49))*sc[y]
GV=[(1990,2002),(1990,2001),(1987,2004),(1989,2003),(1986,2004),(1985,2005),(1984,2005),(1983,2005),(0,1995),(0,2001)]
e6=[(gen(2026,*v)-gen(2023,*v))/inc6*100 for v in GV];elv=float(np.median([gen(2026,*v) for v in GV]))
KS=list(mm.index);KP=keep.astype(float)
def expo10(MM,y):
    I=[ix[f'{y}{mo:02d}'] for mo in range(1,11)];return np.array([sum((MM[a-12*i]+MM[a-12*i-12])/2+MM[a-12*i-11:a-12*i].sum() for a in I)/10 for i in range(10)])
rt={y:Rt[min(y,2025)].values*by[y]/float((expo10(KP,y)*Rt[min(y,2025)].values).sum()) for y in(2023,2026)}
cpl=float(((expo10(KP,2026)-expo10(KP,2023))*(rt[2023]+rt[2026])/2).sum())
AN={**{y:float(MY[y]) for y in range(2000,2026)},2026:float(MY[2025]*J(mm,2026)/J(mm,2025))};PP26=pd.Series({k:W.loc[v,2026].sum() for k,v in ag.items()})
SZ={y:AN[y]/std[y] for y in range(2008,2026)};SZ[2026]=SZ[2025]*(r[2025]*PP26).sum()/(r[2025]*PP[2025]).sum();sd={y:AN[y]/SZ[y] for y in SZ}
def delay6(a0,slow=1.0):
    pf=np.polyfit(range(a0,2020),np.log([sd[y] for y in range(a0,2020)]),1);c0=np.polyval(pf,2019) if slow==1 else np.log(sd[2019]);d=0;C={};T={}
    for y in range(2020,2027):
        t=T[y]=SZ[y]*np.exp(c0+pf[0]*slow*(y-2019));z=AN[y]-t
        if z<0:d-=z;C[y]=AN[y]
        else:u=min(z,d);d-=u;C[y]=t+u
    L=lambda P,y:float((expo10(np.array([v*(P[int(k[:4])]/AN[int(k[:4])] if int(k[:4]) in P else 1) for k,v in zip(KS,KP)]),y)*rt[y]).sum())
    return ((L(C,2026)-L(T,2026))-(L(C,2023)-L(T,2023)))/inc6*100
c6=[delay6(a) for a in(2012,2013,2014,2015,2016,2010)]+[delay6(2012,.5),delay6(2012,0.0)]
tri=lambda x:[round(sorted(x)[1],1),round(float(np.median(x)),1),round(sorted(x)[-2],1)]   # 양 끝 하나씩 뺀 범위와 가운데 값
dt6=float(tf[2025]*by[2026]/by[2025]/((RP.loc[15:49,2026]*fr(2025)).sum()/(RP.loc[15:49,2025]*fr(2025)).sum())-tf[2023]);# 재정지원·육아휴직(한국은행 계수) + 청약 신생아 물량 h만 가구 × 보유 여부별 3년 출산 차이 8.2%p
pol6=lambda g,l,h:(.055/.8*g+.096/51.1*l)/dt6*100+h*1e4*.082/3*10/12/inc6*100
y26=dict(b=[int(by[2023]),int(by[2026])],inc=int(inc6),g=round((by[2026]/by[2023]-1)*100,1),netp=round(float(net6/inc6*100),1),echo=tri(e6),echos=[round(x,1) for x in e6],elv=round(elv),cov=tri(c6),covs=[round(x,1) for x in c6],
 pol=[round(pol6(*x),2) for x in((.08,2,1.7),(.15,4,2.7),(.3,8,9))],cplp=round(cpl/inc6*100,1),dt=round(dt6,4),w3034=[round(float(RP.loc[30:34,y].sum())) for y in(2022,2023,2025,2026)],w3539=[round(float(RP.loc[35:39,y].sum())) for y in(2022,2023,2025,2026)],echoB=[round(float(sum(B.loc[y-c,y] for c in range(1991,1996)))) for y in(2023,2025)])
# 9) 겹침을 나눈 연도별 기여도: 에코붐이 없었던 세상에서 미룬 결혼을 한 번 더 계산해, 겹친 몫을 두 요인에 절반씩 나눈다(두 요인의 섀플리 값)
YS=[2023,2024,2025,2026]
for y in YS:
    sc[y]=by[y]/float((RP.loc[15:49,y]*fr(y)).sum());rt[y]=Rt[min(y,2025)].values*by[y]/float((expo10(KP,y)*Rt[min(y,2025)].values).sum())
def ratio(lo,hi):   # 에코붐의 볼록한 부분을 깎은 인구로 다시 셈한 혼인 규모의 비율
    q={}
    for y in range(2008,2027):
        X=W[y].copy()
        for c in range((lo or 1987)+1,hi if lo else hi+1):
            if 15<=y-c<=59:X[y-c]=W.loc[y-lo,y]*(W.loc[y-hi,y]/W.loc[y-lo,y])**((c-lo)/(hi-lo)) if lo else W.loc[y-c,y]*min(1,np.exp(np.polyval(kt,c))/bi[c])
        z=r[min(y,2025)];q[y]=sum(z[k]*X.loc[v].sum() for k,v in ag.items())/sum(z[k]*W.loc[v,y].sum() for k,v in ag.items())
    return q
def dl(a0,slow,q):
    pf=np.polyfit(range(a0,2020),np.log([sd[y] for y in range(a0,2020)]),1);c0=np.polyval(pf,2019) if slow==1 else np.log(sd[2019]);d=0;C={};T={}
    for y in range(2020,2027):
        t=T[y]=SZ[y]*q[y]*np.exp(c0+pf[0]*slow*(y-2019));z=AN[y]*q[y]-t
        if z<0:d-=z;C[y]=t+z
        else:u=min(z,d);d-=u;C[y]=t+u
    L=lambda P_,y:float((expo10(np.array([v*(P_[int(k[:4])]/AN[int(k[:4])] if int(k[:4]) in P_ else 1) for k,v in zip(KS,KP)]),y)*rt[y]).sum())
    return {y:L(C,y)-L(T,y) for y in YS}
CS=[(a,1) for a in(2012,2013,2014,2015,2016,2010)]+[(2012,.5),(2012,0.)];one={y:1 for y in range(2008,2027)}
Ec=[{y:gen(y,*v) for y in YS} for v in GV];C0=[dl(*c,one) for c in CS];C1=[[dl(*c,ratio(*v)) for v in GV] for c in CS]
def step(a,b):
    n=by[b]-by[a];f=lambda d:(d[b]-d[a])/n*100
    cm=np.array([[(f(C0[i])+f(C1[i][j]))/2 for j in range(10)] for i in range(8)]);em=np.array([[f(Ec[j])-(f(C0[i])-f(C1[i][j]))/2 for j in range(10)] for i in range(8)])
    return dict(n=int(n),cov=tri(np.median(cm,1)),echo=tri(np.median(em,0)))
stp={f'{a}-{b}':step(a,b) for a,b in((2023,2026),(2025,2026),(2023,2024),(2024,2025))}
assert abs(np.median([(d[2026]-d[2023])/inc6*100 for d in C0])-y26['cov'][1])<.1
ovl=round(float(np.median([[(C0[i][2026]-C0[i][2023]-C1[i][j][2026]+C1[i][j][2023])/inc6*100 for j in range(10)] for i in range(8)])),1)
# 10) 누가 더 낳나: 나이별 출산율, 출산 순위, 세대별 누적 출산율
asf={n:[round(float(B.loc[a:c,y].sum()/P.loc[a:c,y].sum()*1000),1) for y in range(2015,2026)] for n,a,c in(('25~29세',25,29),('30~34세',30,34),('35~39세',35,39),('40~44세',40,44))}
o=rd('DT_1B81A12');o=o[(o['item']=='계')&(o.c2=='00')].assign(v=lambda d:num(d.value),y=lambda d:d.prd.astype(int),k=lambda d:d.c3.map(lambda c:{'01':'1','02':'2','00':'T','99':'x'}.get(c,'3')))
OR=o.groupby(['k','y']).v.sum().unstack();assert abs(OR.loc[['1','2','3','x'],2025].sum()-OR.loc['T',2025])<1
orq={k:[int(OR.loc[k,y]) for y in range(2015,2026)] for k in '123'}
cf={c:[round(float(sum(F.loc[a,c+a] for a in range(15,A_+1)))/1000,3) for A_ in range(24,min(45,2025-c)+1)] for c in(1980,1985,1988,1990,1992,1994)}
new=dict(step=stp,ovl=ovl,asf=asf,ord=orq,cf=cf)
t=rd('DT_1BPA101');v=rd('DT_1BPA004');v=v[v.c2=='20']
pj={k:dict(t=[float(x) for x in t[(t.c1==k)&(t.prd>='2025')].sort_values('prd').value],b=[float(x)*1000 for x in v[v.c1==k].sort_values('prd').value]) for k in '123'}
coh=lambda y:float(sum(B.loc[y-c,y] for c in range(1991,1996)))
O=dict(y26=y26,**new,cv=cv,age=age,hy=hy,births=[bi[y] for y in range(1970,2026)],tfr=[tf[y] for y in range(1970,2026)],proj=pj,
 pyr=dict(m=[[round(np.nan_to_num(N['1'].loc[a,y])/1000) for a in range(101)] for y in Y],f=[[round(np.nan_to_num(N['2'].loc[a,y])/1000) for a in range(101)] for y in Y]),
 dec=dec,couple=cp,back=round(back,3),cum=[round(cum[y],3) for y in range(2008,2026)],std=[round(std[y]/std[2019]*100,1) for y in range(2008,2026)],
 marr=dict(s=round(ms),r=round(mr)),ec=ec,const=[round(const[y]) for y in range(2015,2051)],w30=[round(W.loc[30:34,y].sum()) for y in range(2015,2051)],
 b26=round(b26),s26=round(s26),ex=ex,tm={k:round(x,3) for k,x in tm.items()},coh=[coh(2023),coh(2025)],w3034=[round(P.loc[30:34,y].sum()) for y in(2023,2025)])
(R/'data/data.json').write_text(json.dumps(O,ensure_ascii=False,separators=(',',':')))
with open(R/'data/birth_rebound.csv','w',newline='',encoding='utf-8-sig') as fo:
    c=csv.writer(fo);c.writerow(['연도','출생아수','합계출산율','추계_중위_출생(7월~다음해6월)','추계_중위_출산율','추계_고위_출산율','추계_저위_출산율','30~34세여성','2025년출산율고정_출생'])
    for y in range(1970,2076):
        i=y-2025;c.writerow([y,bi.get(y,''),tf.get(y,'')]+([pj['1']['b'][i],pj['1']['t'][i],pj['2']['t'][i],pj['3']['t'][i]] if i>=0 else ['']*4)+[round(W.loc[30:34,y].sum()),round(const[y]) if y in const else ''])
i=R/'index.html'
if i.exists():i.write_text(re.sub(r'/\*DATA\*/.*?/\*END\*/',lambda _:'/*DATA*/'+(R/'data/data.json').read_text()+'/*END*/',i.read_text(),flags=re.S))
print({k:x for k,x in O.items() if k not in('pyr','births','tfr','proj','ex')})
