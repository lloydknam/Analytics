const D=CO2,C=D.c,Y0=D.y0,Y1=D.y1,N=Y1-Y0,$=s=>document.querySelector(s),R=Math.PI/180;
const RAMP=['#F5E3D3','#F0CDB0','#E6AC84','#D68555','#BC5E31'],NOD='#D9E0E0',INK='#17262D',SEL='#0A5F8C',SUB='#47595F';
const M=[
 {t:'Annual',cut:[10,100,500,2000],lab:['<10 Mt','10–100','100–500','0.5–2 Gt','2 Gt+'],max:12500,d:'What each country emitted in that year. A chimney twice as tall means twice the emissions.'},
 {t:'Per person',cut:[1,4,8,15],lab:['<1 t','1–4','4–8','8–15','15 t+'],max:50,d:'Emissions divided by population. Oil producers and North America rank high.'},
 {t:'Cumulative',cut:[1000,1e4,5e4,1e5],lab:['<1 Gt','1–10','10–50','50–100','100 Gt+'],max:440000,d:'Everything emitted from 1750 up to that year. Countries that industrialized first rank high.'}];
// ---- 데이터 준비
const vec=(lo,la)=>{lo*=R;la*=R;const c=Math.cos(la);return[c*Math.cos(lo),c*Math.sin(lo),Math.sin(la)]};
const byK={};let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const dots=[];
C.forEach(c=>{byK[c.k]=c;c.v=vec(...c.c);const o=c.s-Y0;c.E=new Float64Array(N+1);c.P=new Float64Array(N+1);c.U=new Float64Array(N+1);
 let u=c.b/100,g=Math.floor(u/1000);c.b0=c.b/100;
 for(let q=0;q<g;q++)dots.push({c,y:-99});
 for(let i=0;i<=N;i++){if(i>=o){c.E[i]=c.e[i-o]/100;c.P[i]=c.p[i-o]/1000}
  const u0=u;u+=c.E[i];c.U[i]=i>=o?u:0;const g1=Math.floor(u/1000);for(let q=g+1;q<=g1;q++)dots.push({c,y:i-1+(q*1000-u0)/(u-u0)});g=g1}});
dots.forEach(d=>{const z=2*rnd()-1,a=2*Math.PI*rnd(),s=Math.sqrt(1-z*z);d.v=[s*Math.cos(a),s*Math.sin(a),z];d.r=1.08+.16*rnd()});
const val=(c,m,i)=>m===0?c.E[i]:m===2?c.U[i]:c.P[i]>0?c.E[i]/c.P[i]:0;
const at=(c,m,t)=>{const i=Math.min(N,Math.floor(t)),j=Math.min(N,i+1),a=val(c,m,i);return a+(val(c,m,j)-a)*(t-i)};
const okPop=(c,t)=>c.P[Math.round(t)]>=1;
const f1=(v,d)=>v.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const mass=v=>v>=1e5?f1(v/1e3,0)+' Gt':v>=1e3?f1(v/1e3,1)+' Gt':v>=100?f1(v,0)+' Mt':v>=1?f1(v,1)+' Mt':v>=.01?f1(v*1e3,0)+' kt':v>0?'<10 kt':'–';
const fmt=(v,m)=>m===1?(v>0?f1(v,1)+' t':'–'):mass(v);
const abbr=c=>({USA:'US',GBR:'UK'})[c.k]||c.n;
const ranked=(m,t)=>C.map(c=>({c,v:at(c,m,t)})).filter(x=>x.v>0&&(m!==1||okPop(x.c,t))).sort((a,b)=>b.v-a.v);
// ---- 이야기: 데이터에서 직접 뽑은 순간
const lead1=(m,i)=>C.reduce((a,c)=>val(c,m,i)>val(a,m,i)?c:a),story=[];
story.push([0,`The UK emits ${Math.round(byK.GBR.E[0]/D.w[0]*100)}% of the world’s CO₂`]);
for(let m of[0,2]){let lead=lead1(m,0);for(let i=1;i<=N;i++){const n=lead1(m,i);if(n!==lead){let hold=true;for(let j=i;j<Math.min(N,i+4);j++)if(lead1(m,j)!==n)hold=false;
 if(hold){story.push([i,`${abbr(n)} passes ${abbr(lead)} in ${m?'total':'annual'} CO₂`]);lead=n}}}}
