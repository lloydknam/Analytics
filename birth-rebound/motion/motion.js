// 움직임: 값이 생기는 순서와 바뀌는 과정을 보여 준다. 그리기 자체는 index.html 의 c1~c17 이 맡고, 여기서는 그려진 SVG 를 움직인다
(()=>{
const R=document.documentElement,all=(q,r=document)=>[...r.querySelectorAll(q)];
const mb=$('#mo');const lbl=()=>mb.textContent=R.classList.contains('mo')?'움직임 끄기':'움직임 켜기';
mb.onclick=()=>{try{localStorage.setItem('mo',R.classList.contains('mo')?'0':'1')}catch{}location.reload()};
if(!window.gsap)R.classList.remove('mo');lbl();const MO=R.classList.contains('mo');
/* ── 소리로 듣기: 태어난 해마다 한 음. 많이 태어난 해일수록 높고 크다 ── */
const sb=$('#snd');let ac=null,run=0;
const stopS=()=>{cancelAnimationFrame(run);run=0;ac&&ac.close();ac=null;sb.textContent='소리로 듣기';all('#wv .bars rect').forEach(q=>q.style.opacity='');$('#ph').style.opacity=0};
sb.onclick=()=>{if(run)return stopS();const B=all('#wv .bars rect'),mx=Math.max(...B.map(b=>+b.getAttribute('height'))),C=window.AudioContext||webkitAudioContext;ac=new C();ac.resume();const g=ac.createGain(),cp=ac.createDynamicsCompressor(),dl=ac.createDelay(1),fb=ac.createGain();g.gain.value=.5;dl.delayTime.value=.26;fb.gain.value=.42;g.connect(cp);cp.connect(ac.destination);dl.connect(fb);fb.connect(dl);dl.connect(cp);
 const st=.085,t0=ac.currentTime+.12,sc=[0,2,4,7,9];B.forEach((b,i)=>{const y=+b.dataset.y,k=+b.getAttribute('height')/mx,n=Math.round(k*17),f=130.8*2**((Math.floor(n/5)*12+sc[n%5])/12),boom=y>=1991&&y<=1995||y>=2023&&y<=2028,big=y>=1955&&y<=1974,t=t0+i*st,o=ac.createOscillator(),e=ac.createGain();o.type=boom?'triangle':'sine';o.frequency.value=f*(boom?2:1);e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(.05+.28*k*k,t+.012);e.gain.exponentialRampToValueAtTime(.0008,t+(boom||big?.6:.3));o.connect(e);e.connect(g);if(boom||big)e.connect(dl);o.start(t);o.stop(t+.65)});
 sb.textContent='멈춤';let last=-1;const v=$('#wv svg').viewBox.baseVal,ph=$('#ph');const tick=()=>{if(!ac)return;const p=(ac.currentTime-t0)/st,i=Math.floor(p);if(i>=B.length+8)return stopS();run=requestAnimationFrame(tick);const b=B[Math.max(0,Math.min(B.length-1,i))];ph.style.opacity=i<B.length?1:0;ph.style.transform=`translateX(${(+b.getAttribute('x')+b.getAttribute('width')/2)}px)`;if(i!==last&&i>=0&&i<B.length){last=i;B.forEach((q,j)=>q.style.opacity=j===i?1:'');if(MO)gsap.fromTo(b,{scaleY:1.35},{scaleY:1,duration:.5,ease:'elastic.out(1,.45)',transformOrigin:'50% 50%',overwrite:'auto'})}};run=requestAnimationFrame(tick)};
document.addEventListener('visibilitychange',()=>document.hidden&&run&&stopS());
/* ── 3D 지형 ── */
const c2w=$('#c2'),box=$('#land'),vb=$('#vw'),gl=(()=>{try{return !!document.createElement('canvas').getContext('webgl2')}catch{return false}})();let L3=null,mode=0;
const view=m=>{mode=m;c2w.classList.toggle('off',!!m);box.classList.toggle('off',!m);all('button',vb).forEach(b=>b.setAttribute('aria-pressed',+b.dataset.v===m));$('#dk5').textContent=m?'여성 인구를 나이와 연도로 쌓은 지형. 노란 면이 고른 해다. 좌우로 끌면 돌아간다':'왼쪽은 남자, 오른쪽은 여자';if(m&&!L3){L3=1;import('./land.js').then(k=>{L3=k.land(box,D.pyr.f,()=>+$('#y2').value,{th:-.66,still:!MO})}).catch(()=>{vb.hidden=true;view(0)})}};
if(gl){vb.onclick=e=>{const b=e.target.closest('button');b&&view(+b.dataset.v)};box.style.height=c2w.clientHeight+'px';addEventListener('resize',()=>{box.style.height=c2w.scrollHeight+'px'});
 if(MO)new IntersectionObserver((q,o)=>{if(q[0].isIntersecting){o.disconnect();view(1)}},{rootMargin:'70% 0px'}).observe(c2w);else view(0)}else vb.hidden=true;
if(!MO)return;
gsap.registerPlugin(ScrollTrigger,SplitText);gsap.defaults({ease:'power3.out',overwrite:'auto'});
/* ── 첫 화면 ── */
const h1=$('.hero h1'),sp=SplitText.create(h1,{type:'words,chars',mask:'chars'}),midOf=()=>{const b=$('#wv .bars rect[data-y="1960"]');return +b.getAttribute('y')+b.getAttribute('height')/2};
const rects=()=>all('#wv .bars rect'),arcs=all('#wv .arc path'),RB=rects();
gsap.timeline().from(sp.chars,{yPercent:115,duration:.75,stagger:.028,ease:'power4.out',onComplete:()=>sp.revert()},.05).from('.hero .lead',{opacity:0,y:14,duration:.6},.55)
 .from(RB,{scaleY:0,transformOrigin:'50% 50%',duration:1.25,ease:'elastic.out(1,.55)',stagger:.011,clearProps:'transform'},.35)
 .from('#wv svg>text',{opacity:0,duration:.5,stagger:.05},1.5).from(arcs,{clipPath:'inset(-12px 100% -12px -12px)',duration:.7,stagger:.28,ease:'power2.inOut',clearProps:'clipPath'},1.35).from('#wv .arc text',{opacity:0,duration:.4,stagger:.56},1.8);
// 짚는 곳을 중심으로 파형이 부풀었다가 가라앉는다
const wvE=$('#wv');wvE.addEventListener('pointermove',e=>{if(run)return;const B=rects(),b=wvE.getBoundingClientRect(),i=(e.clientX-b.left)/b.width*B.length;B.forEach((q,j)=>{const d=j+.5-i,s=1+.3*Math.exp(-d*d/26);if(Math.abs(d)<16||q._s)gsap.to(q,{scaleY:s,transformOrigin:'50% 50%',duration:.35});q._s=Math.abs(d)<16})});
wvE.addEventListener('pointerleave',()=>rects().forEach(q=>{if(q._s){q._s=0;gsap.to(q,{scaleY:1,duration:1,ease:'elastic.out(1,.4)',clearProps:'transform'})}}));
gsap.to('.hero .wave',{yPercent:7,ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:true}});
/* ── 위쪽 메뉴: 미끄러지는 밑줄과 읽은 만큼 차는 선 ── */
const nw=$('nav.bar .w'),ink=document.createElement('i');ink.className='ink';nw.append(ink);const mv=d=>{const a=$('nav.bar a[aria-current]');gsap.to(ink,a?{x:a.offsetLeft,width:a.offsetWidth,opacity:1,duration:d}:{opacity:0,duration:d})};
new MutationObserver(()=>mv(.45)).observe(nw,{subtree:true,attributeFilter:['aria-current']});addEventListener('resize',()=>mv(0));
const pg=document.createElement('i');pg.className='pg';$('nav.bar').append(pg);gsap.fromTo(pg,{scaleX:0},{scaleX:1,ease:'none',scrollTrigger:{start:()=>$('.hero').offsetHeight,end:'max',scrub:.3}});
/* ── 화면에 들어올 때 한 번 ── */
const once=(els,f,m='0px 0px -16% 0px')=>{const o=new IntersectionObserver(q=>q.forEach(x=>{if(x.isIntersecting){o.unobserve(x.target);x.target.classList.remove('wait');f(x.target)}}),{rootMargin:m});els.forEach(e=>{e.classList.add('wait');o.observe(e)})};
const count=(el,to,f,d=1.1,from=0)=>{const o={v:from};gsap.to(o,{v:to,duration:d,ease:'power2.out',onUpdate:()=>el.textContent=f(o.v),onComplete:()=>el.textContent=f(to)})};
once(all('main h2'),h=>{const s=SplitText.create(h,{type:'words',mask:'words'});gsap.fromTo(h,{'--l':'0%'},{'--l':'100%',duration:.9,ease:'power2.inOut'});gsap.from(s.words,{yPercent:110,duration:.7,stagger:.06,ease:'power4.out',onComplete:()=>s.revert()})},'0px 0px -8% 0px');
once(all('.sum li,.hyp>div'),l=>{const i=[...l.parentNode.children].indexOf(l);gsap.from(l,{clipPath:'inset(0 100% 0 0)',duration:.8,delay:i*.12,ease:'power2.inOut',clearProps:'clipPath'})});
// 검증표: 근거를 읽은 다음 도장이 찍힌다
once(all('.chk tbody tr'),r=>{const v=r.querySelector('td'),p=v.querySelectorAll('path'),i=[...r.parentNode.children].indexOf(r)*.1;gsap.from([r.children[0],r.children[2]],{opacity:.12,duration:.5,delay:i});gsap.from(v,{opacity:0,scale:1.5,rotation:-7,transformOrigin:'0 50%',duration:.5,delay:i+.35,ease:'back.out(2.2)',clearProps:'all'});p.forEach(q=>{const n=q.getTotalLength();gsap.fromTo(q,{strokeDasharray:n,strokeDashoffset:n},{strokeDashoffset:0,duration:.45,delay:i+.45,clearProps:'all'})})});
/* ── 그래프 ── */
const num=(e,k)=>+e.getAttribute(k),HZ={c3:1,c8:1};
const base=(rs,a,b)=>{const m={};rs.forEach(r=>[num(r,a),num(r,a)+num(r,b)].forEach(v=>{v=Math.round(v);m[v]=(m[v]||0)+1}));return +Object.entries(m).sort((x,y)=>y[1]-x[1])[0][0]};
function play(id){const s=$('#'+id+' svg');if(!s)return;const H=s.viewBox.baseVal.height,W=s.viewBox.baseVal.width,T=gsap.timeline(),hz=HZ[id],rs=all('rect',s),shade=rs.filter(r=>r.hasAttribute('opacity')&&num(r,'opacity')<.6),bars=rs.filter(r=>!shade.includes(r)),lines=all('path[fill=none]',s),areas=all('path:not([fill=none])',s),dots=all('circle',s),bold=all('text.b',s),ax=all('text.t',s),gr=all('line',s);
 T.from(ax,{opacity:0,duration:.4,stagger:.012},0);
 T.from(gr,{scaleX:0,transformOrigin:'0 50%',duration:.6,stagger:.04,clearProps:'transform'},0);
 if(shade.length)T.from(shade,{scaleY:0,transformOrigin:'50% 100%',duration:.6,stagger:.15,clearProps:'transform'},.15);
 let end=.3;if(bars.length){const b=hz?base(bars,'x','width'):base(bars,'y','height'),step=id==='c4'?.32:Math.min(.09,.9/bars.length);bars.forEach((r,i)=>{const pos=hz?num(r,'x')+num(r,'width')/2>=b:num(r,'y')+num(r,'height')/2<=b;T.from(r,hz?{scaleX:0,transformOrigin:pos?'0 50%':'100% 50%',duration:.7,clearProps:'transform'}:{scaleY:0,transformOrigin:pos?'50% 100%':'50% 0',duration:.7,ease:'back.out(1.25)',clearProps:'transform'},.2+i*step)});end=.45+bars.length*step}
 const wipe=(p,at,d)=>T.fromTo(p,{clipPath:'inset(-14px 101% -14px -14px)'},{clipPath:'inset(-14px -14px -14px -14px)',duration:d,ease:'power2.inOut',clearProps:'clipPath'},at);
 if(lines.length||areas.length){lines.forEach((p,i)=>wipe(p,.2+i*.3,1.2));areas.forEach((p,i)=>wipe(p,(id==='c15'?1:.9)+i*.55,.9));end=Math.max(end,1.1+lines.length*.2+(id==='c15'?.6:0))}
 if(dots.length)T.from(dots,{scale:0,transformOrigin:'50% 50%',duration:.45,ease:'back.out(2.4)',stagger:dots.length>9?{each:.025,from:'start'}:.16,clearProps:'transform'},id==='c11'?.3:end);
 if(bold.length)T.from(bold,{opacity:0,y:7,duration:.4,stagger:.07,clearProps:'transform,opacity'},id==='c11'?1:Math.max(.3,end-.25))}
const CH=['c1','c3','c4','c5','c7','c8','c9','c10','c11','c12','c13','c14','c15','c16','c17'];once(CH.map(i=>$('#'+i)),e=>play(e.id),'0px 0px -22% 0px');
once([c2w],e=>{const m=all('rect',e);gsap.from(m,{scaleX:0,transformOrigin:i=>i%2?'0 50%':'100% 50%',duration:.7,stagger:.003,clearProps:'transform'})});
// 기간·지표를 바꾸면 막대와 선이 이어서 변한다
[['#sg1','c1'],['#sg3','c3'],['#sg10','c10']].forEach(([g,id])=>{let O=null;const G=$(g),K=['x','y','width','height'];G.addEventListener('click',()=>{O=all('#'+id+' svg rect,#'+id+' svg path,#'+id+' svg circle').map(e=>[e.tagName,K.map(k=>e.getAttribute(k)),e.getAttribute('d'),e.getAttribute('cy')])},true);
 G.addEventListener('click',e=>{if(!O||!e.target.closest('button'))return;const N=all('#'+id+' svg rect,#'+id+' svg path,#'+id+' svg circle');if(N.length===O.length)N.forEach((n,i)=>{const [t,k,d,cy]=O[i];if(n.tagName!==t)return;if(t==='rect')gsap.from(n,{attr:{x:k[0],y:k[1],width:k[2],height:k[3]},duration:.6,ease:'power3.inOut'});else if(t==='path'&&d.match(/[ML]/g).length===n.getAttribute('d').match(/[ML]/g).length)gsap.from(n,{attr:{d},duration:.8,ease:'power3.inOut'});else if(t==='circle')gsap.from(n,{attr:{cy},duration:.8,ease:'power3.inOut'})});gsap.from('#'+id+' svg text',{opacity:0,duration:.5,delay:.2});O=null})});
/* ── 인과도: 영향이 화살표를 따라 흐른다 ── */
const flow=()=>{const s=$('#c6 svg');if(!s)return;all('.pulse',s).forEach(p=>p.remove());const l=all('line',s),ph=[0,1,0,0,0,0,0,0,1,1,2],T=gsap.timeline();for(let k=0;k<3;k++)l.forEach((e,i)=>{const c=document.createElementNS('http://www.w3.org/2000/svg','circle');c.setAttribute('class','pulse');c.setAttribute('r',5);c.setAttribute('cx',num(e,'x1'));c.setAttribute('cy',num(e,'y1'));c.setAttribute('fill',e.getAttribute('stroke'));c.setAttribute('opacity',0);s.append(c);const at=k*.75+ph[i]*.8;T.set(c,{attr:{opacity:1}},at).fromTo(c,{attr:{cx:num(e,'x1'),cy:num(e,'y1')}},{attr:{cx:num(e,'x2'),cy:num(e,'y2')},duration:.75,ease:'power1.inOut'},at).set(c,{attr:{opacity:0}},at+.75)})};
once([$('#c6')],()=>{const s=$('#c6 svg'),b=all(':scope>rect',s),t=all(':scope>text',s),l=all('line',s);gsap.from(b,{scale:.8,opacity:0,transformOrigin:'50% 50%',duration:.5,stagger:.07,ease:'back.out(1.7)',clearProps:'transform,opacity'});gsap.from(t,{opacity:0,duration:.4,stagger:.04,delay:.15});gsap.from(l,{opacity:0,duration:.5,stagger:.06,delay:.7,clearProps:'opacity'});gsap.delayedCall(1.4,flow)},'0px 0px -25% 0px');$('#c6').addEventListener('click',flow);
/* ── 합계표 ── */
const fp=v=>(v<0?'−':'+')+Math.abs(Math.round(v))+'%',fn=v=>sg(Math.round(v/100)*100)+'명',val=t=>+t.replace('−','-').replace(/[^\d-]/g,'');
once(all('.led li'),r=>{r.classList.add('go');const b=r.querySelector('b'),n=r.querySelector('.vl span'),x=val(b.textContent),y=val(n.textContent);count(b,x,r.id==='r_tot'?v=>Math.round(v)+'%':fp);count(n,y,fn);setTimeout(()=>r.classList.remove('go'),1300)},'0px 0px -12% 0px');
let LO=null;const LE=$('.led');LE.addEventListener('click',()=>{LO=all('li',LE).map(r=>[val(r.querySelector('b').textContent),val(r.querySelector('.vl span').textContent)])},true);LE.addEventListener('click',e=>{if(!e.target.closest('.seg button'))return;all('li:not(.tot)',LE).forEach((r,i)=>{const b=r.querySelector('b'),n=r.querySelector('.vl span'),x=val(b.textContent),y=val(n.textContent);if(x!==LO[i][0]){count(b,x,fp,.45,LO[i][0]);count(n,y,fn,.45,LO[i][1]);gsap.fromTo(b,{scale:1.14},{scale:1,transformOrigin:'100% 50%',duration:.45})}})});
/* ── 점 471개: 늘어난 아이들이 가설별로 갈라진다 ── */
const st=$('#story'),cv=$('#dots'),cx=cv.getContext('2d'),steps=all('#story .st'),HX={ink:'#121833',cov:'#7A4FB5',pop:'#2458D6',mute:'#A6AFC4',pol:'#12805A',act:'#E8622C'};let W=0,Hh=0,dr=0,pr=0;
const GA=2.39996,ph=(i,s)=>{const r=s*Math.sqrt(i+.6);return[Math.cos(i*GA)*r,Math.sin(i*GA)*r]},rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),RG=Object.fromEntries(Object.entries(HX).map(([k,v])=>[k,rgb(v)]));
// 묶음의 크기는 합계표의 가운데 값에서 온다
const NN={cov:145,pop:155,pol:45,act:126},DT=[];Object.entries(NN).forEach(([k,n])=>{for(let j=0;j<n;j++)DT.push({k,j,q:Math.random()})});['act','pol','pop','cov'].reduce((o,k)=>{DT.filter(d=>d.k===k).forEach(d=>d.o=o++);return o},0);
const size=()=>{W=cv.clientWidth;Hh=cv.clientHeight;const p=Math.min(2,devicePixelRatio);cv.width=W*p;cv.height=Hh*p;cx.setTransform(p,0,0,p,0,0);dr=Math.max(3.2,Math.min(6.2,Math.sqrt(W*Hh)/122));draw3()};
const ctr=k=>W<640?{cov:[.26,.27],pop:[.76,.27],pol:[.22,.72],act:[.68,.7]}[k]:{cov:[.13,.5],pop:[.36,.5],pol:[.56,.5],act:[.82,.5]}[k];
const at=(d,s)=>{const g=dr*1.34,C=(k,i)=>{const [a,b]=ctr(k),p=ph(i,g);return[a*W+p[0],b*Hh+p[1]]},M=i=>{const p=ph(i,g),m=[0,.55,.9,1,1][s],c=ctr('act');return[(.5+(c[0]-.5)*m)*W+p[0],(.5+(c[1]-.5)*m)*Hh+p[1]]},ord={cov:1,pop:2,pol:3,act:4}[d.k];
 if(s<ord)return[...M(d.o),'ink',1];return[...C(d.k,d.j),d.k,1]};
