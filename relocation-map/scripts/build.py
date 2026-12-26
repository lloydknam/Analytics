"""source.txt + size_staff.txt, size_budget.txt(ALIO), size_web.txt(웹) + 시도 경계 → data/data.js, data/agencies.csv
사용: python3 scripts/build.py <provinces.geo.json> <HangJeongDong_ver20261001.geojson>
시도 경계는 lloydknam/housing-map/data, 행정동 경계는 vuski/admdongkor(통계청 원자료)"""
import csv,json,math,sys,pathlib
from collections import Counter
from shapely.geometry import shape,box
from shapely.ops import unary_union
D=pathlib.Path(__file__).parent.parent/'data'
CITY={'세종':('세종',127.27,36.50),'대전':('대전',127.38,36.35),'홍성·예산':('충남',126.67,36.66),'천안':('충남',127.15,36.81),'아산':('충남',126.98,36.78),
'계룡':('충남',127.25,36.27),'논산':('충남',127.10,36.19),'보령':('충남',126.61,36.33),'태안':('충남',126.30,36.75),'진천·음성':('충북',127.54,36.90),'청주':('충북',127.45,36.64),
'원주':('강원',127.95,37.34),'전주·완주':('전북',127.09,35.84),'익산':('전북',126.95,35.95),'나주':('전남광주',126.78,35.02),'여수':('전남광주',127.66,34.76),
'김천':('경북',128.18,36.12),'경주':('경북',129.21,35.85),'영천':('경북',128.94,35.97),'대구':('대구',128.70,35.87),'부산':('부산',129.08,35.16),
'울산':('울산',129.33,35.56),'진주':('경남',128.14,35.18),'서귀포':('제주',126.51,33.25)}
def load(f):
    o,al={},{}
    for l in open(D/f,encoding='utf-8'):
        if l[0]=='#' or not l.strip(): continue
        k,v=l.strip().split('='); v,_,now=v.partition('|'); o[k]=float(v)
        if now: al[k]=now
    return o,al
staff,now=load('size_staff.txt'); budget,_=load('size_budget.txt')
# ALIO에 없는 값은 웹에서 찾은 값으로 채운다. 기준과 출처를 함께 들고 다닌다
web,SRC={},[]
for l in open(D/'size_web.txt',encoding='utf-8'):
    if l[0]=='#': continue
    n,*q=l.rstrip('\n').split('|');assert len(q)==9 and n not in web,l;web[n]=q
    assert not(n in staff and q[0]) and not(n in budget and q[4]),n
    assert all(bool(q[i])==bool(q[i+1])==bool(q[i+2]) and (not q[i] or q[i+3].startswith('http')) for i in(0,4)),l
def cite(kind,name,url):
    if [name,url] not in SRC: SRC.append([name,url])
    return [kind,SRC.index([name,url])]
A=[]
for l in open(D/'source.txt',encoding='utf-8'):
    if l[0]=='#' or not l.strip(): continue
    p,c,f,names=l.strip().split('|')
    for n in names.split(','):
        k=n.rstrip('*^'); a=dict(n=k,p=int(p),c=c,s=CITY[c][0],f=f)
        if n[-1]=='*': a['ind']=1      # 혁신도시·세종 밖 개별이전
        if n[-1]=='^': a['from']='세종'
        if k in staff: a['h']=staff[k]
        if k in budget: a['b']=budget[k]
        if k in now: a['now']=now[k]
        if k in web:
            q=web[k]
            if q[0]: a['h']=float(q[0]);a['hs']=cite(*q[1:4])
            if q[4]: a['b']=float(q[4]);a['bs']=cite(*q[5:8])
            if q[8]: a['no']=q[8]
        A.append(a)
# 검사: 발표·보도된 지역별 기관 수와 같은지
c2=Counter(a['s'] for a in A if a['p']==2)
assert c2=={'세종':27,'대전':19,'강원':18,'충북':16,'전남광주':16,'전북':15,'부산':14,'충남':12,'경북':12,'울산':12,'대구':8,'경남':6,'제주':1},c2
assert sum(a['p']==2 and 'from' not in a for a in A)==174
c1=Counter(a['s'] for a in A if a['p']==1 and 'ind' not in a)
assert c1=={'세종':19,'전남광주':16,'부산':13,'강원':12,'전북':12,'경북':12,'충북':11,'경남':11,'대구':10,'울산':9,'제주':6},c1
assert sum('ind' in a for a in A)==22 and sum(a['p']==1 for a in A)==153
assert set(staff)|set(budget)|set(web)<={a['n'] for a in A} and set(budget)<=set(staff)
assert len({(a['n'],a['p']) for a in A})==len(A)
# 2차 기관의 현재 본사 위치(동 단위)
HQ={}
for l in open(D/'hq.txt',encoding='utf-8'):
    if l[0]!='#': n,ad,gu,x,y,src=l.rstrip('\n').split('|');HQ[n]=(ad,gu,float(x),float(y),src)
