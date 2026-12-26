# Analytics

실험 분석 페이지 모음. 실험마다 최상위 폴더 하나를 쓰고, 각 폴더는 독립적으로 동작한다 (정적 HTML + CSV/JSON, 필요 시 폴더 안 스크립트).

## 폴더

| 폴더 | 내용 |
|---|---|
| [birth-rebound/](birth-rebound/) | 올해(2026년 1~10월) 출산율 반등을 세 가지 가설(코로나 때 미룬 결혼·에코붐의 메아리·정책)로 검증하고 기여도 추산(겹친 몫을 나눈 연도별 분해, 정책은 표 밖의 시나리오, 이 분석도 하나의 가설). 나이별 출산율·출산 순위·세대별 누적 출산율로 추세 전환 여부 점검. 비교 기준은 바닥인 2023년 1~10월. 정책 몫은 재정지원·육아휴직(한국은행 계수)과 주택청약 신생아 물량(보유 여부별 출산 차이)을 더한 어림값. 움직임은 `motion/motion.js`(GSAP), 3D 인구 지형은 `motion/src/land.js`(Three.js, esbuild 로 `motion/land.js` 묶음). 덧붙임에 2023~2025년 출생 증가를 인구구조·출산율·혼인·부부당 출산으로 나누고 정책 몫을 어림(가정 조절), 베이비붐→에코붐→제2차 에코붐 메아리의 몫(있을 때와 없을 때 비교), 코로나로 미룬 결혼 → 1~2년 뒤 출산 가설 검증(혼인 추세·결혼 연차·시차 상관), 에코붐의 평균 출산연령 진입 가설을 다섯 예측으로 검증(각 세 분해·산점도), 1970~2075년 추이와 인구 피라미드, 출산율 고정 전망. KOSIS 원자료는 `birth-rebound.yml`(수동 실행)로 갱신, 이후 `scripts/build.py`(합계 검사·데이터 삽입) → 문구를 바꾸면 `scripts/fonts.py <PretendardVariable.ttf>`  맨 아래 조회수(오늘·전체)는 무료 카운터 Abacus 사용. |
| [co2-globe/](co2-globe/) | 나라별 CO₂ 지구본: 1850~2025년 220곳의 그해 배출·1인당·누적을 굴뚝(부피가 값에 정비례)·색으로 재생하고 점 하나를 배출 10억톤으로 쌓아 보여 줌, 연기 넓이는 그해 배출량에 비례 (자료: Our World in Data, Global Carbon Budget 2026). `scripts/`에서 `npm i` → `node build.mjs <owid-co2-data.csv>`(누적 합계 검사 포함) → 문구를 바꾸면 `python3 fonts.py`(부분 글꼴) |
| [relocation-map/](relocation-map/) | 공공기관 지방이전 지도: 1차 153곳·2차 176곳을 인원·예산에 비례하는 원으로 표시 (이전 과정 슬라이더, 수도권 확대 시 2차 174곳의 현재 본사 위치, 확대·이동, 지역·분야·이름·초성 검색, 분야 집적도, 인원×예산 비교, 잔류 기준). 원자료는 `data/source.txt`(명단)·`data/size_staff.txt`(ALIO 정원)·`data/size_budget.txt`(ALIO 지출합계)·`data/size_web.txt`(ALIO에 없는 기관을 웹에서 찾은 인원·예산, 기준과 출처 주소 포함)·`data/hq.txt`(현재 본사 주소, 동 단위 좌표), `python3 scripts/build.py <시도경계.geo.json> <행정동경계.geojson>`(housing-map의 `data/provinces.geo.json`, vuski/admdongkor `ver20261001`)으로 합계 검사 후 데이터 생성 |
| [youth-employment/](youth-employment/) | 청년 고용 히스토리컬 통계 (CSV 데이터셋, 검사 스크립트, Chart.js 뷰어) |
| [IMF30/](IMF30/) | IMF 외환위기 30주년 기획보도 페이지 (위기 연표, 외환보유액·환율, 30대 그룹 생존지도, 금융기관 퇴출 점그래프, 사회 지표, 나의 1997 계산기). 데이터는 `IMF30/data/imf30.json` |
| [budget-2027/](budget-2027/) | 2027년 예산 정부안 대비 국회 확정안 비교 (열린재정 세부사업 10,702행, 버블 지도·이관 흐름·감액 구성·검색 표). `scripts/build.py` → `scripts/layout.js` 순으로 데이터 생성 |
| [vision-2045/](vision-2045/) | 비전 2045, 한 사람이 귀한 나라: 2045년의 조건, 세 갈래 미래, 여덟 전략, 재원 계산기, 이행 로드맵 (개인 구상, 인쇄 시 약 20쪽) |
| [mpb-year1/](mpb-year1/) | 기획예산처, 두 번째 첫해: 1기·2기 비교, 예산·재무 조직 78년 계보, 재정 전망, 발전방향과 국가전략기능 (개인 분석) |
| [exec-watch-2027/](exec-watch-2027/) | 2027 집행 특별관리 후보 196개: 확정예산 주요사업을 세 등급, 일곱 유형으로 분류 (근거와 출처, CSV) |
| [minsaeng-2027/](minsaeng-2027/) | 온기 한 바퀴: 2027년 확정예산으로 짜 본 내수 회복 패키지 구상 (진단, 네 가지 연결, 소비효과 계산, 실행 순서) |
| [japan-korea-2027/](japan-korea-2027/) | 먼저 쓰는 일본, 먼저 번 한국: 호네부토 2026과 2027년 경제정책방향 요약·비교 (성장·산업·물가·고용·인구·대외 거시지표, 채무비율 요인 분해, 목표·전망 신뢰도, 재원 시차, 정책조합, 분배, 산업, 세계 속 위치, 시나리오와 경보 지표). 글꼴은 쓰인 글자만 담은 부분 글꼴이라 문구를 바꾸면 `fonts/`도 다시 만든다 |
| [youth-transition/](youth-transition/) | 청년의 8년: 국가데이터처 소득이동통계 청년층 이행기 분석(2017~2024) 요약과 규모·기간·성별·지역·이동 분석, 손으로 그리는 예상 차트, 점 흐름도, 탈출률·이탈률 시뮬레이터, 권역 버블 재생, 두 청년 비교 도구. 원표는 `data/raw.txt`, `scripts/build.py`(검사·데이터 생성) → `scripts/finish.py`(데이터 삽입·부분 글꼴) 순으로 실행. 문구를 바꾸면 `finish.py`도 다시 실행 |
| [bondyield-3d/](bondyield-3d/) | 국채금리 3D 그래프 (Plotly). `econ-dashboard/`에 공식 거시지표 수집 결과 포함 |