const draw3=()=>{if(!W)return;cx.clearRect(0,0,W,Hh);const t=pr*4,s=Math.min(3,Math.floor(t)),f=t-s;for(const d of DT){const a=at(d,s),b=at(d,s+1);let e=Math.max(0,Math.min(1,(f-.12-d.q*.22)/.5));e=e<.5?4*e*e*e:1-(-2*e+2)**3/2;const bow=Math.sin(e*3.14)*(d.q-.5)*Math.hypot(b[0]-a[0],b[1]-a[1])*.35,x=a[0]+(b[0]-a[0])*e,y=a[1]+(b[1]-a[1])*e+bow,o=a[3]+(b[3]-a[3])*e;if(o<.01)continue;const p=RG[a[2]],q=RG[b[2]];cx.globalAlpha=o;cx.fillStyle=`rgb(${p.map((v,i)=>v+(q[i]-v)*e|0)})`;cx.beginPath();cx.arc(x,y,dr,0,6.283);cx.fill()}
 cx.globalAlpha=1;cx.textAlign='center';[['cov',1,'미룬 결혼'],['pop',2,'에코붐'],['pol',3,'정책'],['act',4,'나머지']].forEach(([k,o,l])=>{const v=Math.max(0,Math.min(1,(t-o+.45)/.3));if(!v)return;const n=NN[k],[a,b]=ctr(k),y=b*Hh+dr*1.34*Math.sqrt(n)+dr+20;cx.globalAlpha=v;cx.fillStyle=HX.ink;cx.font=`700 15px "Pretendard Sub",sans-serif`;cx.fillText(l,a*W,y);cx.fillStyle='#525B78';cx.font=`500 14px "Pretendard Sub",sans-serif`;cx.fillText(sg(n*100)+'명',a*W,y+19)});cx.globalAlpha=1};