for(let i=1;i<=N;i++){const k=C.filter(c=>c.E[i]>byK.KOR.E[i]).length+1;if(k<=10){story.push([i,'South Korea enters the top 10 emitters']);break}}
[[1932,'Great Depression, 1929–32'],[1945,'World War II ends'],[1981,'After the second oil shock'],[2009,'Global financial crisis'],[2020,'COVID-19']].forEach(([y,s])=>{const i=y-Y0,b=y===1932?i-3:i-1,x=Math.round((D.w[i]/D.w[b]-1)*100);story.push([i,`${s}: world ${x}%`.replace('world -','world −')])});
story.push([N,`${mass(D.w[N])} this year, ${f1(D.wu[N]/1e3,0)} Gt so far`]);story.sort((a,b)=>a[0]-b[0]);
// ---- 상태
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
const S={t:reduce?N:0,m:0,play:!reduce,sp:1,sel:'KOR',tour:true,lon:0,lat:18,z:1,hv:null,smoke:true,spin:!reduce};
// 재생 중 시점: 배출 중심이 옮겨 간 길을 따라간다 (기둥이 옆으로 서 보이게 비스듬히)
const TOUR=[[0,30,6],[25,10,6],[42,-45,4],[75,-55,3],[105,-52,3],[125,-15,3],[143,40,2],[160,64,2],[175,78,2]];
const tour=t=>{let i=0;while(i<TOUR.length-2&&t>TOUR[i+1][0])i++;const a=TOUR[i],b=TOUR[i+1];let k=Math.min(1,Math.max(0,(t-a[0])/(b[0]-a[0])));k=k*k*(3-2*k);return[a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k]};
[S.lon,S.lat]=tour(S.t);
// ---- 지구본
const cv=$('#globe'),g=cv.getContext('2d'),feats=G.feature(LAND,LAND.objects.countries).features,borders=G.mesh(LAND,LAND.objects.countries,(a,b)=>a!==b),grat=G.geoGraticule10();
const proj=G.geoOrthographic().clipAngle(90).precision(.6),path=G.geoPath(proj,g);let W,H,K,cx,cy,ax;
function size(){const d=Math.min(2,devicePixelRatio||1);for(const c of[cv,$('#area'),$('#line')]){const r=c.getBoundingClientRect();c.width=r.width*d;c.height=r.height*d;c.W=r.width;c.H=r.height;c.getContext('2d').setTransform(d,0,0,d,0,0)}W=cv.W;H=cv.H;dirty=true}
function axes(){const lo=S.lon*R,la=S.lat*R,cl=Math.cos(lo),sl=Math.sin(lo),cp=Math.cos(la),sp=Math.sin(la);ax=[[-sl,cl,0],[-sp*cl,-sp*sl,cp],[cp*cl,cp*sl,sp]]}
const P=(v,r)=>[cx+K*r*(v[0]*ax[0][0]+v[1]*ax[0][1]),cy-K*r*(v[0]*ax[1][0]+v[1]*ax[1][1]+v[2]*ax[1][2]),v[0]*ax[2][0]+v[1]*ax[2][1]+v[2]*ax[2][2]];
const cls=(v,m)=>{let i=0;while(i<4&&v>=M[m].cut[i])i++;return i};
const hgt=(v,m)=>Math.min(1,v/M[m].max)*.86;
// ---- 연기: 기둥 끝에서 피어오른다. 퍼진 넓이가 그해 배출량에 비례 (지표를 바꿔도 연기는 그해 배출)
// 밝은 하늘에서도 보이도록 흰 덩이 아래쪽에 회청색 그늘을 깐다
const puff=(lit,dim)=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),blob=(q,w,r,rgb,al)=>{const l=x.createRadialGradient(q,w,0,q,w,r);l.addColorStop(0,`rgba(${rgb},${al})`);l.addColorStop(.55,`rgba(${rgb},${al*.62})`);l.addColorStop(1,`rgba(${rgb},0)`);x.fillStyle=l;x.fillRect(0,0,128,128)};
 blob(66,72,54,dim,.62);
 for(let i=0;i<13;i++){const a=i*2.4,d=i?8+i*1.7:0;blob(61+Math.cos(a)*d,57+Math.sin(a)*d,23,lit,.6)}return c};