## 규칙

- 새 실험은 `<실험-이름>/` 폴더로 추가하고, 이 README 표와 루트 `index.html`(Analytics 메뉴 페이지)에 카드(`a.card`) 하나씩 등록한다. 카드 그림은 실제 페이지에서 대표 화면을 찍어 `thumbs/<이름>.webp`(800×500)로 넣는다. 모바일에서는 설명이 한 줄만 보이므로 앞부분에 핵심을 쓴다. 쇼케이스(lloydknam/showcase)의 Analytics 카드는 이 메뉴 페이지로 연결된다.
- 실험 페이지에는 메뉴(루트 `index.html`)로 돌아가는 링크를 넣지 않는다. 메뉴는 관리자 본인용이다.
- 폴더 안 경로는 모두 상대 경로로 쓴다. 그래야 GitHub Pages에서 `/<폴더>/`로 그대로 열린다.
- 공식 통계 데이터를 갱신하는 워크플로는 `.github/workflows/`에 둔다. 워크플로 파일은 저장소 루트에만 인식되므로 경로는 저장소 루트 기준으로 쓴다.

## 워크플로

- `refresh-official-macro.yml`: 6시간마다 FRED·ECOS 공식 지표를 `bondyield-3d/econ-dashboard/data/official-macro.json`에 갱신. 저장소 설정에 `FRED_API_KEY`, `ECOS_API_KEY` 시크릿과 `ECOS_SERIES_JSON` 변수가 필요하다.