assert set(HQ)=={a['n'] for a in A if a['p']==2 and 'from' not in a}
for a in A:
    if a['p']==2 and a['n'] in HQ: a['ad'],a['gu']=HQ[a['n']][:2]
# 지도
K=125;W,H=600,740
def P(x,y): return ((x-125.6)*K*math.cos(math.radians(36)), (38.72-y)*K)
REG={'11':'수도권','23':'수도권','31':'수도권','21':'부산','22':'대구','24':'전남광주','25':'대전','26':'울산','29':'세종','32':'강원','33':'충북','34':'충남','35':'전북','36':'전남광주','37':'경북','38':'경남','39':'제주'}
geo=json.load(open(sys.argv[1]));clip=box(125.9,33,129.7,38.7);land=[]
for f in geo['features']:
    g=shape(f['geometry']).buffer(0).intersection(clip).simplify(.0035)
    gs=[q for q in getattr(g,'geoms',[g]) if q.geom_type=='Polygon' and q.area>.004]
    d=''.join('M'+'L'.join('%.1f %.1f'%P(*p) for p in q.exterior.coords)+'Z' for q in gs)
    land.append(dict(d=d,s=REG[f['properties']['code']]))
# 수도권 시군구: 확대했을 때 경계와 이름을 그린다. q는 이름을 놓을 만한 자리
SG={}
for f in json.load(open(sys.argv[2]))['features']:
    if f['properties']['sidonm'] in('서울특별시','경기도','인천광역시'):
        z=f['properties']['adm_nm'].split();SG.setdefault((z[0][:2],z[1]),[]).append(shape(f['geometry']).buffer(0))
import re
gun=[]
for (sd,n),ps in SG.items():
    g=unary_union([p.buffer(.0002) for p in ps]).intersection(box(126.25,36.9,127.9,38.3)).simplify(.0011);gs=[q for q in getattr(g,'geoms',[g]) if q.geom_type=='Polygon' and q.area>.00015]
    if not gs: continue
    big=max(gs,key=lambda q:q.area);x0,y0,x1,y1=big.bounds;c=big.representative_point();cc=big.centroid if big.contains(big.centroid) else c
    pts=[(cc.x,cc.y)]+[(x0+(x1-x0)*i/8,y0+(y1-y0)*j/8) for i in range(1,8) for j in range(1,8)]
    from shapely.geometry import Point
    pts=sorted([q for q in pts if big.contains(Point(q))],key=lambda q:math.hypot((q[0]-cc.x)*.8,q[1]-cc.y))[:16]
    gun.append(dict(n=re.sub(r'^(.+?)시(.+구)$',r'\1 \2',n),d=''.join('M'+'L'.join('%.2f %.2f'%P(*p) for p in q.exterior.coords)+'Z' for q in gs),q=[[round(v,1) for v in P(*q)] for q in pts],o=sd=='서울'))
# 도시별 원 무리. 기준마다(개수·인원·예산) 원 크기와 배치를 미리 계산한다
S=4.75;GAP=.7
def fib(n): return [(S*math.sqrt(i+.5)*math.cos(i*2.39996),S*math.sqrt(i+.5)*math.sin(i*2.39996)) for i in range(n)]
def pack(rs):
    """큰 원부터 가운데 가까운 빈자리에 놓는다"""
    P_=[]
    for r in rs:
        if not P_: P_.append((0,0,r));continue
        best=None
        for i,(x1,y1,r1) in enumerate(P_):
            for (x2,y2,r2) in P_[i+1:]:
                a,b=r1+r+GAP,r2+r+GAP;d=math.hypot(x2-x1,y2-y1)
                if d>a+b or d<abs(a-b) or d==0: continue
                t=(a*a-b*b+d*d)/(2*d);h=math.sqrt(max(a*a-t*t,0));ux,uy=(x2-x1)/d,(y2-y1)/d
                for sg in(1,-1):
                    x,y=x1+ux*t-uy*h*sg,y1+uy*t+ux*h*sg;q=math.hypot(x,y)+r*.3
                    if (best is None or q<best[0]) and all(math.hypot(x-u,y-v)>=w+r+GAP-1e-6 for u,v,w in P_): best=(q,x,y)
        if best is None: x1,y1,r1=P_[0];best=(0,x1+r1+r+GAP,y1)
        P_.append((best[1],best[2],r))
    return P_