const PUFF=puff('255,255,255','92,112,124'),PUFFS=puff('214,238,250','10,95,140');let clock=2;
C.forEach((c,i)=>{c.ph=(i*.618)%1;const[x,y]=c.v,l=Math.hypot(x,y)||1;c.east=[-y/l,x/l,0]});
function smoke(L,front){if(!S.smoke)return;for(const o of L){const c=o.c,e=at(c,0,S.t),R0=K*.252*Math.sqrt(e/12500);if(R0<1.1)continue;
  const n=Math.round(Math.min(18,6+R0*.45)),life=3.2+R0/K*9,im=c.k===S.sel?PUFFS:PUFF;
  for(let k=0;k<n;k++){const u=clock/life+k/n+c.ph,p=u-Math.floor(u),id=(Math.floor(u)*7+k*13)%17/17-.5,sw=Math.sin(p*5+k*2.1+clock*.5)*.02*p,
    dr=(.1*p+.2*p*p)*(.45+R0/K*1.5)+sw+id*.05*p,v=[c.v[0]+c.east[0]*dr,c.v[1]+c.east[1]*dr,c.v[2]+id*.07*p],l=Math.hypot(...v),q=P(v.map(a=>a/l),1+o.h+(.07+R0/K*1.05)*p**.8);
   if((q[2]>=0)!==front)continue;const z=R0*(.3+1.15*p);g.globalAlpha=Math.min(1,p*7)*(1-p)**.9*.95;g.drawImage(im,q[0]-z,q[1]-z,z*2,z*2)}}g.globalAlpha=1}
// 땅은 시점과 색이 그대로면 다시 그리지 않고 붙인다
const mid=document.createElement('canvas'),mg=mid.getContext('2d');let mkey='';
let tips=[];
function drawDots(front){const size=Math.max(1.5,K/170);
 for(const s of[0,1]){g.fillStyle=s?SEL:'#2B3A40';g.globalAlpha=s?(front?.95:.55):(front?.42:.24);
 for(const d of dots){if((d.c.k===S.sel)!=!!s)continue;const age=S.t-d.y;if(age<0)continue;let v=d.v,r=d.r;
  if(age<9){const k=age/9,q=1-(1-k)**3,a=d.c.v;v=[a[0]*(1-q)+v[0]*q,a[1]*(1-q)+v[1]*q,a[2]*(1-q)+v[2]*q];const l=Math.hypot(...v)||1;v=[v[0]/l,v[1]/l,v[2]/l];r=1+(d.r-1)*Math.min(1,k*3)}
  const p=P(v,r);if((p[2]>=0)!==front)continue;const z=s?size*1.35:size;g.beginPath();g.arc(p[0],p[1],z/2,0,7);g.fill()}}g.globalAlpha=1}
// 공장 굴뚝: 높이는 값에 정비례, 굵기는 값의 제곱근에 비례. 위로 갈수록 좁아지는 벽돌 원통에 흰 띠와 어두운 입구
function spike(o){const{c,h}=o,sel=c.k===S.sel,m=S.m,f=Math.sqrt(Math.min(1,o.v/M[m].max)),a=P(c.v,1),b=P(c.v,1+h),w=Math.max(1.8,K*(.012+(m===1?.03:.058)*f)),w1=w*.62,dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy),t=Math.atan2(dy,dx),z=a[2],sq=Math.max(.1,Math.abs(z)),H2=Math.PI/2;
 const near=z>=0?1:-1,rw=q=>w+(w1-w)*q; // near: 보는 쪽으로 볼록한 방향
 const ring=(q,rev)=>g.ellipse(l*q,0,rw(q)*sq,rw(q),0,rev?3*H2:H2,rev?H2:3*H2,near>0?!!rev:!rev);
 const band=(p,q)=>{g.beginPath();ring(p);ring(q,1);g.closePath()};
 g.save();g.translate(a[0],a[1]);g.rotate(t);
 g.beginPath();g.ellipse(0,0,w*sq,w,0,H2,3*H2);g.lineTo(l,-w1);g.ellipse(l,0,w1*sq,w1,0,-H2,H2);g.closePath();
 const flip=Math.cos(t)>0?1:-1,shade=cs=>{const q=g.createLinearGradient(0,-w*flip,0,w*flip);cs.forEach((x,i)=>q.addColorStop([0,.3,1][i],x));return q};
 g.fillStyle=shade(sel?['#2F86B5','#0A5F8C','#063B58']:['#A9502F','#8A3519','#43150A']);g.fill();
 g.strokeStyle='rgba(245,248,248,.85)';g.lineWidth=1.4;g.lineJoin='round';g.stroke();g.fill();
 if(l>9){if(w>5){g.strokeStyle='rgba(30,8,2,.32)';g.lineWidth=.6;const n=Math.floor(l/4.5);for(let i=1;i<n;i++){g.beginPath();ring(i/n);g.stroke()}}
  g.fillStyle=shade(['#FFFFFF','#F3E9E1','#A89A92']);band(.62,.73);g.fill();band(.84,.95);g.fill()}
 if(z>0){g.beginPath();g.ellipse(l,0,w1*1.08*sq,w1*1.08,0,0,7);g.fillStyle=sel?'#5FA9CE':'#B9694A';g.fill();g.beginPath();g.ellipse(l,0,w1*.74*sq,w1*.74,0,0,7);g.fillStyle='#1C0F0B';g.fill()}
 g.restore()}