let cur=-1;const say=()=>{const i=Math.max(0,Math.min(4,Math.floor(pr*4+.45)));if(i===cur)return;const up=i>cur;cur=i;steps.forEach((e,j)=>{e.classList.toggle('on',j===i)});gsap.fromTo(steps[i],{y:up?18:-18,opacity:0},{y:0,opacity:1,duration:.45})};
new ResizeObserver(size).observe(cv);document.fonts&&document.fonts.ready.then(draw3);ScrollTrigger.create({trigger:st,start:'top top+=48',end:'bottom bottom',scrub:.35,animation:gsap.to({p:0},{p:1,ease:'none',duration:1,onUpdate(){pr=this.targets()[0].p;draw3();say()}})});say();
/* ── 스크롤에 맞춰 지형이 천천히 돈다 ── */
ScrollTrigger.create({trigger:'#lw',start:'top bottom',end:'bottom top',onUpdate:t=>L3&&L3.nudge&&L3.nudge((t.progress-.5)*.75)});
$('footer img').addEventListener('pointerenter',e=>gsap.fromTo(e.target,{rotation:-1.2},{rotation:0,duration:.9,ease:'elastic.out(1.2,.3)'}));
addEventListener('beforeprint',()=>all('.wait').forEach(e=>e.classList.remove('wait')));
addEventListener('load',()=>ScrollTrigger.refresh());mv(0);
})();
