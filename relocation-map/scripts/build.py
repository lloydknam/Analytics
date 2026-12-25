"""source.txt + headcount.csv + 시도 경계 → data/data.js, data/agencies.csv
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
head={r['기관']:r for r in csv.DictReader(open(D/'headcount.csv',encoding='utf-8'))}
A=[]
for l in open(D/'source.txt',encoding='utf-8'):
    if l[0]=='#' or not l.strip(): continue
    p,c,f,names=l.strip().split('|')
    for n in names.split(','):
        k=n.rstrip('*^'); a=dict(n=k,p=int(p),c=c,s=CITY[c][0],f=f)
        if n[-1]=='*': a['ind']=1      # 혁신도시·세종 밖 개별이전
        if n[-1]=='^': a['from']='세종'
        if p=='2' and k in head: a['h']=int(head[k]['정원']); a['hq']=head[k]['기준']
        A.append(a)
# 검사: 발표·보도된 지역별 기관 수와 같은지
c2=Counter(a['s'] for a in A if a['p']==2)
assert c2=={'세종':27,'대전':19,'강원':18,'충북':16,'전남광주':16,'전북':15,'부산':14,'충남':12,'경북':12,'울산':12,'대구':8,'경남':6,'제주':1},c2
assert sum(a['p']==2 and 'from' not in a for a in A)==174
c1=Counter(a['s'] for a in A if a['p']==1 and 'ind' not in a)
assert c1=={'세종':19,'전남광주':16,'부산':13,'강원':12,'전북':12,'경북':12,'충북':11,'경남':11,'대구':10,'울산':9,'제주':6},c1
assert sum('ind' in a for a in A)==22 and sum(a['p']==1 for a in A)==153
assert all(any(a['n']==k for a in A if a['p']==2) for k in head)
assert len({(a['n'],a['p']) for a in A})==len(A)
# 지도
K=125;W,H=600,740
def P(x,y): return ((x-125.6)*K*math.cos(math.radians(36)), (38.72-y)*K)
geo=json.load(open(sys.argv[1]));clip=box(125.9,33,129.7,38.7);land=[]
for f in geo['features']:
    g=shape(f['geometry']).buffer(0).intersection(clip).simplify(.012)
    gs=[q for q in getattr(g,'geoms',[g]) if q.geom_type=='Polygon' and q.area>.004]
    d=''.join('M'+'L'.join('%.1f %.1f'%P(*p) for p in q.exterior.coords)+'Z' for q in gs)
    land.append(dict(d=d,m=f['properties']['code'] in('11','23','31')))
# 도시별 점 무리: 겹치지 않게 중심을 조금씩 민다
S=4.75; cnt=Counter(a['c'] for a in A)
N={c:dict(x0=P(*v[1:])[0],y0=P(*v[1:])[1],r=S*math.sqrt(cnt[c])+3) for c,v in CITY.items()}
cx,cy=P(126.98,37.52);N['수도권']=dict(x0=cx-6,y0=cy,r=S*math.sqrt(340)+2)
for n in N.values(): n['x'],n['y']=n['x0'],n['y0']
names=list(N)
for it in range(1500):
    for i,a in enumerate(names):
        for b in names[i+1:]:
            p,q=N[a],N[b];dx,dy=q['x']-p['x'],q['y']-p['y'];d=math.hypot(dx,dy) or 1;o=p['r']+q['r']+13-d
            if o>0:
                wa=0 if a=='수도권' else q['r']**2/(p['r']**2+q['r']**2); wb=0 if b=='수도권' else 1-wa
                if a=='수도권': wb=1
                if b=='수도권': wa=1
                p['x']-=dx/d*o*wa*.5;p['y']-=dy/d*o*wa*.5;q['x']+=dx/d*o*wb*.5;q['y']+=dy/d*o*wb*.5
    for k,n in N.items():
        if k!='수도권': n['x']+=(n['x0']-n['x'])*.01;n['y']+=(n['y0']-n['y'])*.01
N={k:{q:round(v,1) for q,v in n.items()} for k,n in N.items()}
print({k:(n['x'],n['y'],n['r']) for k,n in N.items()})
out=dict(w=W,h=H,step=S,land=land,nodes=N,sido={c:v[0] for c,v in CITY.items()},agencies=A)
(D/'data.js').write_text('window.DATA='+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')
with open(D/'agencies.csv','w',newline='',encoding='utf-8-sig') as f:
    w=csv.writer(f);w.writerow(['단계','시도','도시','분야(개인 분류)','기관','개별이전','출발','정원(ALIO, 재인용)','정원 기준'])
    for a in A: w.writerow([f"{a['p']}차",a['s'],a['c'],a['f'],a['n'],'예' if 'ind' in a else '',a.get('from','수도권'),a.get('h',''),a.get('hq','')])
t=Counter();[t.update([(a['s'],a['p'])]) for a in A]
print(len(A),sorted(Counter(a['s'] for a in A).items(),key=lambda x:-x[1]))
for p in(1,2):
  for s in dict.fromkeys(v[0] for v in CITY.values()):
    q=Counter(a['f'] for a in A if a['s']==s and a['p']==p); print(p,s,sum(q.values()),q.most_common(3))