function draw(){K=Math.min(W*.4,H*.385)*S.z;cx=W/2;cy=H*.55;axes();proj.rotate([-S.lon,-S.lat]).scale(K).translate([cx,cy]);
 g.clearRect(0,0,W,H);const m=S.m,L=[];
 for(const c of C){const v=at(c,m,S.t);c.now=v;if(v>0&&(m!==1||okPop(c,S.t))){const h=hgt(v,m);if(h>.004||c.k===S.sel||c.E[Math.round(S.t)]>50)L.push({c,h,v,z:P(c.v,1)[2]})}}
 L.sort((a,b)=>a.z-b.z);
 const Bk=L.filter(o=>o.z<0);drawDots(false);Bk.forEach(spike);smoke(L,false);
 let key=[S.lon,S.lat,K,W,H,S.sel,m].join();for(const c of C)key+=c.now>0?cls(c.now,m):5;
 if(key!==mkey){mkey=key;const d=cv.width/W;if(mid.width!==cv.width||mid.height!==cv.height){mid.width=cv.width;mid.height=cv.height}mg.setTransform(d,0,0,d,0,0);mg.clearRect(0,0,W,H);path.context(mg);
 mg.beginPath();mg.arc(cx,cy,K,0,7);mg.fillStyle='#BDD0D7';mg.fill();
 mg.beginPath();path(grat);mg.strokeStyle='rgba(255,255,255,.38)';mg.lineWidth=.7;mg.stroke();
 const B=[[],[],[],[],[],[]];for(const f of feats){const c=byK[f.id],v=c?c.now:0;B[v>0?cls(v,m):5].push(f)}
 B.forEach((fs,i)=>{if(!fs.length)return;mg.beginPath();fs.forEach(f=>path(f));mg.fillStyle=RAMP[i]||NOD;mg.fill()});
 mg.beginPath();path(borders);mg.strokeStyle='rgba(245,248,248,.85)';mg.lineWidth=.6;mg.stroke();
 const sf=feats.find(f=>f.id===S.sel);if(sf){mg.beginPath();path(sf);mg.strokeStyle=SEL;mg.lineWidth=1.6;mg.stroke()}
 mg.beginPath();mg.arc(cx,cy,K,0,7);mg.strokeStyle='rgba(23,38,45,.3)';mg.lineWidth=1;mg.stroke();
 }
 g.drawImage(mid,0,0,W,H);
 const F=L.filter(o=>o.z>=0);F.forEach(spike);smoke(L,true);drawDots(true);
 // 이름표: 고른 나라 먼저, 다음은 큰 순서. 겹치면 뺀다
 const big=L.filter(o=>o.z>=0||Math.hypot(P(o.c.v,1+o.h)[0]-cx,P(o.c.v,1+o.h)[1]-cy)>K*1.02).sort((a,b)=>(b.c.k===S.sel)-(a.c.k===S.sel)||b.v-a.v),used=[];
 const box=$('.clock').getBoundingClientRect(),cb=cv.getBoundingClientRect();used.push([box.left-cb.left,box.top-cb.top,box.right-cb.left,box.bottom-cb.top],[W-66,H-134,W,H],[0,H-134,66,H]);
 g.textAlign='center';g.lineJoin='round';let n=0;for(const o of big){if(n>=6)break;const b=P(o.c.v,1+o.h),t1=o.c.n,t2=fmt(o.v,m);
  g.font='700 13px Txt,sans-serif';const w1=g.measureText(t1).width;g.font='600 15px Num,Txt,sans-serif';const w=Math.max(w1,g.measureText(t2).width)/2+3;
  const lim=x=>Math.min(W-w,Math.max(w,x));let x=lim(b[0]),y=null;
  for(const[xx,q]of b[1]-cy<K*.55?[[0,b[1]-22],[0,b[1]+20],[w+8,Math.max(33,b[1]+2)],[-w-8,Math.max(33,b[1]+2)]]:[[0,b[1]+16],[0,b[1]-22]]){x=lim(b[0]+xx);const r=[x-w,q-13,x+w,q+18];if(r[1]<18||r[3]>H-28||used.some(u=>u[0]<r[2]&&u[2]>r[0]&&u[1]<r[3]&&u[3]>r[1]))continue;y=q;used.push(r);break}
  if(y===null)continue;n++;
  g.strokeStyle='rgba(245,248,248,.92)';g.lineWidth=4;g.fillStyle=INK;g.font='700 13px Txt,sans-serif';g.strokeText(t1,x,y);g.fillText(t1,x,y);g.font='600 15px Num,Txt,sans-serif';g.strokeText(t2,x,y+15);g.fillText(t2,x,y+15)}
 tips=F.map(o=>({c:o.c,a:P(o.c.v,1),b:P(o.c.v,1+o.h)}))}
