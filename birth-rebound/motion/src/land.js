// 여성 인구 지형: 가로는 나이, 깊이는 연도, 높이는 인구. 파란 능선이 에코붐 세대다
import {Scene,PerspectiveCamera,WebGLRenderer,BufferGeometry,Float32BufferAttribute,Mesh,MeshLambertMaterial,MeshBasicMaterial,HemisphereLight,DirectionalLight,Color,Vector3,Matrix4,Line,LineBasicMaterial,PlaneGeometry,CylinderGeometry,ConeGeometry,DoubleSide} from 'three';
const A=66,Y0=1960,N=116,SX=.062,SZ=.05,SY=.0044;
export function land(box,F,getYear,opt){
  const r=new WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});r.setPixelRatio(Math.min(2,devicePixelRatio));box.append(r.domElement);
  const sc=new Scene(),cam=new PerspectiveCamera(32,1,.1,60);sc.add(new HemisphereLight(0xffffff,0xb9c4dc,2.1));const sun=new DirectionalLight(0xffffff,2.3);sun.position.set(-5,6,3);sc.add(sun);
  const px=a=>(a-A/2)*SX,pz=t=>(t-N/2)*-SZ,H=new Float32Array((A+1)*N),pos=[],col=[],idx=[],c=new Color(),boom=new Color('#8D99B4'),echo=new Color('#2458D6'),mom=new Color('#F2BFA8'),base=new Color('#DCE2EC');
  for(let t=0;t<N;t++)for(let a=0;a<=A;a++){const y=Y0+t,b=y-a,i=t*(A+1)+a;H[i]=F[t][a]*SY;pos.push(px(a),0,pz(t));c.copy(b>=1991&&b<=1995?echo:b>=1955&&b<=1974?boom:a>=30&&a<40?mom:base);col.push(c.r,c.g,c.b);if(t&&a){const p=i-1,q=i-A-1,s=q-1;idx.push(i,p,q,p,s,q)}}
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(pos,3));g.setAttribute('color',new Float32BufferAttribute(col,3));g.setIndex(idx);
  const m=new Mesh(g,new MeshLambertMaterial({vertexColors:true,side:DoubleSide,flatShading:true}));sc.add(m);
  const P=g.attributes.position;let grown=-1;
  const grow=k=>{if(k===grown)return;grown=k;for(let t=0;t<N;t++){let e=Math.max(0,Math.min(1,k*2.1-t/N*1.1));e=1-Math.pow(1-e,3);for(let a=0;a<=A;a++)P.setY(t*(A+1)+a,H[t*(A+1)+a]*e)}P.needsUpdate=true;g.computeVertexNormals()};
  // 지금 보고 있는 해의 단면
  const lg=new BufferGeometry();lg.setAttribute('position',new Float32BufferAttribute(new Float32Array((A+1)*3),3));const ln=new Line(lg,new LineBasicMaterial({color:0x121833}));ln.renderOrder=2;sc.add(ln);
  const pl=new Mesh(new PlaneGeometry(A*SX,2.4),new MeshBasicMaterial({color:0xFFD54A,transparent:true,opacity:.2,side:DoubleSide,depthWrite:false}));sc.add(pl);
  const hAt=(t,a)=>{const i=Math.floor(t),f=t-i,j=Math.min(N-1,i+1);return (H[i*(A+1)+a]*(1-f)+H[j*(A+1)+a]*f)};
  const cut=t=>{const q=lg.attributes.position;for(let a=0;a<=A;a++)q.setXYZ(a,px(a),hAt(t,a)+.012,pz(t));q.needsUpdate=true;lg.computeBoundingSphere();pl.position.set(0,1.2,pz(t))};
  const labs=[],lab=(s,k,f)=>{const e=document.createElement('span');e.textContent=s;e.className=k;box.append(e);labs.push([e,f])};
  let cy=getYear()-Y0,th=opt.th,tt=opt.th,k=opt.still?1:0,on=false,raf=0,w=0,h=0,drag=null,nudge=0,dirty=true;
  // x축 나이, y축 연도, z축 인구. 돌리는 방향에 따라 y축과 z축은 지형에 가리지 않는 쪽으로 옮겨 선다
  const am=new MeshBasicMaterial({color:0x5A647F}),up=new Vector3(0,1,0),axis=(n,d)=>{const q=new Mesh(new CylinderGeometry(.011,.011,n,6),am),h=new Mesh(new ConeGeometry(.045,.15,10),am);[q,h].forEach((o,i)=>{o.quaternion.setFromUnitVectors(up,d);o.userData=d.clone().multiplyScalar(i?n+.07:n/2);sc.add(o)});return (x,y,z)=>[q,h].forEach(o=>o.position.set(x,y,z).add(o.userData))};
  const fz=pz(0)+.1,WX=A*SX,DZ=(N-1)*SZ,ax=axis(WX+.35,new Vector3(1,0,0)),ay=axis(DZ+.35,new Vector3(0,0,-1)),az=axis(2.35,up);
  const sd=()=>th>.1?1:-1,yx=()=>sd()*(WX/2+.1),zz=()=>th<-.1?pz(N-1)-.1:fz,put=()=>{ax(px(0)-.1,0,fz);ay(yx(),0,fz);az(px(0)-.1,0,zz())};
  // 글자는 축에서 화면 픽셀로 띄운다(뒤 두 값)
  const nar=()=>w<560,side=f=>()=>Math.abs(th)<.3?null:f();
  [0,20,40,60].forEach(a=>lab(a+'세','',()=>[px(a),0,fz,-Math.sin(th)*(a?14:22),18]));[1960,1980,2000,2020,2040].forEach((y,i)=>lab(y+'년','',side(()=>nar()&&i%2?null:[yx(),0,pz(y-Y0),sd()*30,i?9:16])));
  [[200,'20만'],[400,'40만']].forEach(([n,s])=>lab(s,'',()=>[px(0)-.1,n*SY,zz(),-22,0]));
  lab('x축 나이','ax',()=>[px(nar()?30:36),0,fz,-Math.sin(th)*62,nar()?40:44]);lab('y축 연도','ax',side(()=>[yx(),0,pz(nar()?20:30),sd()*(nar()?44:78),nar()?26:30]));lab('z축 인구(명)','ax',()=>[px(0)-.1,2.5,zz(),0,-14]);
  lab('베이비붐','k',()=>{const a=Y0+cy-1968;return a<2||a>A-3?null:[px(a),hAt(cy,Math.round(a))+.36,pz(cy)]});
  lab('에코붐','e',()=>{const a=Math.max(0,Math.min(A,Y0+cy-1993));return Y0+cy<1993||Y0+cy-1993>A?null:[px(a),hAt(cy,Math.round(a))+.42,pz(cy)]});
  // 축과 글자가 어느 각도에서도 화면 안에 들어오게 맞춘다
  const M4=new Matrix4(),u=new Vector3(),box8=()=>[[px(0)-.1,0,fz],[WX/2+.35,0,fz],[yx(),0,fz-DZ-.35],[px(0),1.2,pz(N-1)],[WX/2,.4,pz(N-1)],[px(0)-.1,2.5,zz()],[WX/2,2.3,pz(60)],[px(0),2.3,pz(20)]];
  const fit=()=>{cam.updateProjectionMatrix();cam.updateMatrixWorld();let a=9,b=-9,c=9,d=-9;box8().forEach(p=>{u.set(...p).project(cam);a=Math.min(a,u.x);b=Math.max(b,u.x);c=Math.min(c,u.y);d=Math.max(d,u.y)});const m=w<560,L=m?44:86,R=m?26:46,T=30,B=m?48:54,q=Math.min(2*(w-L-R)/w/(b-a),2*(h-T-B)/h/(d-c)),X=(L-R)/w,Y=(B-T)/h;cam.projectionMatrix.premultiply(M4.set(q,0,0,X-q*(a+b)/2,0,q,0,Y-q*(c+d)/2,0,0,1,0,0,0,0,1));cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()};
  const v=new Vector3(),size=()=>{w=box.clientWidth;h=box.clientHeight;if(!w)return;r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();dirty=true};
  const frame=()=>{raf=on?requestAnimationFrame(frame):0;const y=getYear()-Y0,a=th,b=cy;if(k<1){k=Math.min(1,k+.011);dirty=true}if(Math.abs(y-cy)>20)cy=y;cy+=(y-cy)*.16;if(Math.abs(y-cy)<.01)cy=y;th+=(tt+nudge-th)*.1;if(!dirty&&Math.abs(th-a)<1e-4&&cy===b)return;dirty=false;
    grow(k);cut(cy);put();const R=w<560?11.4:8.3;cam.position.set(Math.sin(th)*R,w<560?9:4.2,Math.cos(th)*R);cam.lookAt(0,.5,0);fit();r.render(sc,cam);
    labs.forEach(([e,f])=>{const q=f();if(!q){e.style.opacity=0;return}v.set(q[0],q[1],q[2]).project(cam);e.style.opacity=k<1?0:1;e.style.transform=`translate(-50%,-50%) translate(${((v.x+1)/2*w+(q[3]||0)).toFixed(1)}px,${((1-v.y)/2*h+(q[4]||0)).toFixed(1)}px)`})};
  box.addEventListener('pointerdown',e=>{drag=[e.clientX,tt];box.setPointerCapture(e.pointerId)});box.addEventListener('pointermove',e=>{if(drag)tt=Math.max(-1.35,Math.min(1.35,drag[1]-(e.clientX-drag[0])/w*2.6))});['pointerup','pointercancel'].forEach(n=>box.addEventListener(n,()=>drag=null));
  box.addEventListener('keydown',e=>{const d={ArrowLeft:-.15,ArrowRight:.15}[e.key];if(d){e.preventDefault();tt=Math.max(-1.35,Math.min(1.35,tt+d))}});
  new ResizeObserver(size).observe(box);new IntersectionObserver(q=>{on=q[0].isIntersecting;if(on&&!raf){dirty=true;raf=requestAnimationFrame(frame)}}).observe(box);
  return {nudge:x=>{nudge=x}};
}
