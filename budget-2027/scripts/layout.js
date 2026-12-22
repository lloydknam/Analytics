// 버블 지도 좌표 미리 계산: node scripts/layout.js (d3-hierarchy 필요)
const fs=require('fs'),path=require('path');const {packSiblings,packEnclose}=require('d3-hierarchy');
const dir=path.join(__dirname,'../data');const D=JSON.parse(fs.readFileSync(dir+'/budget2027.json'));
const F={'사회복지':'복지·보건·고용','보건':'복지·보건·고용','교육':'교육','농림수산':'농림·수산','일반·지방행정':'일반·지방행정','국방':'국방·외교','통일·외교':'국방·외교','산업·중소기업및에너지':'산업·에너지','환경':'환경','과학기술':'과학·통신','통신':'과학·통신','교통및물류':'교통·국토','국토및지역개발':'교통·국토','공공질서및안전':'안전','문화및관광':'문화'};
const by={dir:i=>i[7]>0?'증액':'감액',field:i=>F[i[3]]||'예비비'};
function lay(fn,W,ord){
  const g={};D.items.forEach((it,k)=>{const n=fn(it);(g[n]=g[n]||[]).push({k,r:Math.max(1.1,Math.sqrt(Math.abs(it[7]))*.62)+.55})});
  let C=Object.entries(g).map(([n,a])=>{a.sort((x,y)=>y.r-x.r);packSiblings(a);const e=packEnclose(a);return{n,a,e}});
  C.sort((x,y)=>ord?ord.indexOf(x.n)-ord.indexOf(y.n):y.e.r-x.e.r);
  const lab=34,pad=16;
  const place=s=>{let rows=[],row=[],w=0;for(const c of C){const cw=Math.max(c.e.r*2*s,92)+pad;if(w+cw>W&&row.length){rows.push([row,w]);row=[];w=0}row.push([c,cw]);w+=cw}rows.push([row,w]);
    let y=0,pos=[];for(const[r,w0]of rows){const h=Math.max(...r.map(q=>q[0].e.r))*2*s;let x=(W-w0)/2;for(const[c,cw]of r){pos.push([c,x+cw/2,y+lab+h/2]);x+=cw}y+=h+lab+pad}return{pos,H:y,ok:rows.every(r=>r[1]<=W)}};
  let s=W>600?1.0:.62,p;if(W>600&&ord)s=1.05;while(!(p=place(s)).ok||(W>600&&p.H>640))s*=.97;
  const xy=new Array(D.items.length);const L=[];
  for(const[c,cx,cy]of p.pos){L.push([c.n,Math.round(cx),Math.round(cy-c.e.r*s-10),+c.a.reduce((t,q)=>t+D.items[q.k][7],0).toFixed(0),c.a.length]);
    for(const q of c.a)xy[q.k]=[+(cx+(q.x-c.e.x)*s).toFixed(1),+(cy+(q.y-c.e.y)*s).toFixed(1),+((q.r-.55)*s).toFixed(2)]}
  return{W,H:Math.ceil(p.H),L,xy}}
const o={};for(const[w,W]of[['wide',1000],['narrow',400]])o[w]={dir:lay(by.dir,W,['증액','감액']),field:lay(by.field,W)};
fs.writeFileSync(dir+'/layout.json',JSON.stringify(o));for(const w in o)for(const k in o[w])console.log(w,k,o[w][k].H,JSON.stringify(o[w][k].L));