function pick(x,y){let best=null,bd=9;for(const o of tips){const[ax1,ay]=o.a,dx=o.b[0]-ax1,dy=o.b[1]-ay,l=dx*dx+dy*dy||1,k=Math.max(0,Math.min(1,((x-ax1)*dx+(y-ay)*dy)/l)),d=Math.hypot(x-ax1-k*dx,y-ay-k*dy);if(Math.sqrt(l)>8&&d<bd){bd=d;best=o.c}}
 if(best)return best;if(Math.hypot(x-cx,y-cy)>K)return null;const ll=proj.invert([x,y]);const f=feats.find(f=>byK[f.id]&&G.geoContains(f,ll));if(f)return byK[f.id];
 let q=null;bd=14;for(const c of C){const p=P(c.v,1);if(p[2]>0){const d=Math.hypot(p[0]-x,p[1]-y);if(d<bd){bd=d;q=c}}}return q}
// ---- 시간축
const ar=$('#area'),ag=ar.getContext('2d');
function drawArea(){const w=ar.W,h=ar.H,b=h-16,X=i=>i/N*(w-2)+1,Y=v=>b-v/39500*(b-4);ag.clearRect(0,0,w,h);const shape=n=>{ag.beginPath();ag.moveTo(0,b);const e=Math.floor(n);for(let i=0;i<=e;i++)ag.lineTo(X(i),Y(D.w[i]));const j=Math.min(N,e+1),v=D.w[e]+(D.w[j]-D.w[e])*(n-e);ag.lineTo(X(n),Y(v));ag.lineTo(X(n),b);ag.closePath();return v};
 shape(N);ag.fillStyle='#C9D5D8';ag.fill();const v=shape(S.t);ag.fillStyle='#B9552B';ag.fill();
 ag.strokeStyle=INK;ag.lineWidth=2;ag.beginPath();ag.moveTo(X(S.t),0);ag.lineTo(X(S.t),b);ag.stroke();ag.fillStyle=INK;ag.beginPath();ag.arc(Math.max(5,Math.min(w-5,X(S.t))),Y(v),5,0,7);ag.fill();
 ag.font='600 13px Num,sans-serif';ag.fillStyle=SUB;for(const y of[1850,1900,1950,Y1]){ag.textAlign=y===1850?'left':y===Y1?'right':'center';ag.fillText(y,X(y-Y0),h-2)}}