def recenter(P_):
    """무리를 감싸는 원의 중심을 원점으로"""
    x=y=0
    for i in range(400):
        u,v,w=max(P_,key=lambda c:math.hypot(c[0]-x,c[1]-y)+c[2]);k=1/(i+2);x+=(u-x)*k;y+=(v-y)*k
    return [(u-x,v-y,w) for u,v,w in P_],max(math.hypot(u-x,v-y)+w for u,v,w in P_)
ZL=(1,2,4,8,16);AL={'h':.7,'b':.7,'n':.92}   # 확대 배율마다 원을 배율^-AL로 줄여 본사 위치에 가깝게 놓는다
hq=[P(*HQ[a['n']][2:4]) if a.get('ad') else None for a in A]
def dorling(ids,rs):
    """본사 위치에서 시작해 서로 겹치지 않을 만큼만 밀어낸다"""
    p=[[hq[i][0]+math.cos(j*2.39996)*.02*(j%9+1),hq[i][1]+math.sin(j*2.39996)*.02*(j%9+1)] for j,i in enumerate(ids)];n=len(ids);g=rs[0]*.02+.02
    g=min(rs)*.12
    for it in range(900):
        pull=.02 if it<700 else 0
        for a in range(n):
            pa=p[a];ra=rs[a]
            for b in range(a+1,n):
                pb=p[b];o=ra+rs[b]+g;dx=pb[0]-pa[0]
                if dx>o or dx<-o: continue
                dy=pb[1]-pa[1]
                if dy>o or dy<-o: continue
                d=math.hypot(dx,dy) or 1e-6
                if d<o:
                    m=(o-d)*.5/d;w=2*rs[b]**2/(ra*ra+rs[b]**2);pa[0]-=dx*m*w;pa[1]-=dy*m*w;pb[0]+=dx*m*(2-w);pb[1]+=dy*m*(2-w)
        if pull:
            for a in range(n): p[a][0]+=(hq[ids[a]][0]-p[a][0])*pull;p[a][1]+=(hq[ids[a]][1]-p[a][1])*pull
    return p
