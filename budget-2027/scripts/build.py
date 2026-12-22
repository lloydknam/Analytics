#!/usr/bin/env python3
"""열린재정 TotalExpenditure5(2027, 총지출 기준) 응답 JSON들을 모아
data/budget2027.json, data/changes.csv를 만든다.
사용: python3 scripts/build.py <응답 JSON 글롭>
"""
import csv, glob, json, re, sys
from collections import defaultdict
from pathlib import Path
OUT = Path(__file__).resolve().parent.parent / 'data'
rows = {}
for f in glob.glob(sys.argv[1]):
    j = json.load(open(f))
    if j.get('query', {}).get('api_id') == 'TotalExpenditure5':
        rows[j['query']['page']] = j['data']; total = j['total_count']
R = [r for p in sorted(rows) for r in rows[p]]
assert len(R) == total, (len(R), total)

TAG = {'과기정통부':'과학기술정보통신부','산업부':'산업통상부','복지부':'보건복지부','국토부':'국토교통부','기후부':'기후에너지환경부',
 '행안부':'행정안전부','재경부':'재정경제부','성평등부':'성평등가족부','교육부':'교육부','노동부':'고용노동부','문체부':'문화체육관광부',
 '해수부':'해양수산부','농식품부':'농림축산식품부','중기부':'중소벤처기업부','우주청':'우주항공청','금융위':'금융위원회'}
TR = re.compile(r'\((' + '|'.join(TAG) + r')\)$')
MERGE = {'출산지원금 지원':'아이맞이지원금(옛 출산지원금)','아이맞이지원금 지원':'아이맞이지원금(옛 출산지원금)',
 'AI컴퓨팅 자원 활용 기반 강화':'프론티어 AI 지원(출자 전환)','프론티어급 AI 개발을 위한 데이터 경쟁력 강화 지원':'프론티어 AI 지원(출자 전환)',
 '생성AI 프론티어인재':'프론티어 AI 지원(출자 전환)','프론티어AI개발- 한국산업은행 출자':'프론티어 AI 지원(출자 전환)',
 '서민금융진흥원 출연(청년도약계좌)':'청년도약계좌'}
MOVED = {'아동기본수당 지급','아이맞이지원금(옛 출산지원금)','청년 지원 주택','보편형 전세임대(융자)','보편형 매입임대출자','보편형 매입임대(융자)',
 '혼인지원금','공공기관 2차 선도이전 지원','공공기관 기능개혁 지원','전기요금 복지·특례 지원','행정부처·위원회 이전 지원',
 '프론티어 AI 지원(출자 전환)','청년도약계좌','전남광주 통합특별시 이관사무 지원'}
OWNER = {'프론티어 AI 지원(출자 전환)':'과학기술정보통신부','청년도약계좌':'금융위원회','행정부처·위원회 이전 지원':'여러 부처','전남광주 통합특별시 이관사무 지원':'여러 부처'}
won = lambda v: int(v or 0) / 1e5   # 천원 -> 억원

prog = {}; fld = defaultdict(lambda: [0, 0]); acct = defaultdict(lambda: [0, 0]); dept = defaultdict(lambda: [0, 0]); T = [0, 0]
fundrows = defaultdict(lambda: [0, 0]); outrows = defaultdict(lambda: [0, 0])
for r in R:
    g, c, p = won(r['Y_YY_MEDI_KCUR_AMT']), won(r['Y_YY_DFN_MEDI_KCUR_AMT']), won(r['Y_PREY_FIRST_KCUR_AMT'])
    fund = '미래대응' in (r['FSCL_NM'] or '')
    raw = (r['SACTV_NM'] or '').strip()
    m = TR.search(raw)
    off = TAG[m[1]] if m and fund else r['OFFC_NM']
    nm = TR.sub('', raw).strip() if m else raw
    nm = MERGE.get(nm, nm)
    if '세종시 이전 지원' in nm or nm == '행정부처 지방이전 지원': nm = '행정부처·위원회 이전 지원'
    off = OWNER.get(nm, off) if nm in MOVED else off
    T[0] += g; T[1] += c
    for D, k in ((fld, r['FLD_NM']), (dept, off)): D[k][0] += g; D[k][1] += c
    if fund: acct[r['ACCT_NM']][0] += g; acct[r['ACCT_NM']][1] += c
    if nm in MOVED:
        (fundrows if fund else outrows)[(nm, r['FSCL_NM'])][0] += g
        (fundrows if fund else outrows)[(nm, r['FSCL_NM'])][1] += c
    key = nm if nm in MOVED else (off, r['FSCL_NM'], r['ACCT_NM'], nm)
    q = prog.setdefault(key, dict(o=off, n=nm, a=r['FSCL_NM'], f=r['FLD_NM'], p=0, g=0, c=0, m=nm in MOVED, z=fund, _c=-1))
    q['p'] += p; q['g'] += g; q['c'] += c
    if max(g, c) > q['_c']: q['_c'] = max(g, c); q['f'] = r['FLD_NM']; q['a'] = r['FSCL_NM'] if c >= g else q['a']