// ---- 순위
const rows={};let rankPos={};
function drawRank(snap){const l=ranked(S.m,S.t),mx=l[0]?.v||1,show=l.slice(0,10),si=l.findIndex(o=>o.c.k===S.sel);if(si>=10)show[9]=l[si];
 const el=$('#rank'),seen={},bw=Math.max(40,el.clientWidth-(innerWidth<=900?208:196));
 show.forEach((o,i)=>{const k=o.c.k;seen[k]=1;let r=rows[k];if(!r){r=rows[k]=document.createElement('button');r.className='row';r.innerHTML='<span class="r num"></span><span class="n"></span><span class="b"><i></i><span class="v num"></span></span>';r.onclick=()=>select(k,true);r._r=r.children[0];r._n=r.children[1];r._b=r.querySelector('i');r._v=r.querySelector('.v');r._n.textContent=o.c.n;r._y=i*31;el.append(r)}
  r._t=i*31;r._r.textContent=l.indexOf(o)+1;r._v.textContent=fmt(o.v,S.m);r._b.style.width=o.v/mx*bw+'px';r.setAttribute('aria-pressed',k===S.sel)});
 let mv=false;for(const k in rows){const r=rows[k];if(!seen[k]){r.remove();delete rows[k];continue}if(snap||reduce)r._y=r._t;else{r._y+=(r._t-r._y)*.22;if(Math.abs(r._t-r._y)<.4)r._y=r._t;else mv=true}r.style.transform=`translateY(${r._y}px)`}return mv}
// ---- 고른 나라
const ln=$('#line'),lg=ln.getContext('2d');let hx=null;
function drawSel(){const c=byK[S.sel],i=Math.round(S.t),e=c.E[i],l0=ranked(0,i),rk=l0.findIndex(o=>o.c===c)+1,l1=ranked(1,i),r1=l1.findIndex(o=>o.c===c)+1,l2=ranked(2,i),r2=l2.findIndex(o=>o.c===c)+1,cell=(t,v,s)=>`<div><dt>${t}</dt><dd class="num">${v}<small>${s}</small></dd></div>`;
 $('#facts').innerHTML=cell('Annual',mass(e),rk?`#${rk} · ${f1(e/D.w[i]*100,1)}% of world`:'No data')+cell('Per person',fmt(val(c,1,i),1),val(c,1,i)>0?`World avg ${f1(D.w[i]/(D.wp[i]/1000),1)} t`:'No data')+cell('Cumulative',mass(c.U[i]),r2?`#${r2} · ${f1(c.U[i]/D.wu[i]*100,1)}%`:'No data');
 const w=ln.W,h=ln.H,b=h-18,m=S.m;let mx=0;for(let k=0;k<=N;k++)mx=Math.max(mx,val(c,m,k));mx=mx||1;const X=k=>k/N*(w-2)+1,Y=v=>b-v/mx*(b-20);lg.clearRect(0,0,w,h);
 lg.strokeStyle='#C3D0D4';lg.lineWidth=1;lg.beginPath();lg.moveTo(0,b+.5);lg.lineTo(w,b+.5);lg.stroke();
 lg.beginPath();let on=0;for(let k=0;k<=N;k++){const v=val(c,m,k);if(v>0){lg[on?'lineTo':'moveTo'](X(k),Y(v));on=1}else on=0}lg.strokeStyle=SEL;lg.lineWidth=2;lg.lineJoin='round';lg.stroke();
 const k=hx??i,v=val(c,m,k);lg.strokeStyle='rgba(23,38,45,.45)';lg.lineWidth=1;lg.beginPath();lg.moveTo(X(k),16);lg.lineTo(X(k),b);lg.stroke();lg.fillStyle=INK;if(v>0){lg.beginPath();lg.arc(X(k),Y(v),4,0,7);lg.fill()}
 lg.font='600 14px Num,Txt,sans-serif';const s=`${Y0+k}: ${fmt(v,m)}`,tw=lg.measureText(s).width/2;lg.textAlign='center';lg.fillText(s,Math.max(tw,Math.min(w-tw,X(k))),12);
 lg.font='600 13px Num,sans-serif';lg.fillStyle=SUB;lg.textAlign='left';lg.fillText(Y0,0,h-3);lg.textAlign='right';lg.fillText(Y1,w,h-3);
 $('#dl').textContent=`One dot is 1 Gt emitted. ${c.U[i]>=1000?`Blue dots are ${c.n}: ${f1(Math.floor(c.U[i]/1000),0)}.`:`${c.n} is still below 1 Gt.`}`}
