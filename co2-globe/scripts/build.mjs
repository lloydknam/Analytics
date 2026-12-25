// 사용: cd scripts && npm i && node build.mjs <owid-co2-data.csv>
// OWID CO₂ 데이터와 world-atlas 국경을 읽어 data/data.js, vendor/geo.js 를 만든다.
import fs from 'fs';import {createRequire} from 'module';
import * as geo from 'd3-geo';import * as tc from 'topojson-client';import * as ts from 'topojson-simplify';
import iso from 'i18n-iso-countries';import {buildSync} from 'esbuild';
const req=createRequire(import.meta.url),Y0=1850;
iso.registerLocale(req('i18n-iso-countries/langs/ko.json'));
const KO={USA:'미국',KOR:'한국',PRK:'북한',GBR:'영국',CHN:'중국',RUS:'러시아',TWN:'대만',HKG:'홍콩',MAC:'마카오',XKX:'코소보',COD:'콩고민주공화국',COG:'콩고공화국',CIV:'코트디부아르',IRN:'이란',SYR:'시리아',LAO:'라오스',VNM:'베트남',BOL:'볼리비아',VEN:'베네수엘라',TZA:'탄자니아',MDA:'몰도바',PSE:'팔레스타인',BRN:'브루나이',FSM:'미크로네시아',MKD:'북마케도니아',SWZ:'에스와티니',CZE:'체코',NLD:'네덜란드',ZAF:'남아프리카공화국',SAU:'사우디아라비아',ARE:'아랍에미리트',TUR:'튀르키예',LBY:'리비아',DOM:'도미니카공화국',CAF:'중앙아프리카공화국',ATG:'앤티가바부다',BES:'보네르·신트외스타티위스·사바',VGB:'영국령 버진아일랜드',CPV:'카보베르데',CYP:'키프로스',DMA:'도미니카연방',TLS:'동티모르',ETH:'에티오피아',FRO:'페로제도',GEO:'조지아',GRL:'그린란드',GNB:'기니비사우',KGZ:'키르기스스탄',MHL:'마셜제도',POL:'폴란드',PRT:'포르투갈',SPM:'생피에르미클롱',SXM:'신트마르턴',TUN:'튀니지',TTO:'트리니다드토바고',TCA:'터크스케이커스제도',WLF:'왈리스푸투나',SLB:'솔로몬제도',SLE:'시에라리온',KNA:'세인트키츠네비스',VCT:'세인트빈센트그레나딘',KIR:'키리바시',GNQ:'적도기니',BIH:'보스니아헤르체고비나',PNG:'파푸아뉴기니',COK:'쿡제도',KWT:'쿠웨이트',STP:'상투메프린시페',CUW:'퀴라소',GLP:'과들루프',FJI:'피지',SHN:'세인트헬레나',LCA:'세인트루시아',ZWE:'짐바브웨'};
// 지도에 도형이 없거나 이웃 나라에 묶인 곳의 좌표
const PT={TUV:[179.2,-8.5],BES:[-68.27,12.2],CXR:[105.63,-10.48],GLP:[-61.55,16.25],MTQ:[-61,14.65],GUF:[-53.1,3.9],REU:[55.5,-21.1],MYT:[45.15,-12.8],GIB:[-5.35,36.14],TKL:[-171.8,-9.2]};
// CSV
const txt=fs.readFileSync(process.argv[2],'utf8').trim().split(/\r?\n/);
const split=l=>{const o=[];let c='',q=0;for(const h of l){if(h==='"')q^=1;else if(h===','&&!q){o.push(c);c=''}else c+=h}o.push(c);return o};
const H=split(txt[0]),ix=k=>H.indexOf(k),I={n:ix('country'),y:ix('year'),i:ix('iso_code'),p:ix('population'),c:ix('co2'),u:ix('cumulative_co2')};
const by={},world={};let Y1=0;
for(const l of txt.slice(1)){const r=split(l),y=+r[I.y];
  if(r[I.n]==='World'&&r[I.c]&&y>=Y0){world[y]=[+r[I.c],+r[I.u],+r[I.p]];Y1=Math.max(Y1,y)}
  const k=r[I.n]==='Kosovo'?'XKX':r[I.i];if(!k||k==='ATA')continue;
  (by[k]??={n:r[I.n],d:{}}).d[y]=[+r[I.c]||0,+r[I.u]||0,+r[I.p]||0]}