# 부처별 합계는 사업의 귀속 부처로 계산(여러 부처 걸친 이관은 별도 행)
P = []
for q in prog.values():
    q.pop('_c'); q['x'] = q['c'] - q['g']
    P.append(q)
ch = sorted((q for q in P if abs(q['x']) > 1e-4), key=lambda q: -q['x'])
assert abs(sum(q['x'] for q in P) - (T[1] - T[0])) < 1e-3
up = [q for q in ch if q['x'] > 0]; dn = [q for q in ch if q['x'] < 0]

B = [(0, 10, '10억 이하'), (10, 50, '10~50억'), (50, 100, '50~100억'), (100, 500, '100~500억'), (500, 1000, '500~1,000억'), (1000, 1e9, '1,000억 초과')]
bins = [dict(l=l, un=sum(a < q['x'] <= b for q in up), us=sum(q['x'] for q in up if a < q['x'] <= b),
             dn=sum(a < -q['x'] <= b for q in dn), ds=-sum(q['x'] for q in dn if a < -q['x'] <= b)) for a, b, l in B]
def cut(q):
    n = q['n']
    if '이자상환' in n: return '이자 상환'
    if '부모급여' in n: return '부모급여'
    if re.search('융자|출자|출연|펀드|종합자금|경영자금|금융지원|전세임대|건설임대|지원 주택', n): return '융자·출자·출연·펀드'
    if '교부세' in n or n == '예비비': return '예비비·교부세'
    if q['o'] in ('국방부', '방위사업청'): return '국방(장비·전력 등)'
    return '그 밖의 사업비'
cuts = defaultdict(lambda: [0, 0])
for q in dn: cuts[cut(q)][0] += 1; cuts[cut(q)][1] -= q['x']; q['k'] = cut(q)
# 정부의 2026→2027 방향과 국회의 방향
quad = defaultdict(lambda: [0, 0])
for q in ch:
    gov = '신규(26년 0)' if q['p'] == 0 else ('정부 증액·동결' if q['g'] >= q['p'] - 1e-6 else '정부 감액')
    if q['p'] == 0 and q['g'] == 0: gov = '정부안에 없던 사업'
    k = gov + '|' + ('up' if q['x'] > 0 else 'dn'); quad[k][0] += 1; quad[k][1] += q['x']
    q['d'] = gov
oneoff = [q for q in ch if "'27년" in q['n'] or '노후시설·교구' in q['n']]
rd = lambda v: round(v, 2)
out = dict(total=[rd(T[0]), rd(T[1])], rows=len(R), programs=len(P), changed=len(ch), up=[len(up), rd(sum(q['x'] for q in up))], dn=[len(dn), rd(sum(q['x'] for q in dn))],
  fields={k: [rd(v[0]), rd(v[1])] for k, v in fld.items()}, accounts={k: [rd(v[0]), rd(v[1])] for k, v in acct.items()},
  dept={}, bins=[{k: (rd(v) if isinstance(v, float) else v) for k, v in b.items()} for b in bins], cuts={k: [v[0], rd(v[1])] for k, v in cuts.items()},
  quad={k: [v[0], rd(v[1])] for k, v in quad.items()}, oneoff=[[q['n'], rd(q['x'])] for q in oneoff],
  moved=[dict(n=k[0], a=k[1], g=rd(v[0]), c=rd(v[1]), s=s) for s, D in (('fund', fundrows), ('out', outrows)) for k, v in D.items()],
  items=[[q['o'], q['n'], q['a'], q['f'], rd(q['p']), rd(q['g']), rd(q['c']), rd(q['x']), int(q['m']), int(q['z']), q.get('k', ''), q['d']] for q in ch])
dd = defaultdict(lambda: [0, 0, 0, 0])
for q in P:
    e = dd[q['o']]; e[0] += q['g']; e[1] += q['c']; e[2 if q['x'] > 0 else 3] += q['x']
out['dept'] = {k: [rd(x) for x in v] for k, v in dd.items()}
OUT.mkdir(exist_ok=True)
json.dump(out, open(OUT / 'budget2027.json', 'w'), ensure_ascii=False, separators=(',', ':'))
with open(OUT / 'changes.csv', 'w', newline='', encoding='utf-8-sig') as f:
    w = csv.writer(f); w.writerow(['부처(귀속)', '세부사업', '회계·기금', '분야', '2026본예산(억원)', '2027정부안(억원)', '2027확정(억원)', '국회증감(억원)', '이관·통합처리', '미래대응기금'])
    for i in out['items']: w.writerow(i[:8] + ['Y' if i[8] else '', 'Y' if i[9] else ''])
print({k: out[k] for k in ('total', 'rows', 'programs', 'changed', 'up', 'dn', 'accounts', 'bins', 'cuts', 'quad', 'oneoff')})
for k, v in sorted(out['dept'].items(), key=lambda t: t[1][1] - t[1][0]): print(k, round(v[1] - v[0]), end=' · ')
print(); [print(m) for m in out['moved']]