function table(){if(!$('#tbl').open)return;const i=Math.round(S.t);$('#tb').innerHTML=ranked(0,i).map((o,k)=>`<tr><td>${k+1}</td><td>${o.c.n}</td><td>${f1(o.v,o.v<10?2:0)}</td><td>${o.c.P[i]>0?f1(val(o.c,1,i),2):'-'}</td><td>${f1(o.c.U[i],0)}</td></tr>`).join('')}
// ---- 갱신 고리: 바뀐 게 없으면 멈춘다
let vis=true,ls=0,rest=0;new IntersectionObserver(e=>{vis=e[0].isIntersecting;if(vis)kick()}).observe(cv);
let dirty=true,last=0,raf=0,snap=true,ly=-1,fly=null;
const IC={p:'<svg viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z"/></svg>',s:'<svg viewBox="0 0 24 24"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>',r:'<svg viewBox="0 0 24 24"><path d="M12 5V1L6 6l6 5V7a5.5 5.5 0 1 1-5.5 5.5h-2A7.5 7.5 0 1 0 12 5z"/></svg>'};
function ui(){const b=$('#play'),k=S.play?'s':S.t>=N?'r':'p';if(b.k!==k){b.k=k;b.innerHTML=IC[k];b.setAttribute('aria-label',{s:'Pause',p:'Play',r:'Play again from the start'}[k])}}
function frame(now){raf=0;const dt=Math.min(.05,(now-last)/1000||0);last=now;let go=false;
 const sm=S.smoke&&!reduce&&vis;if(sm)clock+=dt;
 // 재생이 끝나면 자전하며 전역을 보여 준다. 손대면 멈췄다가 잠시 뒤 다시 돈다
 const end=S.spin&&vis&&!S.play&&S.t>=N,sp=end&&!fly&&!pt.size&&now>rest&&tip.style.opacity!=='1';
 if(sp){S.lon-=dt*10;S.lat+=(12-S.lat)*(1-Math.exp(-dt*.6))}
 if(S.play){S.t=Math.min(N,S.t+dt*(S.t<90?9:5)*S.sp);if(S.t>=N)S.play=false;go=dirty=true}
 if(fly){const k=reduce?1:1-Math.exp(-dt*6);S.lon+=fly[0]*k;S.lat+=fly[1]*k;fly[0]*=1-k;fly[1]*=1-k;if(Math.hypot(...fly)<.1)fly=null;go=dirty=true}
 else if(S.tour&&S.play){const[a,b]=tour(S.t),k=1-Math.exp(-dt*3);S.lon+=(((a-S.lon+540)%360+360)%360-180)*k;S.lat+=(b-S.lat)*k}
 if(dirty){dirty=false;draw();drawArea();const i=Math.round(S.t);if(drawRank(snap))go=dirty=true;snap=false;ui();
  $('#year').textContent=Y0+i;
  if(ly!==i||redo){ly=i;redo=false;$('#wtot').innerHTML=`World <b>${mass(D.w[i])}</b><br>Total <b>${mass(D.wu[i])}</b>`;$('#scrub').value=i;$('#scrub').setAttribute('aria-valuetext',Y0+i);drawSel();if(!S.play)table();
   const s=story.filter(q=>q[0]<=i&&i-q[0]<(q[0]===N?1:9)).at(-1),e=$('#story'),x=s?`${Y0+s[0]}: ${s[1]}`:'';if(s&&e.textContent!==x)e.textContent=x;e.style.opacity=s?1:0}}
 else if(sp||(sm&&now-ls>30)){ls=now;draw()}
 if(go||sm||end)kick()}