// 지도: 50m 국경을 단순화
let topo=JSON.parse(fs.readFileSync(req.resolve('world-atlas/countries-50m.json')));
const full=tc.feature(topo,topo.objects.countries).features;
topo=ts.presimplify(topo);topo=ts.simplify(topo,ts.quantile(topo,.17));
topo.objects={countries:topo.objects.countries};
topo.objects.countries.geometries=topo.objects.countries.geometries.filter(g=>g.type);
const idOf=f=>f.properties.name==='Kosovo'?'XKX':iso.numericToAlpha3(f.id)||'';
topo.objects.countries.geometries.forEach(g=>{g.id=idOf(g);delete g.properties});
topo=tc.quantize(topo,2e4);delete topo.bbox;
const pts={};for(const f of full){const k=idOf(f);if(!k)continue;
  const ps=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;
  const big=ps.map(c=>({type:'Polygon',coordinates:c})).sort((a,b)=>geo.geoArea(b)-geo.geoArea(a))[0];
  const a=geo.geoArea(big);if(!pts[k]||a>pts[k].a)pts[k]={a,c:geo.geoCentroid(big)}}
const C=[],miss=[];
for(const k in by){const d=by[k].d,ys=Object.keys(d).map(Number).filter(y=>y>=Y0&&d[y][0]>0);if(!ys.length)continue;
  const s=Math.min(...ys),c=PT[k]||pts[k]?.c;if(!c){miss.push(k+' '+by[k].n);continue}
  const e=[],p=[];for(let y=s;y<=Y1;y++){e.push(Math.round((d[y]?.[0]||0)*100));p.push(Math.round((d[y]?.[2]||0)/1e3))}
  const base=Math.round((d[s][1]-d[s][0])*100);
  const last=(base+e.reduce((a,b)=>a+b,0))/100;if(Math.abs(last-d[Y1][1])>2)throw Error(`누적 불일치 ${k} ${last} ${d[Y1][1]}`);
  C.push({k,n:KO[k]||iso.getName(k,'ko')||by[k].n,c:c.map(v=>+v.toFixed(2)),s,b:base,e,p})}
if(miss.length)console.log('좌표 없음:',miss);
const W=[],WU=[],WP=[];for(let y=Y0;y<=Y1;y++){W.push(Math.round(world[y][0]));WU.push(Math.round(world[y][1]));WP.push(Math.round(world[y][2]/1e3))}
// 국가 합 + 국제 항공·해운 등 = 세계. 국가 합이 세계를 넘으면 오류
const sum=C.reduce((a,c)=>a+c.e.at(-1)/100,0);if(sum>W.at(-1)*1.005)throw Error('국가 합계 초과');
console.log(C.length,'곳',Y0,Y1,'국가합/세계',(sum/W.at(-1)).toFixed(4));
fs.writeFileSync('../data/data.js','window.CO2='+JSON.stringify({y0:Y0,y1:Y1,w:W,wu:WU,wp:WP,c:C})+';\nwindow.LAND='+JSON.stringify(topo)+';\n');
buildSync({stdin:{contents:"export {geoOrthographic,geoPath,geoGraticule10,geoContains,geoDistance} from 'd3-geo';export {feature,mesh} from 'topojson-client';",resolveDir:'.'},bundle:true,minify:true,format:'iife',globalName:'G',outfile:'../vendor/geo.js'});
