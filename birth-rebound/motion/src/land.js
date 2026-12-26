// 여성 인구 지형: 가로는 나이, 깊이는 연도, 높이는 인구. 파란 능선이 에코붐 세대다
import {Scene,PerspectiveCamera,WebGLRenderer,BufferGeometry,Float32BufferAttribute,Mesh,MeshLambertMaterial,MeshBasicMaterial,HemisphereLight,DirectionalLight,Color,Vector3,Line,LineBasicMaterial,PlaneGeometry,DoubleSide} from 'three';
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
  [0,20,40,60].forEach(a=>lab(a+'세','',()=>[px(a),0,pz(0)+.3]));[1960,1980,2000,2020,2040].forEach(y=>lab(y+'년','',()=>th>-.12?null:[px(0)-.34,0,pz(y-Y0)]));
  lab('베이비붐','k',()=>{const a=Y0+cy-1968;return a<2||a>A-3?null:[px(a),hAt(cy,Math.round(a))+.36,pz(cy)]});
  lab('에코붐','e',()=>{const a=Math.max(0,Math.min(A,Y0+cy-1993));return Y0+cy<1993||Y0+cy-1993>A?null:[px(a),hAt(cy,Math.round(a))+.42,pz(cy)]});
  const v=new Vector3(),size=()=>{w=box.clientWidth;h=box.clientHeight;if(!w)return;r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();dirty=true};
  const frame=()=>{raf=on?requestAnimationFrame(frame):0;const y=getYear()-Y0,a=th,b=cy;if(k<1){k=Math.min(1,k+.011);dirty=true}cy+=(y-cy)*.16;if(Math.abs(y-cy)<.01)cy=y;th+=(tt+nudge-th)*.1;if(!dirty&&Math.abs(th-a)<1e-4&&cy===b)return;dirty=false;
    grow(k);cut(cy);const R=w<560?11.4:8.3;cam.position.set(Math.sin(th)*R,w<560?5.2:4.2,Math.cos(th)*R);cam.lookAt(w<560?0:-.05,.42,.2);r.render(sc,cam);
    labs.forEach(([e,f])=>{const q=f();if(!q){e.style.opacity=0;return}v.set(...q).project(cam);e.style.opacity=k<1?0:1;e.style.transform=`translate(-50%,-50%) translate(${((v.x+1)/2*w).toFixed(1)}px,${((1-v.y)/2*h).toFixed(1)}px)`})};
  box.addEventListener('pointerdown',e=>{drag=[e.clientX,tt];box.setPointerCapture(e.pointerId)});box.addEventListener('pointermove',e=>{if(drag)tt=Math.max(-1.35,Math.min(1.35,drag[1]-(e.clientX-drag[0])/w*2.6))});['pointerup','pointercancel'].forEach(n=>box.addEventListener(n,()=>drag=null));
  box.addEventListener('keydown',e=>{const d={ArrowLeft:-.15,ArrowRight:.15}[e.key];if(d){e.preventDefault();tt=Math.max(-1.35,Math.min(1.35,tt+d))}});
  new ResizeObserver(size).observe(box);new IntersectionObserver(q=>{on=q[0].isIntersecting;if(on&&!raf){dirty=true;raf=requestAnimationFrame(frame)}}).observe(box);
  return {nudge:x=>{nudge=x}};
}
