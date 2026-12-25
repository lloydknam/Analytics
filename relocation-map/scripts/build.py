"""source.txt + size_staff.txt, size_budget.txt + 시도 경계 → data/data.js, data/agencies.csv
사용: python3 scripts/build.py <provinces.geo.json>   (경계 원본은 lloydknam/housing-map/data)"""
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
        A.append(a)
# 검사: 발표·보도된 지역별 기관 수와 같은지
c2=Counter(a['s'] for a in A if a['p']==2)
assert c2=={'세종':27,'대전':19,'강원':18,'충북':16,'전남광주':16,'전북':15,'부산':14,'충남':12,'경북':12,'울산':12,'대구':8,'경남':6,'제주':1},c2
assert sum(a['p']==2 and 'from' not in a for a in A)==174
c1=Counter(a['s'] for a in A if a['p']==1 and 'ind' not in a)
assert c1=={'세종':19,'전남광주':16,'부산':13,'강원':12,'전북':12,'경북':12,'충북':11,'경남':11,'대구':10,'울산':9,'제주':6},c1
assert sum('ind' in a for a in A)==22 and sum(a['p']==1 for a in A)==153
assert set(staff)|set(budget)<={a['n'] for a in A} and set(budget)<=set(staff)
assert len({(a['n'],a['p']) for a in A})==len(A)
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
    if m=='n': fp=fib(340);stay=fp[:166];cap=[(x,y) for x,y in fp[166:]];CR=S*math.sqrt(340)+2
    else:
        mov.sort(key=lambda i:-rad(A[i],m));cp,CR=recenter(pack([rad(A[i],m) for i in mov]));stay=[];cap=[(x,y) for x,y,_ in cp];CR+=1.5
    N['수도권']=dict(x0=cx-6,y0=cy,r=CR)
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
    f=lambda v:round(v,1); C=N['수도권']; frm={i:(C['x']+x,C['y']+y) for i,(x,y) in zip(mov,cap)}
    sj=N['세종'];kk=0;out=[]
    for i,a in enumerate(A):
        c,x,y,r=pos[i];t=(N[c]['x']+x,N[c]['y']+y)
        if 'from' in a: kk+=1;fr=(sj['x']+(kk*2-3)*5,sj['y']-sj['r']-3)
        else: fr=frm.get(i,t)
        out.append([f(t[0]),f(t[1]),round(r,2),f(fr[0]),f(fr[1])])
    layout[m]=dict(nodes={k:{q:f(v) for q,v in n.items()} for k,n in N.items()},pos=out,stay=[[f(C['x']+x),f(C['y']+y)] for x,y in stay])
    print(m,{k:(n['x'],n['y'],n['r']) for k,n in layout[m]['nodes'].items() if n['r']>25})
out=dict(w=W,h=H,k=K_,land=land,layout=layout,sido={c:v[0] for c,v in CITY.items()},agencies=A)
(D/'data.js').write_text('window.DATA='+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')
with open(D/'agencies.csv','w',newline='',encoding='utf-8-sig') as f:
    w=csv.writer(f);w.writerow(['단계','시도','도시','분야(개인 분류)','기관','개별이전','출발','정원(명, ALIO 2026년 9월 말)','예산(백만원, ALIO 2026년 지출합계)','ALIO의 현재 이름'])
    for a in A: w.writerow([f"{a['p']}차",a['s'],a['c'],a['f'],a['n'],'예' if 'ind' in a else '',a.get('from','수도권'),a.get('h',''),a.get('b',''),a.get('now','')])
for m,u in(('h',1),('b',1e6)):
    for p in(1,2):
        L=[a for a in A if a['p']==p and m in a];q=Counter()
        for a in L:q[a['s']]+=a[m]/u
        print(m,p,len(L),round(sum(q.values()),2),[(k,round(v,2)) for k,v in q.most_common()],[(a['n'],round(a[m]/u,2)) for a in sorted(L,key=lambda a:-a[m])[:8]])
