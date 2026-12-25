(()=>{'use strict';
const D=DATA,A=D.agencies,$=s=>document.querySelector(s),F=['금융·공제','과학·산업','에너지·환경','국토·교통','보건·의료','복지·고용','문화·방송','농림·해양','교육·연구','행정·안전'],
SIDO=['세종','대전','충남','충북','강원','전북','전남광주','대구','경북','부산','울산','경남','제주'],CAP='수도권',RC={},W0={x:38,y:8,w:386,h:694};
/* 색: 예산지도 레포 tidy-tree.js의 여섯 색과 단계(TONES)를 그대로 쓴다. 수도권은 뿌리 색, 이웃한 시도는 서로 다른 색 */
const PAL=['#7cc4ff','#5fe3a1','#c9a7ff','#ffc27a','#ff8fa3','#8ef0e6'],TONES=[0,.3,-.25,.55],tone=(x,i)=>{const v=TONES[i],t=v>=0?255:0,k=Math.abs(v);return'#'+[1,3,5].map(j=>{const c=parseInt(x.slice(j,j+2),16);return Math.round(c+(t-c)*k).toString(16).padStart(2,'0')}).join('')};
const RB={[CAP]:'#9aa4b2'};RC[CAP]='#9aa4b2';for(const[k,p,i]of[['세종',0,0],['울산',0,2],['전북',1,0],['대구',1,2],['충북',2,0],['전남광주',2,2],['경북',3,0],['충남',3,2],['대전',4,0],['부산',4,2],['강원',5,0],['경남',5,2],['제주',3,1]])RC[k]=tone(PAL[p],i),RB[k]=PAL[p];
const RM=matchMedia('(prefers-reduced-motion:reduce)'),NARROW=matchMedia('(max-width:1199px)');
const count=(l,k)=>l.reduce((o,a)=>(o[a[k]]=(o[a[k]]||0)+1,o),{}),sum=(l,k)=>l.reduce((t,a)=>t+(a[k]||0),0),clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),press=(el,v)=>el.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===String(v)));
const won=v=>v>=1e6?(v/1e6).toFixed(v>=1e7?0:1).replace('.0','')+'조':Math.round(v/100).toLocaleString()+'억',ppl=v=>Math.round(v).toLocaleString()+'명',man=v=>v>=1e4?(v/1e4).toFixed(1).replace('.0','')+'만':Math.round(v).toLocaleString(),big={h:ppl,b:v=>won(v)+'원'};
const S={r:1,m:'h',f:'',c:'',s:'',q:'',a:-1,ph:'2'};
/* 지역 색: 2차는 진하게, 1차는 흰색을 섞어 연하게 */
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),mixc=(a,b,p)=>{const x=rgb(a),y=rgb(b);return'#'+x.map((v,i)=>Math.round(v*p+y[i]*(1-p)).toString(16).padStart(2,'0')).join('')},lum=h=>{const v=rgb(h).map(c=>(c/=255)<=.04045?c/12.92:((c+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2]},INK='#12222C';
const Q={};for(const k in RC){const c=RC[k],o=RB[k];Q[k]={c,o,t:mixc(o,'#ffffff',.4),e:mixc(o,INK,.84),d:mixc(c,INK,.68),land:mixc(o,'#ffffff',.2),line:mixc(o,INK,.92),txt:mixc(c,INK,.4),on:1.05/(lum(c)+.05)>=4.5?'#fff':INK}}
/* 초성 검색 */
const CHO='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ',norm=s=>s.replace(/[\s·]/g,'').toLowerCase(),cho=s=>[...s].map(c=>{const n=c.charCodeAt(0)-44032;return n>=0&&n<11172?CHO[n/588|0]:c}).join('');
A.forEach((a,i)=>{a.i=i;a.col=Q[a.s];a.k=norm(a.n+(a.now?' '+a.now:''));a.kc=cho(a.k)});
const isCho=q=>q&&[...q].every(c=>CHO.includes(c)),fits=(a,s=S)=>(!s.f||a.f===s.f)&&(!s.c||a.c===s.c||(s.c===CAP&&a.p===2&&!a.from))&&(!s.s||a.s===s.s)&&(!s.q||(isCho(s.q)?a.kc:a.k).includes(s.q));
/* ---------- 지도 ---------- */
const cv=$('#cv'),cx=cv.getContext('2d'),stage=$('#stage'),land=D.land.map(l=>({p:new Path2D(l.d),q:Q[l.s]})),stay=D.layout.n.stay,N=A.length,M=N+stay.length,P=7,HQ=D.hq,ZL=D.zl,GU=D.gun.map(g=>({...g,p:new Path2D(g.d),at:null,w:0})),GN=g=>g.n.split(' ').pop();
// 원마다 출발 x,y · 도착 x,y · 반지름 · 진하기 · 출발 때 반지름을 용수철로 움직인다
const X=new Float32Array(M*P),V=new Float32Array(M*P),T=new Float32Array(M*P),CX=new Float32Array(M),CY=new Float32Array(M),CR=new Float32Array(M),PR=new Float32Array(N);
const seed=i=>{const v=Math.sin(i*127.1+11.7)*43758.5453;return v-Math.floor(v)},delay=A.map((a,i)=>seed(i)*.48);
const nodes={},cities=Object.keys(D.layout.h.nodes);cities.forEach(k=>nodes[k]={x:[0,0],y:[0,0],r:[0,0]});
const view={x:[0,0],y:[0,0],k:[0,0]},goal={x:0,y:0,k:0};let zk=0,C={},box={},w=0,h=0,home=1,dpr=1,t=0,run=0,last=0,hover=-1,settled=false,tw=null;
const spring=(s,to,om,dt)=>{const d=s[0]-to,c=s[1]+om*d,e=Math.exp(-om*dt);s[0]=to+(d+c*dt)*e;s[1]=(s[1]-om*c*dt)*e;return Math.abs(s[0]-to)+Math.abs(s[1])*.05};
const inout=x=>x<.5?4*x*x*x:1-(2-2*x)**3/2;
function colors(){const g=getComputedStyle(document.documentElement);for(const k of['ink','sub'])C[k]=g.getPropertyValue('--'+k).trim()}
/* 수도권: 확대할수록 원을 줄여 본사 위치에 가깝게 놓는다. 배율 1·2·4·8·16의 배치를 미리 계산해 두고 사이를 잇는다 */
let zl=0;const shrink=()=>2**(-D.al[S.m]*zl),fade=(a,b)=>clamp((zl-a)/(b-a),0,1);
function start(i){const s=D.layout[S.m].start[i],j=Math.min(ZL.length-2,Math.floor(zl)),u=zl-j;return[s[j*2]*(1-u)+s[j*2+2]*u,s[j*2+1]*(1-u)+s[j*2+3]*u]}
function retarget(){zl=clamp(Math.log2((drag?view.k[0]:goal.k)/home)||0,0,ZL.length-1);const L=D.layout[S.m],q=shrink(),n=S.m==='n',v=1-fade(.4,1.3);
 for(let i=0;i<M;i++){const o=i*P;if(i<N){if(!HQ[i]||!L.start[i])continue;[T[o],T[o+1]]=start(i);T[o+6]=L.pos[i][2]*q}else T[o+5]=v*(S.f||S.q||S.s?.12:1);if(RM.matches)for(const j of[0,1,5,6])X[o+j]=T[o+j]}}
const onCap=()=>{const q=nodes[CAP].to;return zl>.7&&Math.hypot(goal.x-q.x0,goal.y-q.y0)<48},at0=()=>(tw?tw.to:t)<.05,here=()=>at0()&&(S.c===CAP||onCap());
function target(snap){const L=D.layout[S.m],n=S.m==='n',hot=S.f||S.q||S.s;
 for(let i=0;i<M;i++){const o=i*P,q=i<N?L.pos[i]:null,s=q?null:stay[i-N];T[o]=q?q[3]:s[0];T[o+1]=q?q[4]:s[1];T[o+2]=q?q[0]:s[2];T[o+3]=q?q[1]:s[3];T[o+4]=T[o+6]=q?q[2]:n?3.9:0;T[o+5]=hot&&!(q&&fits(A[i],{...S,c:''}))?.12:1}
 retarget();if(snap||RM.matches){X.set(T);V.fill(0)}
 for(const k of cities){const v=L.nodes[k],q=nodes[k];q.to=v;if(snap||RM.matches)for(const z of'xyr')q[z]=[v[z],0]}
 wake()}
const prog=i=>A[i].p===2?clamp((t-delay[i])/.52,0,1):1;
function path(i,p){const o=i*P,ax=X[o],ay=X[o+1],bx=X[o+2],by=X[o+3];if(p>=1)return[bx,by];if(p<=0)return[ax,ay];
 const dx=bx-ax,dy=by-ay,mx=(ax+bx)/2+dy*.2,my=(ay+by)/2-dx*.2,u=1-p;return[u*u*ax+2*u*p*mx+p*p*bx,u*u*ay+2*u*p*my+p*p*by]}
const sx=x=>(x-view.x[0])*view.k[0]+box.cx,sy=y=>(y-view.y[0])*view.k[0]+box.cy,wx=x=>(x-box.cx)/view.k[0]+view.x[0],wy=y=>(y-box.cy)/view.k[0]+view.y[0];
function wake(){settled=false;if(!run){last=0;run=requestAnimationFrame(frame)}}
function frame(now){const dt=last?Math.min((now-last)/1000,.04):.016;last=now;let e=0;
 if(tw){const p=clamp((now-(tw.at??=now))/tw.ms,0,1);setT(tw.from+(tw.to-tw.from)*p);if(p>=1){tw=null;icon()}}
 {const q=drag?view.k[0]:goal.k;if(Math.abs(q-zk)>zk*.004){zk=q;retarget()}}
 for(let j=0;j<M*P;j++){const d=X[j]-T[j];if(d===0&&V[j]===0)continue;const om=11,c=V[j]+om*d,x=Math.exp(-om*dt);X[j]=T[j]+(d+c*dt)*x;V[j]=(V[j]-om*c*dt)*x;const a=Math.abs(X[j]-T[j]);if(a<.02&&Math.abs(V[j])<.1){X[j]=T[j];V[j]=0}else e+=a+.01}
 for(const k of cities){const q=nodes[k];for(const z of'xyr')if(spring(q[z],q.to[z],11,dt)>.03)e+=.1}
 if(!drag){const u=Math.log(view.k[0]),kk=[u,view.k[1]];const a=spring(kk,Math.log(goal.k),13,dt);view.k[0]=Math.exp(kk[0]);view.k[1]=kk[1];const b=(spring(view.x,goal.x,13,dt)+spring(view.y,goal.y,13,dt))*view.k[0];if(a>.0008||b>.12)e+=.1;else{view.k=[goal.k,0];view.x=[goal.x,0];view.y=[goal.y,0]}}
 paint();const busy=e>.02||tw||drag;if(busy)run=requestAnimationFrame(frame);else{run=0;settled=true;place();write();paint();legend()}}
function paint(){const k=view.k[0];cx.setTransform(dpr,0,0,dpr,0,0);cx.fillStyle='#fff';cx.fillRect(0,0,w,h);{const g=glow();cx.imageSmoothingEnabled=true;cx.globalAlpha=1-.85*fade(.4,2);cx.drawImage(g,sx(-60),sy(-60),g.width/g.z*k,g.height/g.z*k);cx.globalAlpha=1}
 cx.setTransform(dpr*k,0,0,dpr*k,dpr*(box.cx-view.x[0]*k),dpr*(box.cy-view.y[0]*k));cx.lineJoin='round';cx.lineWidth=1/k;
 for(const l of land){cx.fillStyle=l.q.land;cx.strokeStyle=l.q.line;cx.fill(l.p);cx.stroke(l.p)}
 cx.setTransform(dpr,0,0,dpr,0,0);
 if(zl>.6)gus(k);
 // 도시의 실제 위치
 cx.strokeStyle=C.sub;cx.fillStyle=C.sub;cx.lineWidth=1;cx.globalAlpha=.75;for(const c of cities){const q=nodes[c];if(c===CAP)continue;const d=Math.hypot(q.x[0]-q.to.x0,q.y[0]-q.to.y0);if(d>q.r[0]*.6){const a=sx(q.to.x0),b=sy(q.to.y0);cx.beginPath();cx.moveTo(a,b);cx.lineTo(sx(q.x[0]),sy(q.y[0]));cx.stroke();cx.beginPath();cx.arc(a,b,2,0,7);cx.fill()}}
 if(S.r&&!hotSel())arrows(k);
 // 선택한 곳으로 가는 길
 if(zl>1.4&&t<1)pins(k);
 cx.lineCap='round';if(hotSel()){for(let i=0;i<N;i++){const a=A[i];if(a.p!==2||!(S.a>=0?i===S.a:a.c===S.c&&fits(a)))continue;cx.strokeStyle=a.col.c;cx.globalAlpha=S.a>=0?.95:.4;cx.lineWidth=S.a>=0?2.4:1.2;cx.beginPath();for(let j=0;j<=20;j++){const q=path(i,j/20);cx[j?'lineTo':'moveTo'](sx(q[0]),sy(q[1]))}cx.stroke()}}
 const n=S.m==='n';
 for(let i=0;i<M;i++){const o=i*P,p=i<N?PR[i]=inout(prog(i)):inout(t),q=i<N?path(i,p):[X[o]+(X[o+2]-X[o])*p,X[o+1]+(X[o+3]-X[o+1])*p],r=(X[o+6]+(X[o+4]-X[o+6])*p)*k,x=CX[i]=sx(q[0]),y=CY[i]=sy(q[1]);CR[i]=r;if(r<.3||X[o+5]<.02||x<-r||y<-r||x>w+r||y>h+r)continue;
  const a=A[i],col=a?a.p===1?a.col.e:a.col.c:RC[CAP],fill=a?a.p===1?a.col.t:a.col.c:RC[CAP];cx.globalAlpha=X[o+5];
  if(p>0&&p<1&&a){const b=path(i,Math.max(0,p-.07));cx.strokeStyle=col;cx.globalAlpha=.3*X[o+5];cx.lineWidth=Math.max(1.2,r*1.2);cx.beginPath();cx.moveTo(sx(b[0]),sy(b[1]));cx.lineTo(x,y);cx.stroke();cx.globalAlpha=X[o+5]}
  cx.beginPath();cx.arc(x,y,r,0,7);if(a&&!n&&!a[S.m]){cx.fillStyle='#fff';cx.fill();cx.lineWidth=Math.min(2.4,Math.max(1.3,r*.3));cx.strokeStyle=col;cx.stroke()}else{cx.fillStyle=fill;cx.fill();if(a&&a.p===1){cx.lineWidth=r>12?1.4:.9;cx.strokeStyle=col;cx.stroke()}else{cx.lineWidth=r>12?1.6:r>4?1.1:.8;cx.strokeStyle=a?a.col.d:Q[CAP].d;cx.stroke()}}
  if(a&&r>21&&X[o+5]>.5)name(a,x,y,r)}
 for(const i of[hover,S.a])if(i>=0&&CR[i]>.3){cx.globalAlpha=1;cx.lineWidth=i===S.a?3:2;cx.strokeStyle=C.ink;cx.beginPath();cx.arc(CX[i],CY[i],CR[i]+(i===S.a?3.5:2),0,7);cx.stroke()}
 cx.globalAlpha=1;if(zl>1)words();moveLabels()}
const TX=(s,x,y,c,hw=3.4)=>{cx.lineJoin='round';cx.lineWidth=hw;cx.strokeStyle='#ffffffe6';cx.strokeText(s,x,y);cx.fillStyle=c;cx.fillText(s,x,y)};
function gus(k){const a=fade(.6,1.6);cx.setTransform(dpr*k,0,0,dpr*k,dpr*(box.cx-view.x[0]*k),dpr*(box.cy-view.y[0]*k));cx.globalAlpha=a;cx.lineJoin='round';
 for(const l of land)if(l.q===Q[CAP]){cx.fillStyle='#fff';cx.fill(l.p);cx.fillStyle=GG;cx.fill(l.p)}for(const g of GU){cx.fillStyle=g.o?GS:GG;cx.fill(g.p)}cx.strokeStyle=GL;cx.lineWidth=1.3/k;for(const g of GU)cx.stroke(g.p);cx.setTransform(dpr,0,0,dpr,0,0);cx.globalAlpha=1}
// 겹치지 않게 밀려난 원은 가는 선으로 본사가 있는 동과 잇는다
function pins(k){cx.lineWidth=1;cx.strokeStyle=cx.fillStyle=C.sub;const f=fade(1.4,2.4);for(let i=0;i<N;i++){const q=HQ[i],o=i*P;if(!q||PR[i]>0||X[o+5]<.5)continue;const x=sx(X[o]),y=sy(X[o+1]),u=sx(q[0]),v=sy(q[1]);if(Math.hypot(x-u,y-v)<X[o+6]*k+2)continue;cx.globalAlpha=.55*f;cx.beginPath();cx.moveTo(u,v);cx.lineTo(x,y);cx.stroke();cx.globalAlpha=.9*f;cx.beginPath();cx.arc(u,v,1.7,0,7);cx.fill()}cx.globalAlpha=1}
// 확대해서 멈추면 구 이름과 큰 기관 이름을 빈자리에 쓴다
let tags=[];const GS=mixc(RC[CAP],'#ffffff',.15),GG=mixc(RC[CAP],'#ffffff',.045),GL=mixc(RC[CAP],'#ffffff',.36),GI=mixc(RC[CAP],INK,.42);
function write(){tags=[];for(const g of GU)g.at=null;if(zl<1.6)return;const k=view.k[0],sm=w<700,cir=[],put=[],fam=getFam(),hit=(x,y,b,h2,own)=>{if(x<6||y<6||x+b>w-6||y+h2>h-6)return true;for(const q of put)if(x<q[0]+q[2]&&q[0]<x+b&&y<q[1]+q[3]&&q[1]<y+h2)return true;for(const c of cir){if(c.i===own)continue;const dx=c.x-clamp(c.x,x,x+b),dy=c.y-clamp(c.y,y,y+h2);if(dx*dx+dy*dy<(c.r+1)**2)return true}return false};
 {const sr=stage.getBoundingClientRect();for(const e of document.querySelectorAll('.intro h1,.intro .lead,.dock,.zoom,.lg,.panel.on,#cap')){const z=e.getBoundingClientRect();put.push([z.left-sr.left-4,z.top-sr.top-4,z.width+8,z.height+8])}if(!NARROW.matches)put.push([0,0,336,h],[w-400,0,400,h])}const ui=put.slice();
 for(let i=0;i<N;i++)if(CR[i]>1&&X[i*P+5]>.05&&CX[i]>-40&&CY[i]>-40&&CX[i]<w+40&&CY[i]<h+40)cir.push({i,x:CX[i],y:CY[i],r:CR[i]});
 const gc={};if(t<1)A.forEach(a=>{if(a.gu&&fits(a))gc[a.gu]=(gc[a.gu]||0)+1});
 // 구 이름: 기관이 있는 곳부터
 const gs=sm?11.5:13;cx.font=`700 ${gs}px ${fam}`;for(const g of GU)g.c=Object.keys(gc).filter(q=>q.slice(3).replace(/시 /,' ')===g.n&&(q.slice(0,2)==='서울')===!!g.o).reduce((s,q)=>s+gc[q],0);
 for(const g of [...GU].sort((a,b)=>b.c-a.c)){if(!g.c&&zl<2.2&&!g.o)continue;const s=GN(g)+(g.c?' '+g.c:''),b=cx.measureText(s).width+4;for(const q of g.q){const x=sx(q[0]),y=sy(q[1]);if(!hit(x-b/2,y-8,b,16,-1)){g.at=q;g.s=s;g.o2=0;put.push([x-b/2-2,y-9,b+4,18]);break}}
  // 원이 가득한 구는 바깥 빈자리에 쓰고 선으로 잇는다
  const x=sx(g.q[0][0]),y=sy(g.q[0][1]);if(!g.at&&g.c>3&&!ui.some(q=>x>q[0]&&x<q[0]+q[2]&&y>q[1]&&y<q[1]+q[3])&&y>(NARROW.matches?box.t+30:0)){out:for(let r=26;r<(sm?84:130);r+=9)for(let j=0;j<16;j++){const u=x+Math.cos(j*.3927-1.57)*r*1.2,v=y+Math.sin(j*.3927-1.57)*r;if(!hit(u-b/2,v-8,b,16,-1)){g.at=g.q[0];g.s=s;g.o2=[u-x,v-y];put.push([u-b/2-2,v-9,b+4,18]);break out}}}}
 if(t>.05)return;
 // 기관 이름: 큰 원부터
 const fs=sm?10.5:11.5;cx.font=`600 ${fs}px ${fam}`;const sel=S.a;for(const c of cir.filter(c=>A[c.i].gu&&fits(A[c.i])&&c.r<=21).sort((a,b)=>(b.i===sel)-(a.i===sel)||b.r-a.r)){const s=A[c.i].n,b=cx.measureText(s).width+4;if(b>(sm?104:170)&&c.i!==sel)continue;for(const[u,v]of[[1,0],[-1,0],[0,1],[0,-1]]){const x=c.x+u*(c.r+3+b/2)-b/2,y=c.y+v*(c.r+9)-7;if(!hit(x,y,b,14,c.i)){put.push([x,y,b,14]);tags.push({i:c.i,s,u,v,b});break}}}}
function words(){const fam=getFam(),sm=w<700,f=fade(1.4,2);if(!f)return;cx.textBaseline='middle';cx.textAlign='center';cx.globalAlpha=f;cx.font=`700 ${sm?11.5:13}px ${fam}`;for(const g of GU)if(g.at){let x=sx(g.at[0]),y=sy(g.at[1]);if(g.o2){cx.strokeStyle=GI;cx.lineWidth=1.2;cx.beginPath();cx.moveTo(x,y);cx.lineTo(x+=g.o2[0],y+=g.o2[1]);cx.stroke()}TX(g.s,x,y,GI,4)}
 cx.font=`600 ${sm?10.5:11.5}px ${fam}`;for(const q of tags){if(PR[q.i]>0)continue;TX(q.s,CX[q.i]+q.u*(CR[q.i]+3+q.b/2),CY[q.i]+q.v*(CR[q.i]+9),INK)}cx.globalAlpha=1}
// 시도 색이 바깥으로 번지는 바탕. 한 번만 그려 두고 확대·이동에 맞춰 늘린다
let gw;function glow(){if(gw)return gw;const z=1.4,c=document.createElement('canvas'),g=c.getContext('2d'),F=4000;c.z=z;c.width=560*z;c.height=830*z;for(const l of land){g.save();g.shadowColor=l.q.o+'b0';g.shadowBlur=34*z;g.shadowOffsetX=F;g.setTransform(z,0,0,z,60*z-F,60*z);g.fillStyle='#000';g.fill(l.p);g.restore()}return gw=c}
const hotSel=()=>S.a>=0||S.c&&S.c!==CAP;
let AR=[];
// 수도권에서 시도로 가는 화살표. 굵기는 그 시도로 가는 2차 기관 수
const RT2=SIDO.map(s=>{const l=A.filter(a=>a.p===2&&a.s===s&&!a.from),n=count(l,'c');return{s,n:l.length,c:Object.keys(n).sort((a,b)=>n[b]-n[a])[0]}}).sort((a,b)=>b.n-a.n);
function arrows(k){const f=inout(clamp(t*1.15,0,1));if(f<.02)return;const o=nodes[CAP],x0=sx(o.to.x0-4),y0=sy(o.to.y0+6),z=clamp(k/home,1,2.2),hot=S.f||S.q||S.s;cx.lineCap='butt';cx.lineJoin='round';AR=[];
 for(const g of RT2){if(hot&&!A.some(a=>a.p===2&&a.s===g.s&&fits(a)))continue;const q=nodes[g.c],ex=sx(q.x[0]),ey=sy(q.y[0]),dx=ex-x0,dy=ey-y0,bd={전북:-.2,전남광주:-.26,제주:-.27,충남:-.14,세종:-.1}[g.s]??.16,mx=(x0+ex)/2+dy*bd,my=(y0+ey)/2-dx*bd,L=Math.hypot(ex-mx,ey-my)||1,rr=q.r[0]*k+3,x1=ex-(ex-mx)/L*rr,y1=ey-(ey-my)/L*rr,wd=(1+Math.sqrt(g.n)*.68)*z*Math.min(1,home*1.15),hd=wd*2.1+4,at=p=>{const u=1-p;return[u*u*x0+2*u*p*mx+p*p*x1,u*u*y0+2*u*p*my+p*p*y1]};
  const len=Math.hypot(x1-x0,y1-y0);if(len<hd*1.6)continue;const tip=at(f),b=at(Math.max(0,f-hd/len)),an=Math.atan2(tip[1]-b[1],tip[0]-b[0]),gr=cx.createLinearGradient(x0,y0,tip[0],tip[1]),c=RC[g.s],ws=cx.createLinearGradient(x0,y0,tip[0],tip[1]);ws.addColorStop(0,'#ffffff00');ws.addColorStop(.35,'#ffffff');ws.addColorStop(1,'#ffffff');gr.addColorStop(0,RC[CAP]+'80');gr.addColorStop(.12,RC[CAP]);gr.addColorStop(.6,c);gr.addColorStop(1,c);
  for(let i=2;i<=30;i++)AR.push([...at(f*i/30),wd/2+1]);
  const line=()=>{cx.beginPath();const e=Math.max(0,f-hd*.75/len);for(let i=0;i<=24;i++){const p=at(e*i/24);cx[i?'lineTo':'moveTo'](p[0],p[1])}cx.stroke()},head=()=>{cx.beginPath();cx.moveTo(tip[0],tip[1]);for(const s of[1,-1]){const v=an+Math.PI-s*.46;cx.lineTo(tip[0]+Math.cos(v)*hd,tip[1]+Math.sin(v)*hd)}cx.closePath()};
  cx.globalAlpha=.85;cx.strokeStyle=ws;cx.lineWidth=wd+2.6;line();cx.strokeStyle='#fff';head();cx.lineWidth=2.6;cx.stroke();cx.globalAlpha=1;cx.strokeStyle=gr;cx.lineWidth=wd;line();cx.fillStyle=c;head();cx.fill()}}
// 확대하면 원 안에 이름을 쓴다. 되도록 낱말 사이에서 줄을 바꾼다
const WORD=/(?=KPS|KDN|한국|공사|공단|연구|진흥|평가|재단|위원회|공제회|서비스|보험|기술|정보|안전|관리|의료|개발|교육|기념|국민|체육|물류|시설|지원|발전|전력|산업|복지|협회|중앙회|센터|거래소|자원|교통|환경|금융|심사|적십자|수력|원자력|토지|주택|농수산|식품|유통|가스|전기|근로)/;
function split(s,ln,per){const ok=new Set();let n=0;for(const p of s.split(WORD)){n+=p.length;ok.add(n)}const out=[];let at=0;for(let j=1;j<ln;j++){const want=at+(s.length-at)/(ln-j+1);let b=Math.round(want),d=9;for(const c of ok){const left=s.length-c;if(c>at+1&&c-at<=per&&left<=per*(ln-j)&&left>1&&Math.abs(c-want)<d)d=Math.abs(c-want),b=c}out.push(s.slice(at,b));at=b}out.push(s.slice(at));return out}
function name(a,x,y,r){const hollow=S.m!=='n'&&!a[S.m],s=a.n;let fs=Math.min(17,r*.36);const fam=getFam();for(;fs>=10;fs-=1){const per=Math.floor(r*1.55/(fs*.93)),ln=Math.ceil(s.length/per);if(per>1&&ln*fs*1.22<r*1.35){const cut=split(s,ln,per);cx.font=`600 ${fs}px ${fam}`;cx.textAlign='center';cx.textBaseline='middle';cx.fillStyle=hollow||a.p===1?INK:a.col.on;const v=r>46&&a[S.m]?big[S.m](a[S.m]):'',tot=ln+(v?1:0);for(let j=0;j<ln;j++)cx.fillText(cut[j],x,y+(j-(tot-1)/2)*fs*1.24);if(v){cx.font=`500 ${fs*.88}px ${fam}`;cx.fillText(v,x,y+(ln-(tot-1)/2)*fs*1.24+2)}return}}}
let fam;const getFam=()=>fam||=getComputedStyle(document.body).fontFamily;
/* 도시 이름 */
const L={},cnt=count(A,'c');cities.sort((a,b)=>(b===CAP)-(a===CAP)||(cnt[b]||0)-(cnt[a]||0)).forEach(c=>{const b=document.createElement('button');b.type='button';if(c!==CAP&&cnt[c]<5)b.className='s';b.style.setProperty('--t',Q[c===CAP?CAP:D.sido[c]].txt);b.onclick=()=>pickCity(c);$('#labels').append(b);L[c]={b,x:0,y:1,e:0,t:'',w:0}});
const mx=document.createElement('canvas').getContext('2d');
function texts(){const hot=S.f||S.q||S.s;let moved=0;const v={},n={};
 A.forEach((a,i)=>{if(a.p===2&&!a.from&&prog(i)>=1)moved++;if(hot&&!fits(a,{...S,c:''}))return;const at=a.p===1||prog(i)>=1?a.c:a.from||CAP;n[at]=(n[at]||0)+1;v[at]=(v[at]||0)+(S.m==='n'?1:a[S.m]||0)});
 if(S.m==='n'&&!hot)v[CAP]=(v[CAP]||0)+166;
 for(const c of cities){const l=L[c],val=v[c]||0,s=val?S.m==='n'?String(val):S.m==='h'?man(val):won(val):'',tx=c+(s&&s!=='0억'&&!l.sh&&(c===CAP||cnt[c]>=5||view.k[0]>home*2)?' '+s:'');if(tx!==l.t){l.t=tx;l.b.textContent=tx;mx.font=`700 ${l.b.classList.contains('s')?11.5:13}px ${getFam()}`;l.w=mx.measureText(tx).width+10}
  l.b.classList.toggle('off',!!hot&&!n[c])}
 const ro=`174곳 중 <b>${moved}곳</b> 이동`;if($('#ro').innerHTML!==ro)$('#ro').innerHTML=ro}
function place(){const k=view.k[0],done=[],H=26;for(const c of cities)L[c].sh=false;texts();
 const cir=cities.filter(c=>c!==CAP||S.m==='n'||t<.9).map(c=>({c,x:sx(nodes[c].x[0]),y:sy(nodes[c].y[0]),r:(c===CAP?nodes[c].r[0]+(26-nodes[c].r[0])*fade(0,2):nodes[c].r[0])*k}));
 const zones=[...document.querySelectorAll('.intro h1,.intro .lead,.dock,.zoom,.lg,#cap')].map(e=>e.getBoundingClientRect()),sr=stage.getBoundingClientRect();for(const z of zones)done.push([z.left-sr.left,z.top-sr.top,z.width,z.height]);if(!NARROW.matches)done.push([box.r,0,w-box.r,h],[0,0,340,h]);const fixed=done.length;
 for(const c of cities){const l=L[c],q=nodes[c],x=sx(q.x[0]),y=sy(q.y[0]),r=q.r[0]*k;let bs=1e9,b=null;if(c===CAP&&zl>1.2){l.b.classList.add('hid');l.b.tabIndex=-1;continue}
  const cand=c===CAP?S.m!=='n'&&t>=1?[[0,0]]:[[0,-1],[0,1]]:[[0,1],[1,0],[-1,0],[0,-1],[.72,.72],[-.72,.72],[.72,-.72],[-.72,-.72],...(cnt[c]>=12?[[0,0]]:[])];
  const look=()=>{bs=1e9;cand.forEach(([u,v],i)=>[0,7,15,24].forEach(e=>{const px=x+u*(r+e+1+l.w/2),py=y+v*(r+e+H/2-1),bx=px-l.w/2,by=py-H/2;let s=(u||v||c===CAP?i*.7:22)+e*.4-(l.x===u&&l.y===v&&l.e===e?2:0);if(bx<4||bx+l.w>w-4)s+=80;
   let own=99,oth=99;for(const z of cir){const dx=z.x-clamp(z.x,bx+4,bx+l.w-4),dy=z.y-clamp(z.y,by+4,by+H-4),o=z.r-Math.hypot(dx,dy);if(z.c===c)own=-o;else oth=Math.min(oth,-o);if(o>0)s+=z.c===c?1:16+o*3}
   // 다른 도시 원에 더 가까우면 그 도시 이름으로 읽힌다
   if(c!==CAP&&S.r&&!hotSel()){let m=0;for(const q of AR)if(q[0]>bx-q[2]&&q[0]<bx+l.w+q[2]&&q[1]>by+5-q[2]&&q[1]<by+H-5+q[2])m++;s+=Math.min(m*4,10)}
   if(c!==CAP&&oth<own+3&&oth<14)s+=20;
   done.forEach((d,j)=>{const ox=Math.min(bx+l.w,d[0]+d[2])-Math.max(bx,d[0]),oy=Math.min(by+H,d[1]+d[3])-Math.max(by,d[1]);if(ox>1&&oy>1)s+=60+Math.min(ox*oy,400)*.2});
   if(s<bs)bs=s,b=[u,v,e,bx,by]}))};look();
  // 자리가 좁으면 숫자를 빼고 이름만 둔다
  if(bs>=16&&l.t!==c&&c!==S.c){l.sh=true;l.t=c;l.b.textContent=c;mx.font=`700 ${l.b.classList.contains('s')?11.5:13}px ${getFam()}`;l.w=mx.measureText(c).width+10;look()}
  l.x=b[0];l.y=b[1];l.e=b[2];const hide=bs>=(l.b.classList.contains('s')&&!l.b.classList.contains('hid')?15:l.b.classList.contains('s')?13:60)&&c!==S.c;l.b.classList.toggle('hid',hide);l.b.classList.toggle('over',c!==CAP&&(!b[0]&&!b[1]||S.r&&!hotSel()&&AR.some(q=>q[0]>b[3]+3-q[2]&&q[0]<b[3]+l.w-3+q[2]&&q[1]>b[4]+5-q[2]&&q[1]<b[4]+H-5+q[2])));l.b.tabIndex=hide?-1:0;if(!hide)done.push([b[3],b[4],l.w,H]);l.b.setAttribute('aria-pressed',S.c===c)}}
function moveLabels(){if(!settled||tw)texts();const k=view.k[0];for(const c of cities){const l=L[c],q=nodes[c],r=q.r[0]*k,x=sx(q.x[0])+l.x*(r+l.e+1+l.w/2)-l.w/2,y=sy(q.y[0])+l.y*(r+l.e+10)-13;l.b.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`}}
function legend(){stage.classList.toggle('cv',onCap());const k=view.k[0],m=S.m;$('#k0').innerHTML=m==='n'?'<i class="d st"></i>수도권 잔류':'<i class="d u"></i>값 없음';
 if(m==='n'){$('#szk').textContent='원 하나가 기관 한 곳입니다';return}
 const all=m==='h'?[[100,'100명'],[500,'500명'],[2000,'2천 명'],[5000,'5천 명'],[20000,'2만 명']]:[[1e4,'100억원'],[1e5,'1천억원'],[1e6,'1조원'],[1e7,'10조원'],[1e8,'100조원']],lim=NARROW.matches?44:62,q=onCap()&&t<1?shrink():1,ok=all.map(([v,s])=>[2*D.k[m]*Math.sqrt(v)*k*q,s]).filter(a=>a[0]>=6&&a[0]<=lim).slice(-(NARROW.matches?2:3));
 $('#szk').innerHTML=ok.map(([d,s])=>`<span><i style="width:${d}px;height:${d}px"></i>${s}</span>`).join('')}
/* 화면 맞추기 */
function resize(){const r=stage.getBoundingClientRect();w=r.width;h=r.height;dpr=Math.min(devicePixelRatio||1,2);cv.width=w*dpr;cv.height=h*dpr;const n=NARROW.matches,lead=$('.lead').getBoundingClientRect().bottom-r.top,d=$('#dock').getBoundingClientRect().top-r.top;
 box=n?{l:6,r:w-6,t:lead+(w<900?-6:-60),b:d-4}:{l:344,r:w-416,t:18,b:h-18};box.cx=(box.l+box.r)/2;box.cy=(box.t+box.b)/2;
 const was=home;home=Math.min((box.r-box.l)/W0.w,(box.b-box.t)/W0.h);return was}
const homeGoal=()=>({x:W0.x+W0.w/2,y:W0.y+W0.h/2,k:home}),limits=()=>[home*.92,home*16];
function fly(g,snap){Object.assign(goal,g);goal.k=clamp(goal.k,...limits());if(snap||RM.matches){view.x=[goal.x,0];view.y=[goal.y,0];view.k=[goal.k,0]}zoomed();wake()}
function zoomed(){const z=goal.k>home*1.05;cv.classList.toggle('z',z);const off=Math.hypot(goal.x-W0.x-W0.w/2,goal.y-W0.y-W0.h/2)>20;$('#zh').hidden=!(z||off);$('#zi').disabled=goal.k>=limits()[1]*.99}
// 주어진 영역이 시트에 가리지 않게 보이는 자리로 옮긴다
function fitTo(x0,y0,x1,y1,fill,top=7){const vis=NARROW.matches&&sheet.open?{l:box.l,r:box.r,t:box.t+22,b:Math.max(box.t+190,innerHeight*.46-8)}:{l:box.l,r:box.r,t:NARROW.matches?box.t:40,b:NARROW.matches?box.b:h-40},k=clamp(Math.min((vis.r-vis.l)/(x1-x0),(vis.b-vis.t)/(y1-y0))*fill,home*(sheet.open&&NARROW.matches?.55:1),home*top);
 const cxv=(vis.l+vis.r)/2,cyv=(vis.t+vis.b)/2;goal.x=(x0+x1)/2-(cxv-box.cx)/k;goal.y=(y0+y1)/2-(cyv-box.cy)/k;goal.k=k;if(RM.matches){view.x=[goal.x,0];view.y=[goal.y,0];view.k=[k,0]}zoomed();wake()}
const fitNodes=l=>{const q=l.map(c=>D.layout[S.m].nodes[c]);fitTo(Math.min(...q.map(n=>n.x-n.r)),Math.min(...q.map(n=>n.y-n.r)),Math.max(...q.map(n=>n.x+n.r)),Math.max(...q.map(n=>n.y+n.r)),l.length>1?.8:.62)};
const CB=(()=>{const q=HQ.filter((v,i)=>v&&/^서울|^경기 (성남|과천|안양|의왕)/.test(A[i].gu));return[Math.min(...q.map(v=>v[0]))-3,Math.min(...q.map(v=>v[1]))-3,Math.max(...q.map(v=>v[0]))+3,Math.max(...q.map(v=>v[1]))+3]})();
function reveal(){if(S.a>=0&&here()&&HQ[S.a]){const q=HQ[S.a];fitTo(q[0]-13,q[1]-13,q[0]+13,q[1]+13,1,14)}else if(S.a>=0){const o=S.a*P,a=A[S.a],r=Math.max(T[o+4],4);if(a.p===2)fitTo(Math.min(T[o],T[o+2])-r-26,Math.min(T[o+1],T[o+3])-r-18,Math.max(T[o],T[o+2])+r+26,Math.max(T[o+1],T[o+3])+r+18,.92);else fitNodes([a.c])}else if(S.c===CAP)fitTo(...CB,.97,14);else if(S.c)fitNodes([S.c]);else if(S.s)fitNodes(cities.filter(c=>D.sido[c]===S.s));else fly(homeGoal())}
/* 이전 과정 */
const range=$('#t');function setT(v){t=v;range.value=Math.round(v*1000);range.style.setProperty('--t',v);range.setAttribute('aria-valuetext',v<=0?'지금':v>=1?'이전 뒤':`${Math.round(v*100)}% 이동`)}
function icon(){capb();$('#pi').setAttribute('d',tw?'M5 4h3.6v12H5zM11.4 4H15v12h-3.6z':t>=1?'M10 3.2a6.8 6.8 0 1 0 6.6 5.1l-2.1.6A4.6 4.6 0 1 1 10 5.4v2.4l4.2-3.5L10 .8z':'M6 3.5v13l10.5-6.5z');$('#play').setAttribute('aria-label',tw?'멈추기':t>=1?'처음부터 다시 재생':'이전 과정 재생')}
function toT(v,ms=2600){if(RM.matches||ms===0){tw=null;setT(v)}else if(Math.abs(v-t)>.001)tw={from:t,to:v,ms:ms*Math.max(.25,Math.abs(v-t))};icon();wake()}
const leave=()=>{if(S.c===CAP){S.c='';S.a=-1;closeSheet();sync()}},capb=()=>$('#cap').setAttribute('aria-pressed',S.c===CAP&&at0());
function capital(){auto=0;if(S.c===CAP&&t<.05){clear();return}Object.assign(S,{a:-1,s:'',c:CAP});closeSheet();toT(0,t?1000:0);sync()}
$('#cap').onclick=capital;
range.oninput=()=>{auto=0;if(range.value>50)leave();tw=null;setT(range.value/1000);icon();wake()};
$('#play').onclick=()=>{auto=0;if(tw){tw=null;icon();wake();return}if(t>=1)setT(0);leave();toT(1)};document.querySelectorAll('.ends button').forEach(b=>b.onclick=()=>{auto=0;if(+b.dataset.t)leave();toT(+b.dataset.t,1500)});
$('#rt').onclick=()=>{S.r^=1;rtb();wake()};const rtb=()=>$('#rt').setAttribute('aria-pressed',!!S.r);
/* 손과 마우스 */
let drag=null;const pts=new Map(),pos=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
const near=(x,y,slop)=>{let b=-1,d=slop;for(let i=0;i<N;i++){if(CR[i]<.3||X[i*P+5]<.5)continue;const q=Math.hypot(CX[i]-x,CY[i]-y)-CR[i];if(q<d)d=q,b=i}return b};
const rub=(v,a,b)=>{const m=70/view.k[0],f=o=>o*.55*m/(m+.55*o);return v<a?a-f(a-v):v>b?b+f(v-b):v},LX=[W0.x,W0.x+W0.w],LY=[W0.y,W0.y+W0.h];
cv.onpointerdown=e=>{if(e.button)return;auto=0;const p=pos(e);pts.set(e.pointerId,p);try{cv.setPointerCapture(e.pointerId)}catch{}
 // 움직이는 중에 잡으면 지금 자리에서 멈춘다
 goal.x=view.x[0];goal.y=view.y[0];goal.k=view.k[0];view.x[1]=view.y[1]=view.k[1]=0;
 drag={type:e.pointerType,x0:p[0],y0:p[1],moved:pts.size>1||!!drag?.moved,h:[[performance.now(),...p]],...base()};wake()};
function base(){const l=[...pts.values()],n=l.length,mx=l.reduce((s,p)=>s+p[0],0)/n,my=l.reduce((s,p)=>s+p[1],0)/n;return{ax:wx(mx),ay:wy(my),d:n>1?Math.hypot(l[0][0]-l[1][0],l[0][1]-l[1][1]):0,k:view.k[0]}}
cv.onpointermove=e=>{const p=pos(e);if(!pts.has(e.pointerId)){if(e.pointerType==='mouse'){const i=near(...p,3);if(i!==hover){hover=i;cv.classList.toggle('pt',i>=0);wake()}if(i>=0)tip(A[i],e);else untip()}return}
 pts.set(e.pointerId,p);if(!drag)return;const l=[...pts.values()],n=l.length;if(!drag.moved&&Math.hypot(p[0]-drag.x0,p[1]-drag.y0)<(drag.type==='mouse'?4:9))return;if(!drag.moved){drag.moved=true;Object.assign(drag,base())}untip();
 // 손가락 하나로 전국 화면을 밀면 페이지가 움직이게 둔다
 if(drag.type!=='mouse'&&n<2&&!cv.classList.contains('z'))return;cv.classList.add('drag');
 const X0=l.reduce((s,q)=>s+q[0],0)/n,Y0=l.reduce((s,q)=>s+q[1],0)/n;if(n>1&&drag.d)view.k[0]=clamp(drag.k*Math.hypot(l[0][0]-l[1][0],l[0][1]-l[1][1])/drag.d,limits()[0]*.8,limits()[1]*1.15);
 view.x[0]=rub(drag.ax-(X0-box.cx)/view.k[0],...LX);view.y[0]=rub(drag.ay-(Y0-box.cy)/view.k[0],...LY);drag.h.push([performance.now(),X0,Y0]);if(drag.h.length>6)drag.h.shift()};
const up=e=>{if(!pts.delete(e.pointerId)||!drag)return;if(pts.size){Object.assign(drag,base(),{moved:true,h:[]});return}
 const g=drag,p=pos(e);drag=null;cv.classList.remove('drag');goal.k=clamp(view.k[0],...limits());goal.x=view.x[0];goal.y=view.y[0];
 if(g.moved){const a=g.h[0],b=g.h.at(-1);if(a&&b&&b[0]-a[0]>8&&performance.now()-b[0]<60&&!RM.matches){const q=(b[0]-a[0])/1000,vx=-(b[1]-a[1])/q/view.k[0],vy=-(b[2]-a[2])/q/view.k[0];goal.x+=vx*.16;goal.y+=vy*.16;view.x[1]=vx;view.y[1]=vy}
  goal.x=clamp(goal.x,...LX);goal.y=clamp(goal.y,...LY)}
 else if(e.type==='pointerup')tap(...p,g.type);zoomed();wake()};cv.onpointerup=cv.onpointercancel=up;cv.onpointerleave=()=>{untip();if(hover>=0){hover=-1;wake()}};
function tap(x,y,type){const i=near(x,y,type==='mouse'?4:12);if(i<0){if(S.a>=0||S.c)clear();return}
 if(type!=='mouse'&&CR[i]<9&&view.k[0]<home*2.2){const a=A[i],c=a.p===1||PR[i]>=1?a.c:a.from||CAP;pickCity(c,true);return}pick(i,NARROW.matches)}
cv.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();auto=0;const p=pos(e),ax=wx(p[0]),ay=wy(p[1]),k=clamp(view.k[0]*Math.exp(-e.deltaY*.01),...limits());view.k=[k,0];view.x=[clamp(ax-(p[0]-box.cx)/k,...LX),0];view.y=[clamp(ay-(p[1]-box.cy)/k,...LY),0];Object.assign(goal,{x:view.x[0],y:view.y[0],k});zoomed();wake()},{passive:false});
const by=f=>()=>{auto=0;fly({x:goal.x,y:goal.y,k:goal.k*f})};$('#zi').onclick=by(1.8);$('#zo').onclick=()=>{auto=0;goal.k/1.8<=home*1.05?fly(homeGoal()):by(1/1.8)()};$('#zh').onclick=()=>{const f=document.activeElement===$('#zh');if(S.c===CAP&&t<.05){S.c='';S.a=-1;closeSheet();sync()}fly(homeGoal());if(f)$('#zi').focus()};
const tp=$('#tip');function tip(a,e){tp.innerHTML=`<b>${a.n}</b><br>${a.p===2?(a.from||a.gu)+'에서 '+a.c+'으로'.replace('으로',ro(a.c)):'1차, '+a.c}${vals(a)?'<br>'+vals(a):''}`;tp.style.opacity=1;const r=tp.getBoundingClientRect();tp.style.transform=`translate(${Math.min(e.clientX+14,innerWidth-r.width-8)}px,${e.clientY+18+r.height>innerHeight?e.clientY-r.height-10:e.clientY+18}px)`}const untip=()=>tp.style.opacity=0;
const ro=c=>{const n=(c.charCodeAt(c.length-1)-44032)%28;return n===0||n===8?'로':'으로'},vals=a=>[a.h&&ppl(a.h),a.b&&won(a.b)+'원'].filter(Boolean).join(', ');
/* ---------- 시트(좁은 화면) ---------- */
const pn=$('#panel'),sheet={open:false,y:[0,0],to:0,raf:0,h:0};
const snaps=()=>{sheet.h=pn.offsetHeight;return{full:0,half:Math.max(0,sheet.h-innerHeight*.54),off:sheet.h+10}};
function mode(){{const c=$('#cap'),n=NARROW.matches,p=n?$('.intro'):$('#dock');if(c.parentNode!==p)n?p.append(c):p.insertBefore(c,$('.rowm'))}if(NARROW.matches){if(!sheet.open){pn.inert=true;pn.classList.remove('on');pn.style.transform=''}}else{pn.inert=false;pn.classList.remove('on');pn.style.transform='';sheet.open=false}$('#find').setAttribute('aria-expanded',sheet.open)}
function slide(to,v){sheet.to=to;if(v!=null)sheet.y[1]=v;if(RM.matches){sheet.y=[to,0];pn.style.transform=`translateY(${to}px)`;if(!sheet.open)mode();return}let l=0;cancelAnimationFrame(sheet.raf);const f=n=>{const dt=l?Math.min((n-l)/1000,.04):.016;l=n;const e=spring(sheet.y,sheet.to,17,dt);if(e<.5){sheet.y=[sheet.to,0];if(!sheet.open)mode()}else sheet.raf=requestAnimationFrame(f);pn.style.transform=sheet.open||e>=.5?`translateY(${sheet.y[0]}px)`:''};sheet.raf=requestAnimationFrame(f)}
function openSheet(at='half'){if(!NARROW.matches)return;const s=snaps();if(!sheet.open){if(!pn.classList.contains('on'))sheet.y=[s.off,0];sheet.open=true;pn.inert=false;pn.classList.add('on');slide(s[at])}else if(at==='full')slide(s.full);$('#find').setAttribute('aria-expanded',true)}
function closeSheet(v,refocus){if(!sheet.open)return;sheet.open=false;pn.inert=true;$('#find').setAttribute('aria-expanded',false);slide(snaps().off,v);if(refocus)$('#find').focus({preventScroll:true});if(S.a>=0||S.c||S.s)reveal()}
{let g=null;const gr=$('#grip');gr.onpointerdown=e=>{if(e.target.closest('button')||g)return;gr.setPointerCapture(e.pointerId);cancelAnimationFrame(sheet.raf);g={id:e.pointerId,o:e.clientY-sheet.y[0],h:[[performance.now(),e.clientY]]}};
gr.onpointermove=e=>{if(!g||e.pointerId!==g.id)return;let y=e.clientY-g.o;if(y<0)y=y*.55*200/(200-.55*y);sheet.y=[y,0];pn.style.transform=`translateY(${y}px)`;g.h.push([performance.now(),e.clientY]);if(g.h.length>6)g.h.shift()};
gr.onpointerup=gr.onpointercancel=e=>{if(!g||e.pointerId!==g.id)return;const a=g.h[0],b=g.h.at(-1),v=b[0]-a[0]>8&&performance.now()-b[0]<70?(b[1]-a[1])/(b[0]-a[0])*1000:0;g=null;const s=snaps(),end=sheet.y[0]+v*.2,k=['full','half','off'].reduce((m,q)=>Math.abs(s[q]-end)<Math.abs(s[m]-end)?q:m,'full');k==='off'?closeSheet(v):slide(s[k],v)}}
$('#find').onclick=()=>{auto=0;if(sheet.open)return closeSheet();openSheet('full');$('#q').focus({preventScroll:true})};$('#close').onclick=()=>closeSheet(null,true);
addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(sheet.open)closeSheet(null,true);else if(S.a>=0||S.c||S.f||S.q||S.s)clear()});
new IntersectionObserver(e=>{if(!e[0].isIntersecting)closeSheet()},{threshold:0}).observe(stage);
/* ---------- 목록 ---------- */
const rank=(a,k)=>1+A.filter(b=>b.p===a.p&&b[k]>a[k]).length,known=(p,k)=>A.filter(a=>a.p===p&&a[k]).length;
function card(){const a=A[S.a];$('#card').innerHTML=a?`<div class="ag"><h2>${a.n}</h2><p>${a.now?`지금 이름은 ${a.now}입니다. `:''}${a.p===2?`${a.from||CAP}에서 ${a.c}${ro(a.c)} 옮길 예정입니다.`:`1차 때 ${a.c}${ro(a.c)} 옮겼습니다.`}</p><dl><dt>인원</dt><dd>${a.h?`<b>${ppl(a.h)}</b> <span>${a.p}차 ${known(a.p,'h')}곳 중 ${rank(a,'h')}위</span>`:'<span>ALIO에 값이 없습니다</span>'}</dd><dt>예산</dt><dd>${a.b?`<b>${won(a.b)}원</b> <span>${a.p}차 ${known(a.p,'b')}곳 중 ${rank(a,'b')}위</span>`:'<span>ALIO에 값이 없습니다</span>'}</dd><dt>분야</dt><dd>${a.f}</dd>${a.ad?`<dt>본사</dt><dd>${a.ad}</dd>`:''}</dl>${a.ad?`<button type="button" class="go" id="go">${here()?`${a.c}${ro(a.c)} 가는 길 보기`:'지금 위치 보기'}</button>`:''}</div>`:'';if(a?.ad)$('#go').onclick=()=>{auto=0;if(here()){S.c='';toT(1,1500)}else{S.c=CAP;toT(0,1000)}sync();$('#go').focus({preventScroll:true})}}
const top3=l=>{const g=Object.entries(count(l.filter(a=>a.gu),'gu')).sort((a,b)=>b[1]-a[1]).slice(0,3);return g.length?` 본사는 ${g.map(([k,v])=>`${k} ${v}곳`).join(', ')}${g.length>2?' 순으로 많습니다':'에 있습니다'}.`:''};
function list(){press($('#fc'),S.f);press($('#md'),S.m);const l=A.filter(a=>fits(a)),p=[0,l.filter(a=>a.p===1),l.filter(a=>a.p===2)],any=S.c||S.f||S.q||S.s;
 let ph=S.q?'0':S.ph;if(ph!=='0'&&!p[ph].length&&l.length)ph=ph==='2'?'1':'2';press($('#ph'),ph);$('#ph').querySelectorAll('button').forEach(b=>{const n=b.dataset.v==='0'?l.length:p[b.dataset.v].length;b.textContent=(b.dataset.v==='0'?'모두':b.dataset.v+'차')+' '+n;b.disabled=!n});$('#ph').hidden=!l.length;$('#ph').style.display=l.length?'':'none';
 $('#pt').textContent=S.q?`검색 결과 ${l.length}곳`:[S.c===CAP?'지금 수도권에 있는 기관':S.c||S.s,S.f].filter(Boolean).join(' ')||'전체 기관';$('#all').hidden=!(any||S.a>=0);
 const shown=ph==='0'?l:p[ph],k=S.m==='b'?'b':'h',o=k==='h'?'b':'h',hn=shown.filter(a=>a.h).length,bn=shown.filter(a=>a.b).length;
 $('#ps').textContent=shown.length?(hn?`정원 ${ppl(sum(shown,'h'))}(${hn}곳), 예산 ${bn?won(sum(shown,'b'))+'원':'값 없음'}${bn?`(${bn}곳)`:''}. 값이 확인된 곳만 더했습니다.`:'ALIO에 인원과 예산이 없는 기관입니다.')+(S.c===CAP?top3(shown):''):'맞는 기관이 없습니다. 이름을 줄이거나 초성으로 찾아 보세요.';
 $('#pl').innerHTML=[...shown].sort((a,b)=>(b[k]||0)-(a[k]||0)||a.n.localeCompare(b.n)).map(a=>`<li><button type="button" data-i="${a.i}" aria-pressed="${a.i===S.a}"><span class="n">${a.n}</span><span class="v">${a[k]?big[k](a[k]):'값 없음'}</span><small><i class="d${a.p===1?' t':''}" style="--c:${a.p===1?a.col.o:a.col.c}"></i>${S.c===CAP&&a.gu?`${a.gu}에서 ${a.c}${ro(a.c)}`:`${a.p}차, ${a.c}, ${a.f}`}</small><span class="w">${a[o]?big[o](a[o]):''}</span></button></li>`).join('')}
function sync(o={}){capb();card();list();target();if(!o.keep)$('#body').scrollTop=0;if(o.move!==false)reveal();if(settled){place();write();wake()}
 const u=new URLSearchParams();if(S.m!=='h')u.set('m',S.m);for(const k of['c','s','f'])if(S[k])u.set(k,S[k]);if(S.a>=0)u.set('a',A[S.a].p+A[S.a].n);history.replaceState(null,'',u.size?'#'+u:location.pathname+location.search)}
function pick(i,move=true){auto=0;const now=here()&&A[i].p===2;S.a=i;if(now)S.c=CAP;else if(A[i].p===2&&t<1)toT(1,1500);openSheet();sync({move});if(now&&!move)wake()}
function pickCity(c,only){auto=0;const off=S.c===c&&S.a<0&&!only;S.a=-1;S.s='';if(S.q)S.q=$('#q').value='';S.c=off?'':c;if(c===CAP&&!off&&t>0)toT(0,1000);if(off)closeSheet();else openSheet();sync()}
function clear(){Object.assign(S,{f:'',c:'',s:'',q:'',a:-1});$('#q').value='';closeSheet();sync()}
$('#pl').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(sheet.open)slide(snaps().half);pick(+b.dataset.i);$('#pl').querySelector(`[data-i="${b.dataset.i}"]`)?.focus({preventScroll:true})};
$('#all').onclick=()=>{Object.assign(S,{f:'',c:'',s:'',q:'',a:-1});$('#q').value='';sync();$('#q').focus({preventScroll:true})};
$('#fc').innerHTML=['',...F].map(f=>`<button type="button" data-v="${f}">${f||'모든 분야'}</button>`).join('');
const on=(id,f)=>$(id).addEventListener('click',e=>{const b=e.target.closest('button');if(b)f(b.dataset.v,b)});
on('#fc',(v,b)=>{auto=0;S.f=S.f===v?'':v;S.a=-1;sync({move:!!(S.c||S.s)});b.scrollIntoView({inline:'center',block:'nearest'})});on('#md',v=>{if(S.m===v)return;S.m=v;sync({keep:true,move:!!(S.c||S.s||S.a>=0)})});on('#ph',v=>{S.ph=v;list()});
$('#q').oninput=e=>{auto=0;S.q=norm(e.target.value);S.c=S.s=S.f='';S.a=-1;if(S.q&&t<1)toT(1,1500);sync({move:false});if(goal.k>home*1.05)fly(homeGoal())};$('#q').onkeydown=e=>{if(e.key==='Enter'){const b=$('#pl button');if(b){b.click();$('#q').blur()}}};
function toStage(){stage.scrollIntoView({behavior:RM.matches?'auto':'smooth',block:'start'})}
/* ---------- 분석 ---------- */
let hp=2;const share=p=>{const l=A.filter(a=>a.p===p);return Math.round(SIDO.reduce((s,r)=>s+Math.max(0,...Object.values(count(l.filter(a=>a.s===r),'f'))),0)/l.length*100)};
$('#h-heat').textContent=`2차는 비슷한 기관끼리 더 모았습니다. 지역별 최다 분야 비중이 ${share(1)}%에서 ${share(2)}%로 올랐습니다`;
function heat(){press($('#hp'),hp);const l=A.filter(a=>!hp||a.p===hp),m={};l.forEach(a=>m[a.s+a.f]=(m[a.s+a.f]||0)+1);const mxv=Math.max(...Object.values(m)),top=s=>{const v=F.map(f=>m[s+f]||0),x=Math.max(...v);return x?v.indexOf(x)-x/100:99},rows=[...SIDO].sort((a,b)=>top(a)-top(b));
 $('#heat').innerHTML=`<thead><tr><td></td>${F.map(f=>`<th scope="col">${f.split('·').join('<br>')}</th>`).join('')}<th scope="col">계</th></tr></thead><tbody>${rows.map(s=>`<tr><th scope="row">${s}</th>${F.map(f=>{const v=m[s+f]||0,q=v/mxv;return v?`<td><button type="button" style="background:color-mix(in srgb,${RC[s]} ${(20+q*70).toFixed()}%,var(--bg));font-weight:${q>.5?750:500}" data-s="${s}" data-f="${f}"><span class="vh">${s} ${f} </span>${v}<span class="vh">곳, 지도에서 보기</span></button></td>`:'<td class="z"><i></i><span class="vh">0</span></td>'}).join('')}<td><b>${l.filter(a=>a.s===s).length}</b></td></tr>`).join('')}</tbody>`}
on('#hp',v=>{hp=+v;heat()});on('#heat',(v,b)=>{Object.assign(S,{f:b.dataset.f,s:b.dataset.s,c:'',q:'',a:-1,ph:String(hp)});$('#q').value='';auto=0;toT(hp===1?t:1,0);toStage();openSheet();sync()});heat();
let rm='h';const RT={h:['2차 기관의 정원은 경북이 가장 많습니다','시도별 기관 정원, 2차가 많은 순입니다. 경북은 한국도로공사서비스와 우체국시설관리단처럼 전국에서 일하는 인력이 큰 몫을 차지합니다.'],b:['2차 예산의 절반은 세종으로 갑니다','시도별 기관 예산, 2차가 많은 순입니다. 세종 31조원 가운데 27조원은 예금보험공사 한 곳의 지출입니다.'],n:['두 번을 합치면 세종이 46곳으로 가장 많습니다','시도별 배치 기관 수, 누계가 많은 순입니다. 1차에는 혁신도시 밖 개별이전 22곳이 들어 있습니다.']};
function bars(){press($('#rm'),rm);$('#h-rb').textContent=RT[rm][0];$('#d-rb').textContent=RT[rm][1];const n=rm==='n',f=(s,p)=>{const l=A.filter(a=>a.s===s&&a.p===p);return n?l.length:sum(l,rm)},R=SIDO.map(s=>[s,f(s,1),f(s,2)]).sort((a,b)=>n?b[1]+b[2]-a[1]-a[2]:b[2]-a[2]),u=rm==='h'?v=>man(v)+'명':v=>won(v)+'원',mxv=n?46:Math.max(...R.flatMap(q=>[q[1],q[2]])),bar=(v,c)=>v?`<span style="width:${v/mxv*100}%;background:${c}"></span>`:'';
 $('#rb').innerHTML=R.map(([s,a,b])=>`<button type="button" class="br" data-s="${s}"><b>${s}</b>${n?`<span class="t">${bar(b,Q[s].c)}${bar(a,Q[s].t)}</span><em><span class="vh">2차 1차 합계 </span>${b}+${a}=${a+b}</em>`:`<span><span class="t th">${bar(b,Q[s].c)}</span><span class="t th">${bar(a,Q[s].t)}</span></span><em><span class="vh">2차 </span>${u(b)}<br><span class="vh">1차 </span>${a?u(a):'없음'}</em>`}</button>`).join('')}
on('#rm',v=>{rm=v;bars()});on('#rb',(v,b)=>{Object.assign(S,{f:'',s:b.dataset.s,c:'',q:'',a:-1,m:rm,ph:'2'});$('#q').value='';auto=0;toT(1,0);toStage();openSheet();sync()});bars();
let SP=[];function scat(){const el=$('#sc'),W=Math.max(300,el.clientWidth),H=W<600?440:520,l=50,b=34,l2=A.filter(a=>a.p===2&&a.h&&a.b),X=v=>l+(Math.log10(v)-1.4)/2.45*(W-l-14),Y=v=>H-b-(Math.log10(v)-3.6)/4*(H-b-12);SP=l2.map(a=>[X(a.h),Y(a.b),a.i]);
 const lb=W<600?['예금보험공사','한국도로공사서비스','한국마사회','대한무역투자진흥공사','한국원산지정보원']:['예금보험공사','서민금융진흥원','한국지역난방공사','한국도로공사서비스','한국마사회','우체국시설관리단','대한무역투자진흥공사','한국원산지정보원','과학기술사업화진흥원','한국해외인프라도시개발지원공사'];
 const lbl=()=>{const put=[];mx.font=`600 13px ${getFam()}`;return lb.map(n=>l2.find(a=>a.n===n)).filter(Boolean).map(a=>{const x=X(a.h),y=Y(a.b),b=mx.measureText(a.n).width;let q=null,m=1e9;[[x+10,y+4],[x-10-b,y+4],[x-b/2,y-12],[x-b/2,y+20],[x+7,y-9],[x-7-b,y-9],[x+7,y+17],[x-7-b,y+17]].forEach(([u,v],i)=>{let s=i*.3+(u<l+2||u+b>W-2||v<12?50:0);for(const p of SP)if(p[2]!==a.i&&p[0]>u-7&&p[0]<u+b+7&&p[1]>v-17&&p[1]<v+9)s+=5;for(const z of put)if(u<z[0]+z[2]+6&&z[0]<u+b+6&&Math.abs(v-z[1])<17)s+=30;if(s<m)m=s,q=[u,v]});put.push([...q,b]);return`<text class="nm" x="${q[0].toFixed(1)}" y="${q[1].toFixed(1)}">${a.n}</text>`}).join('')};
 el.innerHTML=`<svg class="sc" viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="2차 대상 127곳의 인원과 예산. 예산은 예금보험공사 27조원, 인원은 한국도로공사서비스 5,244명이 가장 큽니다. 기관별 값은 위쪽 기관 목록에 있습니다.">${[[1e4,'100억'],[1e5,'1천억'],[1e6,'1조'],[1e7,'10조']].map(([v,s])=>`<line x1="${l}" x2="${W}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${l-8}" y="${Y(v)+4}" text-anchor="end">${s}</text>`).join('')}${[[100,'100명'],[1000,'1천 명'],[5000,'5천 명']].map(([v,s])=>`<line y1="12" y2="${H-b}" x1="${X(v)}" x2="${X(v)}"/><text x="${X(v)}" y="${H-b+22}" text-anchor="middle">${s}</text>`).join('')}${SP.map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="5.5" fill="${A[p[2]].col.c}" stroke="${A[p[2]].col.d}"/>`).join('')}<circle id="sh" r="8" cx="-999" cy="0" style="fill:none;stroke:var(--ink);stroke-width:2"/>${lbl()}</svg>`;
 const at=e=>{const r=el.firstChild.getBoundingClientRect(),x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*H/r.height;let m=26,q=null;for(const p of SP){const d=Math.hypot(p[0]-x,p[1]-y);if(d<m)m=d,q=p}return q};
 el.onpointermove=e=>{if(e.pointerType!=='mouse')return;const p=at(e),s=$('#sh');s.setAttribute('cx',p?p[0]:-999);s.setAttribute('cy',p?p[1]:0);p?tip(A[p[2]],e):untip()};el.onpointerleave=()=>{untip();$('#sh').setAttribute('cx',-999)};el.onclick=e=>{const p=at(e);if(!p)return;untip();Object.assign(S,{f:'',s:'',c:'',q:''});$('#q').value='';toStage();pick(p[2])}}
$('#pb').innerHTML=[['전남광주',6923],['개별이전',6263],['강원',6118],['경북',5561],['전북',5300],['경남',4080],['세종',4073],['부산',3262],['울산',3179],['대구',3122],['충북',3116],['제주',703]].map(([s,v])=>`<div class="br"><b>${s}</b><div class="t"><span style="width:${v/6923*100}%;background:${Q[s]?.t||Q[CAP].t};box-shadow:inset 0 0 0 1px ${Q[s]?.e||Q[CAP].e}"></span></div><em>${v.toLocaleString()}</em></div>`).join('');
$('#sb').innerHTML=[['수도권 시설을 관리·운영',52,'인천국제공항공사, 국립중앙박물관, 한국방송공사'],['경제수도 서울 육성에 필요',18,'산업은행·수출입은행·기업은행과 자회사, 금융감독원, 한국무역보험공사'],['학생·환자가 있는 학교·병원',16,'서울대, 인천대, 국립중앙의료원, 국립암센터'],['이용자 접근성을 고려',10,'한국장애인고용공단, 대한장애인체육회'],['민간 자율성이 높거나 공적 기능이 제한적',8,'한국생산성본부, 한국정보통신기술협회'],['수도권 폐기물 매립지에 위치',4,'한국환경공단, 국립환경과학원'],['법령상 이전 대상이 아님',58,'중소기업중앙회, 극지연구소']].map(([s,v,x])=>`<div class="br w"><b>${s}</b><div class="t"><span style="width:${v/58*100}%;background:#9aa4b2"></span></div><em>${v}곳</em><small>${x}</small></div>`).join('');
$('#dots').innerHTML=[...RT2.flatMap(g=>Array(g.n).fill(`<i style="--c:${RC[g.s]}"></i>`)),...Array(166).fill('<i class="st"></i>')].join('');$('#dots').insertAdjacentHTML('afterend','<p class="dl"><span>옮기는 기관 <b>174곳</b>, 색은 갈 지역</span><span>남는 기관 <b>166곳</b></span></p>');
/* 지금 있는 곳에서 옮겨 갈 시도로 */
const MV=A.filter(a=>a.p===2&&!a.from),OT='서울 다른 구',OG='경기·인천 그 밖';{const g=a=>a.gu.startsWith('경기 성남시')?'성남시':a.gu.replace('서울 ',''),n=MV.reduce((o,a)=>(o[g(a)]=(o[g(a)]||0)+1,o),{});MV.forEach(a=>a.o=n[g(a)]>=7?g(a):a.gu.startsWith('서울')?OT:OG)}
let fm='n',fs='';let F5;const seoul=o=>o.endsWith('구')&&o!==OT?'서울 '+o:o;
{const n=Object.entries(count(MV.filter(a=>a.gu.startsWith('서울')),'gu')).sort((a,b)=>b[1]-a[1]).slice(0,5),k=n.reduce((s,v)=>s+v[1],0);F5=new Set(n.map(v=>v[0].slice(3)));$('#h-fl').textContent=`옮기는 174곳 가운데 ${k}곳은 서울 다섯\u00a0구에서 떠납니다`;$('#d-fl').textContent=`서울 ${n.map(v=>v[0].slice(3)+' '+v[1]+'곳').join(', ')} 순입니다. 다섯 구의 띠를 진하게, 색은 옮겨 갈 지역으로 칠했습니다. 이름을 누르면 어떤 기관이 어디로 가는지 보여 줍니다.`}
function flow(){press($('#fm'),fm);const el=$('#fl'),W=el.clientWidth,sm=W<560,H=sm?600:660,lw=sm?126:150,rw=sm?92:118,g=sm?5:7,val=l=>fm==='n'?l.length:sum(l,'h'),grp=(ks,f)=>ks.map(k=>({k,l:MV.filter(a=>a[f]===k)})).map(q=>({...q,v:val(q.l)})),side=q=>{const mn=sm?22:24;let a=0,b=H;for(let i=0;i<40;i++){const m=(a+b)/2;q.reduce((s,e)=>s+Math.max(mn,e.v*m),0)+g*(q.length-1)>H?b=m:a=m}let y=0;q.forEach(e=>{e.h=Math.max(mn,e.v*a);e.y=y;y+=e.h+g;e.m=e.y});return a};
 const os=[...new Set(MV.map(a=>a.o))],Lf=grp(os,'o').sort((a,b)=>(a.k===OG)-(b.k===OG)||(a.k===OT)-(b.k===OT)||b.v-a.v),Rt=grp(SIDO,'s').sort((a,b)=>b.v-a.v),k=Math.min(side(Lf),side(Rt)),x0=lw+6,x1=W-rw-6;for(const e of[...Lf,...Rt])e.c=e.y+(e.h-e.v*k)/2;
 let p='';for(const a of Lf)for(const b of Rt){const v=val(a.l.filter(q=>q.s===b.k));if(!v)continue;const t=v*k,y=a.c,z=b.c,m=(x0+x1)/2;a.c+=t;b.c+=t;p+=`<path${F5.has(a.k)?' class="f5"':''} data-o="${a.k}" data-s="${b.k}" style="fill:url(#fg${SIDO.indexOf(b.k)})" d="M${x0+5} ${y.toFixed(1)}C${m} ${y.toFixed(1)} ${m} ${z.toFixed(1)} ${x1-5} ${z.toFixed(1)}v${t.toFixed(2)}C${m} ${(z+t).toFixed(1)} ${m} ${(y+t).toFixed(1)} ${x0+5} ${(y+t).toFixed(1)}z"/>`}
 const nd=(e,x,c)=>{const q=Math.max(1.5,e.v*k);return`<rect class="nd" x="${x}" y="${(e.y+(e.h-q)/2).toFixed(1)}" width="5" height="${q.toFixed(1)}" rx="1.5" style="--c:${c}"/>`},u=v=>fm==='n'?v:v?man(v):'값 없음',bt=(e,d)=>`<button type="button" class="${d}" data-${d==='l'?'o':'s'}="${e.k}" aria-pressed="false" style="top:${e.y.toFixed(1)}px;height:${e.h.toFixed(1)}px;${d==='l'?`width:${lw}px`:`width:${rw}px`}">${e.k} <span>${u(e.v)}</span></button>`;
 el.style.height=H+'px';el.innerHTML=`<svg height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><defs>${SIDO.map((q,i)=>`<linearGradient id="fg${i}" gradientUnits="userSpaceOnUse" x1="${x0}" x2="${x1}"><stop offset="0" stop-color="${RC[CAP]}" stop-opacity=".5"/><stop offset=".45" stop-color="${RC[q]}" stop-opacity=".9"/><stop offset="1" stop-color="${RC[q]}"/></linearGradient>`).join('')}</defs>${p}${Lf.map(e=>nd(e,x0,Q[CAP].d)).join('')}${Rt.map(e=>nd(e,x1-5,RC[e.k])).join('')}</svg>${Lf.map(e=>bt(e,'l')).join('')}${Rt.map(e=>bt(e,'r')).join('')}`;mark(fs);detail()}
const fkey=e=>e.dataset.o?'o:'+e.dataset.o:'s:'+e.dataset.s;
function mark(q){const el=$('#fl'),[f,v]=[q[0],q.slice(2)],set=new Set();el.classList.toggle('on',!!q);el.querySelectorAll('path').forEach(p=>{const y=!!q&&p.dataset[f]===v;p.classList.toggle('hi',y);if(y)set.add(p.dataset[f==='o'?'s':'o'])});el.querySelectorAll('button').forEach(b=>{const k=fkey(b);b.classList.toggle('hi',k===q||!!q&&k[0]!==f&&set.has(k.slice(2)));b.setAttribute('aria-pressed',k===fs)})}
function detail(){const el=$('#fd');if(!fs){el.innerHTML=fm==='h'?'<p>인원은 정원이 확인된 기관만 더했습니다. 옮겨 갈 사람 수가 아닙니다.</p>':'';return}const f=fs[0],v=fs.slice(2),l=MV.filter(a=>a[f]===v).sort((a,b)=>(b.h||0)-(a.h||0)),o=f==='o'?'s':'o',c=Object.entries(count(l,o)).sort((a,b)=>b[1]-a[1]);
 el.innerHTML=`<p><b>${f==='o'?seoul(v)+'에서':v+ro(v)} ${l.length}곳${f==='o'?'이 떠납니다':'이 갑니다'}.</b> ${c.map(([k,n])=>`${f==='o'?k:seoul(k)} ${n}곳`).join(', ')}</p><div>${l.map((a,i)=>`<button type="button" data-i="${a.i}"${i>11?' hidden':''}><i class="d" style="--c:${RC[a.s]}"></i>${a.n}</button>`).join('')}${l.length>12?`<button type="button" data-v="more">나머지 ${l.length-12}곳 보기</button>`:''}</div>`}
$('#fl').onclick=e=>{const b=e.target.closest('button,path');if(!b)return;const k=b.tagName==='path'?'s:'+b.dataset.s:fkey(b);fs=fs===k?'':k;mark(fs);detail()};
$('#fl').onpointerover=e=>{if(e.pointerType!=='mouse')return;const b=e.target.closest('button,path');mark(b?b.tagName==='path'?'s:'+b.dataset.s:fkey(b):fs)};$('#fl').onpointerleave=()=>mark(fs);
$('#fd').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.v){const q=[...$('#fd').querySelectorAll('[hidden]')];q.forEach(x=>x.hidden=false);b.remove();q[0]?.focus({preventScroll:true});return}Object.assign(S,{f:'',s:'',c:'',q:''});$('#q').value='';toStage();pick(+b.dataset.i)};
on('#fm',v=>{fm=v;flow()});
/* ---------- 시작 ---------- */
let auto=1;colors();{const u=new URLSearchParams(location.hash.slice(1));if('hbn'.includes(u.get('m')||'-'))S.m=u.get('m');const c=u.get('c'),s=u.get('s'),f=u.get('f'),a=u.get('a');if(nodes[c])S.c=c;if(SIDO.includes(s))S.s=s;if(F.includes(f))S.f=f;if(a)S.a=A.findIndex(q=>q.p+q.n===a);if(S.c||S.s||S.f||S.a>=0)auto=0}
rtb();mode();resize();setT(auto||S.c===CAP?0:1);mode();target(true);fly(homeGoal(),true);card();list();icon();paint();place();moveLabels();legend();scat();flow();if(!auto){if(S.c||S.a>=0||S.s)openSheet();sync()}
let rz,ow=innerWidth;new ResizeObserver(()=>{const wide=Math.abs(innerWidth-ow)>1,was=resize(),z=goal.k/was;ow=innerWidth;mode();if(sheet.open)slide(snaps().half);if(z<1.05&&!S.c&&!S.s&&S.a<0)fly(homeGoal(),true);else{goal.k=view.k[0]=home*z;wake()}paint();wake();if(wide){clearTimeout(rz);rz=setTimeout(()=>{scat();flow()},120)}}).observe(stage);
document.fonts?.ready.then(()=>{cities.forEach(c=>L[c].t='');wake()});
// 처음 한 번 이전 과정을 보여 준다. 먼저 손대면 멈춘다
if(auto)setTimeout(()=>{if(auto&&t===0)toT(1)},2200);
window.__map={get zl(){return zl},tags:()=>tags.length,gu:()=>GU.filter(g=>g.at).map(g=>g.s),S,view,goal,get t(){return t},home:()=>home,at:i=>[CX[i],CY[i],CR[i]],get settled(){return settled},sheet};
})();