let redo=true;const kick=()=>{raf||=requestAnimationFrame(frame)},upd=()=>{dirty=redo=true;if(!raf)last=performance.now();kick()};
function select(k,move){S.sel=k;$('#sel').value=k;rest=performance.now()+6000;if(move){const[lo,la]=byK[k].c;S.tour=false;fly=[((lo-S.lon+540)%360+360)%360-180,Math.max(-60,Math.min(60,la-22))-S.lat]}snap=true;upd()}
function metric(m){S.m=m;$('#seg').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.m===m));$('#mdesc').textContent=M[m].d;$('#leg').innerHTML=RAMP.map((c,i)=>`<div><i style="background:${c}"></i>${M[m].lab[i]}</div>`).join('');$('#rh').textContent=['Top annual emitters','Top emitters per person','Top cumulative emitters'][m];snap=true;upd()}
// ---- 조작
$('#play').onclick=()=>{if(!S.play&&S.t>=N){S.t=0;S.tour=true;snap=true}else if(!S.play)S.tour=true;S.play=!S.play;upd()};
$('#speed').onclick=e=>{S.sp={1:2,2:.5,.5:1}[S.sp];e.target.textContent=S.sp+'×'};
const sc=$('#scrub');sc.min=0;sc.max=N;sc.oninput=()=>{S.play=false;S.t=+sc.value;upd()};
$('#seg').onclick=e=>{if(e.target.dataset.m)metric(+e.target.dataset.m)};
$('#spn').setAttribute('aria-pressed',S.spin);$('#spn').onclick=e=>{S.spin=!S.spin;rest=0;e.currentTarget.setAttribute('aria-pressed',S.spin);upd()};
$('#smk').onclick=e=>{S.smoke=!S.smoke;e.currentTarget.setAttribute('aria-pressed',S.smoke);upd()};
const zoom=k=>{S.z=Math.max(.8,Math.min(5,S.z*k));upd()};$('#zi').onclick=()=>zoom(1.35);$('#zo').onclick=()=>zoom(1/1.35);
cv.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();zoom(Math.exp(-e.deltaY*.004))},{passive:false});
const pt=new Map();let moved=0,pd=0;const tip=$('#tip');
const loc=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);pt.set(e.pointerId,[e.clientX,e.clientY]);if(pt.size===1)moved=0;pd=0;fly=null;tip.style.opacity=0};
cv.onpointermove=e=>{const p=pt.get(e.pointerId);if(!p){if(e.pointerType!=='mouse')return;const c=pick(...loc(e));if(c){tip.textContent=`${c.n} ${fmt(at(c,S.m,S.t),S.m)}`;tip.style.transform=`translate(${Math.min(innerWidth-tip.offsetWidth-8,e.clientX+14)}px,${e.clientY+14}px)`}tip.style.opacity=c?1:0;return}
 const dx=e.clientX-p[0],dy=e.clientY-p[1];p[0]=e.clientX;p[1]=e.clientY;
 if(pt.size===2){const[a,b]=[...pt.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pd)zoom(d/pd);pd=d;moved=99;return}
 moved+=Math.abs(dx)+Math.abs(dy);if(moved<6)return;S.tour=false;cv.classList.add('drag');const k=57.3/K;S.lon-=dx*k;S.lat=Math.max(-85,Math.min(85,S.lat+dy*k));dirty=true;if(!raf)last=performance.now();kick()};
cv.onpointerup=e=>{rest=performance.now()+3000;if(pt.delete(e.pointerId)&&moved<6&&!pt.size){const c=pick(...loc(e));if(c)select(c.k)}pd=0;cv.classList.remove('drag')};
cv.onpointercancel=e=>{rest=performance.now()+3000;pt.delete(e.pointerId);pd=0;cv.classList.remove('drag')};cv.onpointerleave=()=>tip.style.opacity=0;
const hov=e=>{const r=ln.getBoundingClientRect();hx=Math.max(0,Math.min(N,Math.round((e.clientX-r.left)/r.width*N)));drawSel()};ln.onpointermove=ln.onpointerdown=hov;ln.onpointerleave=()=>{hx=null;drawSel()};
$('#sel').innerHTML=[...C].sort((a,b)=>a.n.localeCompare(b.n,'en')).map(c=>`<option value="${c.k}">${c.n}</option>`).join('');$('#sel').onchange=e=>select(e.target.value,true);
$('#tbl').ontoggle=table;addEventListener('resize',()=>{size();snap=true;upd()});document.fonts.ready.then(upd);
// 확인용: ?y=2025&m=2 로 멈춘 장면을 연다
const q=new URLSearchParams(location.search);if(q.has('y')){S.t=Math.max(0,Math.min(N,(+q.get('y')||Y1)-Y0));S.play=false;[S.lon,S.lat]=tour(S.t)}
$('#sel').value=S.sel;size();metric([0,1,2].includes(+q.get('m'))?+q.get('m'):0);