K_={'h':.165,'b':.0027};MIN={'h':1.7,'b':1.7}
def rad(a,m): return max(MIN[m],K_[m]*math.sqrt(a[m])) if m in a else 2.1
layout={}
for m in('n','h','b'):
    pos={};N={}
    cx,cy=P(126.98,37.52)
    mov=[i for i,a in enumerate(A) if a['p']==2 and 'from' not in a]
    for c,v in CITY.items():
        ids=[i for i,a in enumerate(A) if a['c']==c]
        if m=='n': pl=[(x,y,3.9) for x,y in fib(len(ids))];R=S*math.sqrt(len(ids))+3
        else:
            ids.sort(key=lambda i:(A[i]['p'],-rad(A[i],m)));pl,R=recenter(pack([rad(A[i],m) for i in ids]))
        for i,q in zip(ids,pl): pos[i]=[c,*q]
        x,y=P(*v[1:]);N[c]=dict(x0=x,y0=y,r=R+(0 if m=='n' else 1.5))
    base=[3.9 if m=='n' else rad(A[i],m) for i in mov];lev=[]
    for z in ZL:
        rs=[r*z**-AL[m] for r in base];q=dorling(mov,rs);lev.append(q);ds=sorted(math.hypot(u[0]-hq[i][0],u[1]-hq[i][1]) for i,u in zip(mov,q))
        print(m,'배율',z,'벗어난 거리 중앙값 %.1fkm 최대 %.1fkm'%(ds[87]*.888,ds[-1]*.888))
    # 전국 화면의 무리: 상대 위치는 실제대로 두고 한 덩어리로 다룬다
    cp,CR=recenter([(x,y,r) for (x,y),r in zip(lev[0],base)]);ox=lev[0][0][0]-cp[0][0];oy=lev[0][0][1]-cp[0][1];stay=[]
    if m=='n':
        for x,y in fib(900):
            if len(stay)<166 and all(math.hypot(x-u,y-v)>7.9 for u,v,_ in cp): stay.append((x,y))
        assert len(stay)==166;CR=max(math.hypot(*q) for q in stay)+4
    CR+=1.5;N['수도권']=dict(x0=ox,y0=oy,r=CR)
    for n in N.values(): n['x'],n['y']=n['x0'],n['y0']
    names=list(N)
    for it in range(1500):
        for i,a in enumerate(names):
            for b in names[i+1:]:
                p,q=N[a],N[b];dx,dy=q['x']-p['x'],q['y']-p['y'];d=math.hypot(dx,dy) or 1;o=p['r']+q['r']+(13 if m=='n' else 15)-d
                if o>0:
                    wa=q['r']**2/(p['r']**2+q['r']**2);wb=1-wa
                    if b=='수도권': wa,wb=1,0
                    p['x']-=dx/d*o*wa*.5;p['y']-=dy/d*o*wa*.5;q['x']+=dx/d*o*wb*.5;q['y']+=dy/d*o*wb*.5
        for k,n in N.items():
            if k!='수도권': n['x']+=(n['x0']-n['x'])*.01;n['y']+=(n['y0']-n['y'])*.01
    f=lambda v:round(v,1); C=N['수도권']; start={i:[round(v,1 if z<8 else 2) for z,q in zip(ZL,lev) for v in q[j]] for j,i in enumerate(mov)}
    sj=N['세종'];kk=0;out=[]
    for i,a in enumerate(A):
        c,x,y,r=pos[i];t=(N[c]['x']+x,N[c]['y']+y)
        if 'from' in a: kk+=1;fr=(sj['x']+(kk*2-3)*5,sj['y']-sj['r']-3)
        else: fr=t
        out.append([f(t[0]),f(t[1]),round(r,2),f(fr[0]),f(fr[1])])
    layout[m]=dict(nodes={k:{q:f(v) for q,v in n.items()} for k,n in N.items()},pos=out,stay=[[f(C['x']+x),f(C['y']+y),f(C['x']+u),f(C['y']+v)] for (x,y),(u,v) in zip(stay,fib(166))],start=start)
    print(m,{k:(n['x'],n['y'],n['r']) for k,n in layout[m]['nodes'].items() if n['r']>25})
out=dict(w=W,h=H,k=K_,zl=ZL,al=AL,hq=[[round(v,2) for v in q] if q else 0 for q in hq],gun=gun,land=land,layout=layout,sido={c:v[0] for c,v in CITY.items()},src=SRC,agencies=A)
(D/'data.js').write_text('window.DATA='+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')
def val(a,m,k):
    if m not in a: return '','',''
    if m+'s' in a: q=a[m+'s'];return a[m],q[0],' '.join(SRC[q[1]])
    return a[m],k,'ALIO'
with open(D/'agencies.csv','w',newline='',encoding='utf-8-sig') as f:
    w=csv.writer(f);w.writerow(['단계','시도','도시','분야(개인 분류)','기관','개별이전','출발','인원(명)','인원 기준','인원 출처','예산(백만원)','예산 종류','예산 출처','빈칸 설명','ALIO의 현재 이름','현재 본사 주소'])
    for a in A: w.writerow([f"{a['p']}차",a['s'],a['c'],a['f'],a['n'],'예' if 'ind' in a else '',a.get('from','수도권'),*val(a,'h','정원 2026.9 말'),*val(a,'b','지출합계 2026'),a.get('no',''),a.get('now',''),a.get('ad','')])
for m,u in(('h',1),('b',1e6)):
    for p in(1,2):
        L=[a for a in A if a['p']==p and m in a];q=Counter()
        for a in L:q[a['s']]+=a[m]/u
        print(m,p,len(L),round(sum(q.values()),2),[(k,round(v,2)) for k,v in q.most_common()],[(a['n'],round(a[m]/u,2)) for a in sorted(L,key=lambda a:-a[m])[:8]])
for p in(1,2): print(p,'차 값 없음: 인원',[a['n'] for a in A if a['p']==p and 'h' not in a],'예산',[a['n'] for a in A if a['p']==p and 'b' not in a])
