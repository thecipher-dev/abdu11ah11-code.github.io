/* The five project scenes. Each one explains its project in three steps.
   One WebGL renderer draws whichever scenes are on screen and copies the
   picture into that card's canvas, so five scenes cost about as much as one. */
(async function projects3d(){
'use strict';
const demosEl=[...document.querySelectorAll('.demo')],motion=window.motionState;
if(!demosEl.length||!motion)return;
let T;
try{T=await import('https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.min.js')}catch(e){return}   // pictures stay

const HOT=0xff4828,TAU=Math.PI*2,rad=d=>d*Math.PI/180;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
const V=(x,y,z)=>new T.Vector3(x,y,z);

let renderer;
try{renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'})}catch(e){return}
renderer.setClearColor(0,0);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;

/* ---------- studio: soft boxes in a dark room, one red ---------- */
const env=(()=>{
 const s=new T.Scene(),box=(w,h,x,y,z,c,k)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)};
 s.background=new T.Color(0x060506);
 box(7,2.2,1,7,2,0xffffff,7);box(1.4,7,-6.5,2,3.5,0xffffff,4);box(1.1,7,6.8,1,1,0xffffff,3);
 box(3.5,7,-6,-1,-4,0xff3a18,9);box(8,1.4,2,-6,3,0xff3a18,2.4);box(3,3,2.5,2,8,0xffffff,.9);
 const g=new T.PMREMGenerator(renderer),t=g.fromScene(s,.035).texture;g.dispose();return t;
})();
const std=(color,metalness,roughness,more)=>new T.MeshStandardMaterial({color,metalness,roughness,...more});
const M={
 chrome:()=>std(0xd2d2d8,1,.17),steel:()=>std(0x8b8b93,1,.32),gun:()=>std(0x34343a,.9,.36),
 black:()=>std(0x0b0b0d,.2,.5,{envMapIntensity:.6}),paper:()=>std(0xd9d4cb,0,.78),
 hot:(e=.25)=>std(0xff3d1c,.1,.35,{emissive:0xff2606,emissiveIntensity:e}),
 glow:(c=HOT,o=1)=>new T.MeshBasicMaterial({color:c,transparent:true,opacity:o,toneMapped:false,depthWrite:o>=1})
};
const mesh=(g,m,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);return o};

/* ---------- shapes ---------- */
function roundRect(w,h,r){const s=new T.Shape(),x=-w/2,y=-h/2;r=Math.min(r,w/2-.001,h/2-.001);
 s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.absarc(x+w-r,y+r,r,-Math.PI/2,0);s.lineTo(x+w,y+h-r);s.absarc(x+w-r,y+h-r,r,0,Math.PI/2);
 s.lineTo(x+r,y+h);s.absarc(x+r,y+h-r,r,Math.PI/2,Math.PI);s.lineTo(x,y+r);s.absarc(x+r,y+r,r,Math.PI,Math.PI*1.5);return s}
function slab(w,h,d,r=.08,b=.02){const g=new T.ExtrudeGeometry(roundRect(w-2*b,h-2*b,r),{depth:Math.max(.001,d-2*b),bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:4,curveSegments:10});g.translate(0,0,-d/2+b);return g}
const lathe=(pts,n=72)=>new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),n);

// Smooth organic shapes: sample a distance field, then wrap a mesh around it (surface nets)
function wrap(sdf,lo,hi,c){
 const nx=Math.ceil((hi[0]-lo[0])/c)+1,ny=Math.ceil((hi[1]-lo[1])/c)+1,nz=Math.ceil((hi[2]-lo[2])/c)+1;
 const f=new Float32Array(nx*ny*nz),id=(x,y,z)=>x+nx*(y+ny*z);
 for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)f[id(x,y,z)]=sdf(lo[0]+x*c,lo[1]+y*c,lo[2]+z*c);
 const at=new Int32Array(nx*ny*nz).fill(-1),pos=[],ix=[],E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
 for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){
  const v=[];let m=0;for(let k=0;k<8;k++){v[k]=f[id(x+(k&1),y+(k>>1&1),z+(k>>2))];if(v[k]<0)m|=1<<k}
  if(m===0||m===255)continue;
  let sx=0,sy=0,sz=0,n=0;
  for(const [a,b] of E)if((v[a]<0)!==(v[b]<0)){const t=v[a]/(v[a]-v[b]);sx+=mix(a&1,b&1,t);sy+=mix(a>>1&1,b>>1&1,t);sz+=mix(a>>2,b>>2,t);n++}
  at[id(x,y,z)]=pos.length/3;pos.push(lo[0]+(x+sx/n)*c,lo[1]+(y+sy/n)*c,lo[2]+(z+sz/n)*c);
 }
 const quad=(a,b,c,d,flip)=>flip?ix.push(a,c,b,b,c,d):ix.push(a,b,c,b,d,c);
 for(let z=1;z<nz-1;z++)for(let y=1;y<ny-1;y++)for(let x=1;x<nx-1;x++){
  const a=f[id(x,y,z)]<0;
  if(a!==(f[id(x+1,y,z)]<0))quad(at[id(x,y-1,z-1)],at[id(x,y,z-1)],at[id(x,y-1,z)],at[id(x,y,z)],!a);
  if(a!==(f[id(x,y+1,z)]<0))quad(at[id(x-1,y,z-1)],at[id(x,y,z-1)],at[id(x-1,y,z)],at[id(x,y,z)],a);
  if(a!==(f[id(x,y,z+1)]<0))quad(at[id(x-1,y-1,z)],at[id(x,y-1,z)],at[id(x-1,y,z)],at[id(x,y,z)],!a);
 }
 const nor=new Float32Array(pos.length),e=c*.6;
 for(let i=0;i<pos.length;i+=3){const [x,y,z]=[pos[i],pos[i+1],pos[i+2]];
  const a=sdf(x+e,y,z)-sdf(x-e,y,z),b=sdf(x,y+e,z)-sdf(x,y-e,z),d=sdf(x,y,z+e)-sdf(x,y,z-e),l=Math.hypot(a,b,d)||1;nor[i]=a/l;nor[i+1]=b/l;nor[i+2]=d/l}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));g.setIndex(ix);return g;
}
// Catmull-Clark: one round of smoothing for a mesh of four-sided faces
function refine(Q,sets){
 const n=sets[0].length/3,f=Q.length/4,E=new Map(),ea=[],eb=[],ef=[],of=new Int32Array(Q.length);
 for(let i=0;i<Q.length;i++){const a=Q[i],b=Q[(i&~3)+((i+1)&3)],k=Math.min(a,b)*65536+Math.max(a,b);let e=E.get(k);if(e===undefined){e=ea.length;E.set(k,e);ea.push(a);eb.push(b);ef.push([])}ef[e].push(i>>2);of[i]=e}
 const m=ea.length,nf=new Uint16Array(n),ne=new Uint16Array(n),rim=new Uint8Array(n);for(const v of Q)nf[v]++;for(let e=0;e<m;e++){ne[ea[e]]++;ne[eb[e]]++;if(ef[e].length<2)rim[ea[e]]=rim[eb[e]]=1}
 const out=sets.map(P=>{const R=new Float32Array((n+f+m)*3);
  for(let c=0;c<3;c++){const F=new Float32Array(n),M=new Float32Array(n);
   for(let i=0;i<f;i++){const s=(P[Q[i*4]*3+c]+P[Q[i*4+1]*3+c]+P[Q[i*4+2]*3+c]+P[Q[i*4+3]*3+c])/4;R[(n+i)*3+c]=s;for(let k=0;k<4;k++)F[Q[i*4+k]]+=s}
   for(let e=0;e<m;e++){const h=(P[ea[e]*3+c]+P[eb[e]*3+c])/2,t=ef[e];M[ea[e]]+=h;M[eb[e]]+=h;R[(n+f+e)*3+c]=t.length===2?(h+(R[(n+t[0])*3+c]+R[(n+t[1])*3+c])/2)/2:h}
   for(let v=0;v<n;v++){const k=nf[v],p=P[v*3+c];R[v*3+c]=rim[v]||!k?p:(F[v]/k+2*M[v]/ne[v]+(k-3)*p)/k}}
  return R});
 const ix=new Uint32Array(f*24);let o=0;
 for(let i=0;i<f;i++)for(let k=0;k<4;k++){const a=Q[i*4+k],b=n+f+of[i*4+k],c=n+i,d=n+f+of[i*4+((k+3)&3)];ix.set([a,b,c,a,c,d],o);o+=6}
 return{sets:out,index:ix};
}
const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25};
function capsule(p,q,ra,rb,flat=1){const ax=p[0],ay=p[1],az=p[2],bx=q[0]-ax,by=q[1]-ay,bz=q[2]-az,l=bx*bx+by*by+bz*bz;
 return (x,y,z)=>{const h=clamp(((x-ax)*bx+(y-ay)*by+(z-az)*bz)/l);return Math.hypot(x-ax-bx*h,y-ay-by*h,(z-az-bz*h)*flat)-mix(ra,rb,h)}}

/* ---------- words and glow ---------- */
await Promise.race([Promise.all([document.fonts.load('40px Anton'),document.fonts.load('600 40px "DM Sans"'),document.fonts.load('500 40px "IBM Plex Mono"')]),new Promise(r=>setTimeout(r,2500))]);
const FONT={sans:'600 60px "DM Sans",Arial,sans-serif',title:'400 72px Anton,Impact,sans-serif',mono:'500 54px "IBM Plex Mono",monospace'};
// a label that always faces the viewer; h is its height in the scene
function label(text,h=.24,{color='#f7f5ef',bg=null,font='sans',align='center'}={}){
 const c=document.createElement('canvas'),g=c.getContext('2d'),px=bg?26:6;g.font=FONT[font];
 c.width=Math.ceil(g.measureText(text).width)+px*2;c.height=96;g.font=FONT[font];
 if(bg){g.fillStyle=bg;g.beginPath();g.roundRect(0,4,c.width,88,14);g.fill()}
 g.fillStyle=color;g.textBaseline='middle';g.fillText(text,px,51);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
 const s=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,depthTest:false,depthWrite:false,toneMapped:false}));
 s.scale.set(h*c.width/c.height,h,1);s.center.set(align==='left'?0:align==='right'?1:.5,.5);s.renderOrder=20;return s;
}
const halo=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);
 r.addColorStop(0,'rgba(255,255,255,.9)');r.addColorStop(.25,'rgba(255,255,255,.35)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,128,128);return new T.CanvasTexture(c)})();
function glow(w,h=w,o=.5,color=HOT){const s=new T.Sprite(new T.SpriteMaterial({map:halo,color,opacity:o,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));s.scale.set(w,h,1);return s}
const show=(o,a)=>{o.visible=a>.01;if(o.material)o.material.opacity=a};
const group=(...a)=>{const g=new T.Group();g.add(...a);return g};

// a thick line that can be redrawn every frame, with a soft glow under it
function ribbon(n,width=.035,color=0xf4f2ee){
 const make=(w,o,add)=>{const g=new T.BufferGeometry(),p=new Float32Array(n*6),c=new Float32Array(n*6),ix=[];
  for(let i=0;i<n-1;i++){const a=i*2;ix.push(a,a+1,a+2,a+1,a+3,a+2)}
  g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('color',new T.BufferAttribute(c,3));g.setIndex(ix);
  const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:o,side:T.DoubleSide,toneMapped:false,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending}));m.frustumCulled=false;m.w=w;m.o=o;return m};
 const a=make(width,1),o=group(a),base=new T.Color(color),hot=new T.Color(0xff4020),k=new T.Color();
 // fx(i/n) -> [x,y,heat]; upto cuts the line short
 o.draw=(fx,upto=1,alpha=1)=>{
  const q=[];for(let i=0;i<n;i++)q.push(fx(Math.min(i/(n-1),upto)));
  for(const m of [a]){const p=m.geometry.attributes.position,c=m.geometry.attributes.color;
   for(let i=0;i<n;i++){const l=q[Math.max(0,i-1)],r=q[Math.min(n-1,i+1)],dx=r[0]-l[0],dy=r[1]-l[1],d=Math.hypot(dx,dy)||1,ox=-dy/d*m.w/2,oy=dx/d*m.w/2;
    p.setXYZ(i*2,q[i][0]+ox,q[i][1]+oy,0);p.setXYZ(i*2+1,q[i][0]-ox,q[i][1]-oy,0);k.copy(base).lerp(hot,clamp(q[i][2]||0));c.setXYZ(i*2,k.r,k.g,k.b);c.setXYZ(i*2+1,k.r,k.g,k.b)}
   p.needsUpdate=c.needsUpdate=true;m.material.opacity=m.o*alpha;m.visible=alpha>.01}
  return q[n-1];
 };
 return o;
}
// repeatable noise, so a trace looks the same every time it is drawn
const wob=(x,s=0)=>Math.sin(x*7.3+s)*.5+Math.sin(x*17.1+s*2.7)*.3+Math.sin(x*39.7+s*1.3)*.2;

/* ---------- 1. SignBridge ---------- */
function signbridge(){
 const root=new T.Group();
 // a right hand, palm towards you. The mesh and its joints are in handmesh.js
 const Hd=HANDMESH,dec=(t,A)=>new A(Uint8Array.from(atob(t),c=>c.charCodeAt(0)).buffer),Y=V(0,1,0),Zp=V(0,0,1);
 const qp=dec(Hd.pos,Uint16Array),pos=new Float32Array(qp.length);for(let i=0;i<qp.length;i++)pos[i]=qp[i]/65535*Hd.size[i%3]+Hd.lo[i%3];
 const geo=new T.BufferGeometry(),wt=dec(Hd.weight,Uint8Array);
 geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setIndex(new T.BufferAttribute(dec(Hd.index,Uint16Array),1));geo.computeVertexNormals();
 geo.setAttribute('restNormal',geo.attributes.normal.clone());
 geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(Uint16Array.from(dec(Hd.joint,Uint8Array)),4));geo.setAttribute('skinWeight',new T.BufferAttribute(Float32Array.from(wt,v=>v/255),4));
 const frame=(y,x)=>{const b=y.clone().normalize(),a=x.clone().addScaledVector(b,-x.dot(b)).normalize();return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(a,b,new T.Vector3().crossVectors(a,b)))};
 const facing=(y,z)=>{const b=y.clone().normalize();return frame(b,new T.Vector3().crossVectors(b,z))};
 // finger 0 is the thumb. Every bone's y axis runs along it and it curls about x
 const J=Hd.fingers.map(f=>f.map(p=>V(...p))),rootBone=new T.Bone(),bones=[rootBone];
 const rig=J.map((p,i)=>{const ax=V(...Hd.axes[i]).negate(),q=[0,1,2].map(k=>frame(p[k+1].clone().sub(p[k]),ax)),b=[0,1,2].map(()=>new T.Bone());
  b[0].position.copy(p[0]);b[0].quaternion.copy(q[0]);
  for(let k=1;k<3;k++){b[k].position.set(0,p[k].distanceTo(p[k-1]),0);b[k].quaternion.copy(q[k-1]).invert().multiply(q[k]);b[k-1].add(b[k])}
  rootBone.add(b[0]);bones.push(...b);return{b,tip:p[3].distanceTo(p[2]),w:q.map(a=>a.clone())}});
 // skin relief: palm lines, finger creases, knuckle folds and nails, painted onto the open hand
 const S=1024,X0=-1.05,Y0=-.55,SP=3.05,px=(x,y)=>[(x-X0)/SP*S,S-(y-Y0)/SP*S];
 // Creases are stamped as soft dents that fade out at both ends, the way skin folds do
 const dent=[...Array(12)].map((_,i)=>{const c=document.createElement('canvas');c.width=c.height=48;const g=c.getContext('2d'),q=g.createRadialGradient(24,24,0,24,24,24),d=(i+1)/12;
  for(let k=0;k<=10;k++){const t=k/10;q.addColorStop(t,`rgb(${Math.round(200-150*d*Math.exp(-t*t*5.5)*(1-t))},255,255)`)}g.fillStyle=q;g.beginPath();g.arc(24,24,24,0,TAU);g.fill();return c});
 const relief=front=>{const c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d');g.fillStyle='rgb(200,0,0)';g.fillRect(0,0,S,S);
  let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
  // broad, faint mottling
  for(let i=0;i<900;i++){const x=rnd()*S,y=rnd()*S,R=6+rnd()*22,q=g.createRadialGradient(x,y,0,x,y,R),v=rnd()<.5?120:255;q.addColorStop(0,`rgba(${v},0,0,.05)`);q.addColorStop(1,`rgba(${v},0,0,0)`);g.fillStyle=q;g.fillRect(x-R,y-R,2*R,2*R)}
  g.globalCompositeOperation='darken';
  const groove=(pts,w,d,a0=.35,a1=.35)=>{const cv=new T.CatmullRomCurve3(pts.map(p=>V(p[0],p[1],0))),n=Math.ceil(cv.getLength()/SP*S/1.1);
   for(let i=0;i<=n;i++){const t=i/n,k=smooth(0,a0,t)*smooth(0,a1,1-t),p=cv.getPoint(t),[x,y]=px(p.x,p.y),R=w*(.55+.45*k)*(.92+.16*rnd());const L=Math.floor(clamp(d*k)*11.99);if(k>.03)g.drawImage(dent[L],x-R,y-R,2*R,2*R)}};
  const across=(f,k,t,half,bow,w,d)=>{const a=J[f][k],b=J[f][k+1],x=mix(a.x,b.x,t),y=mix(a.y,b.y,t),l=Math.hypot(b.x-a.x,b.y-a.y),ux=(b.x-a.x)/l,uy=(b.y-a.y)/l;
   groove([[x+uy*half,y-ux*half],[x+uy*half*.4+ux*bow,y-ux*half*.4+uy*bow],[x-uy*half*.4+ux*bow,y+ux*half*.4+uy*bow],[x-uy*half,y+ux*half]],w,d,.22,.22)};
  if(front){
   groove([[.42,1.0],[.24,.98],[.08,.86],[-.02,.66],[-.03,.42],[.05,.14]],9,.8,.12,.5);groove([[.42,1.01],[.2,.95],[-.04,.82],[-.26,.7],[-.42,.56]],8,.66,.12,.55);groove([[-.66,.82],[-.44,.85],[-.22,.92],[-.02,1.03],[.12,1.18]],8.5,.74,.12,.45);
   groove([[-.09,.3],[-.12,.52],[-.09,.76]],7,.24);groove([[-.52,.62],[-.4,.59],[-.3,.61]],6,.24);groove([[.17,.72],[.23,.52],[.22,.34]],8,.2);groove([[-.32,.36],[-.22,.5],[-.17,.64]],6,.18);
   groove([[-.24,.015],[-.02,-.03],[.24,.02]],9,.34,.45,.45);groove([[-.2,-.07],[.02,-.1],[.2,-.06]],7,.18,.45,.45);
   for(let f=1;f<5;f++){const h=f===4?.13:.165;across(f,0,.47,h,-.02,8,.5);across(f,1,-.045,h,-.014,7.5,.62);across(f,1,.05,h,.01,6.5,.42);across(f,2,0,h*.92,-.01,7,.56)}
   across(0,1,.04,.17,.015,8,.36);across(0,2,0,.15,.012,8,.5);
  }else for(let f=1;f<5;f++){for(let i=-2;i<3;i++)across(f,1,i*.07,.1-.014*Math.abs(i),i*.012,6,.42-.07*Math.abs(i));for(let i=-1;i<2;i++)across(f,2,i*.07,.08,i*.008,5,.34)}
  g.globalCompositeOperation='source-over';
  // fine skin grain
  for(let i=0;i<52000;i++){g.fillStyle=`rgba(${rnd()<.55?60:255},0,0,${.03+rnd()*.05})`;g.fillRect(rnd()*S,rnd()*S,1.2,1.2)}
  if(!front)for(let f=1;f<5;f++){const a=J[f][2],b=J[f][3],[nx,ny]=px(mix(a.x,b.x,.74),mix(a.y,b.y,.74));g.save();g.translate(nx,ny);g.rotate(Math.atan2(b.x-a.x,b.y-a.y));
   const q=g.createRadialGradient(0,0,0,0,0,1);q.addColorStop(0,'rgb(205,255,0)');q.addColorStop(.86,'rgb(205,255,0)');q.addColorStop(1,'rgba(205,255,0,0)');g.scale(f===4?20:26,f===4?26:33);g.fillStyle=q;g.beginPath();g.arc(0,0,1,0,TAU);g.fill();g.restore()}
  // the dent stamps leave stray green and blue behind, so keep only what the shader reads
  const t=new T.CanvasTexture(c);t.anisotropy=8;return t};
 const skin=new T.MeshPhysicalMaterial({color:0x9a8c85,roughness:.5,metalness:0,sheen:.25,sheenRoughness:.45,sheenColor:new T.Color(0xff7a5c),envMapIntensity:.42,transparent:true});
 const uF={value:relief(true)},uB={value:relief(false)};
 skin.onBeforeCompile=q=>{Object.assign(q.uniforms,{uF,uB});
  q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 restNormal;varying vec3 vRest,vRestN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvRest=position;vRestN=restNormal;');
  q.fragmentShader=q.fragmentShader.replace('#include <common>',`#include <common>
   uniform sampler2D uF,uB;varying vec3 vRest,vRestN;
   vec2 rUv(){return vec2((vRest.x+1.05)/3.05,(vRest.y+.55)/3.05);}
   float rf(){return smoothstep(-.12,.2,vRestN.z);}
   vec2 rel(vec2 u){return mix(texture2D(uB,u).rg,texture2D(uF,u).rg,rf());}`)
   .replace('#include <color_fragment>',`#include <color_fragment>
   vec2 rl=rel(rUv());float nail=rl.g*(1.-rf());float fold=clamp((.784-rl.r)/.6,0.,1.);diffuseColor.rgb*=mix(vec3(1.),vec3(.62,.46,.42),fold)*(1.+nail*.3);
   // blood under thin skin: fingertips and knuckles a touch warmer
   diffuseColor.rgb*=mix(vec3(1.),vec3(1.05,.93,.9),smoothstep(1.5,2.2,vRest.y)*.7);
   diffuseColor.a*=smoothstep(-1.3,-.55,vRest.y);`)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.2,nail);')
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   {vec2 u=rUv(),dx=dFdx(u),dy=dFdy(u);float h=rel(u).r,hx=(rel(u+dx).r-h)*.021,hy=(rel(u+dy).r-h)*.021;
    vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1)*faceDirection;
    normal=normalize(abs(det)*normal-sign(det)*(hx*r1+hy*r2));}`)};
 const hand=new T.SkinnedMesh(geo,skin);hand.add(rootBone);hand.frustumCulled=false;hand.updateMatrixWorld(true);hand.bind(new T.Skeleton(bones));hand.position.y=-1;
 const handG=group(hand),side=new T.DirectionalLight(0xfff1ea,2.7);
 // one light casts shadows, so the fingers sit on the palm
 side.castShadow=hand.castShadow=hand.receiveShadow=true;side.shadow.mapSize.set(1024,1024);Object.assign(side.shadow.camera,{left:-2,right:2,top:2.2,bottom:-2.2,near:1,far:12});side.shadow.normalBias=.022;side.shadow.radius=5;
 root.add(handG,side,side.target);
 // handshapes: [sideways lean, knuckle, middle joint, end joint] in degrees, then the thumb as [direction, way the pad faces] per bone
 const st=[[9,4,9,6],[1,3,8,5],[-7,5,9,6],[-17,6,9,6]],fist=[[3,78,98,30],[0,82,98,32],[-3,84,99,32],[-7,85,96,34]],mixF=(...o)=>st.map((a,i)=>o.includes(i)?a:fist[i]);
 const out=[[.80,.50,.34],[-.55,.45,.6],[.88,.46,.12],[-.45,.5,.75],[.86,.5,-.02],[-.42,.5,.75]],
  up=[[.42,.74,.52],[-.85,.3,.35],[.08,.92,.38],[-.95,.1,.2],[-.06,.99,.1],[-.95,.0,.25]],
  over=[[.30,.52,.80],[-.8,.25,.2],[-.38,.55,.74],[-.55,-.25,-.55],[-.90,.40,.08],[-.2,-.25,-.95]],
  rest=[[.66,.52,.54],[-.7,.35,.5],[.62,.72,.32],[-.68,.35,.6],[.48,.85,.18],[-.65,.35,.65]];
 const POSE={open:[st,rest],ily:[mixF(0,3),out],A:[mixF(),up],L:[mixF(0),out],I:[mixF(3),over]};
 const now=POSE.open[0].map(a=>[...a]),nth=rest.map(a=>[...a]),X=V(1,0,0),qx=new T.Quaternion(),inv=new T.Quaternion();
 function pose(name,k){const [f,t]=POSE[name];
  for(let i=0;i<4;i++){for(let c=0;c<4;c++)now[i][c]=mix(now[i][c],f[i][c],k);const [a,...fl]=now[i],R=rig[i+1],base=facing(V(Math.sin(rad(a)),Math.cos(rad(a)),0),Zp);let sum=0;
   for(let j=0;j<3;j++){sum+=fl[j];R.w[j].copy(base).multiply(qx.setFromAxisAngle(X,rad(sum)));if(j)R.b[j].quaternion.copy(inv.copy(R.w[j-1]).invert()).multiply(R.w[j]);else R.b[0].quaternion.copy(R.w[0])}}
  const R=rig[0];for(let j=0;j<3;j++){for(const q of [j*2,j*2+1])for(let c=0;c<3;c++)nth[q][c]=mix(nth[q][c],t[q][c],k);
   R.w[j].copy(facing(V(...nth[j*2]),V(...nth[j*2+1])));if(j)R.b[j].quaternion.copy(inv.copy(R.w[j-1]).invert()).multiply(R.w[j]);else R.b[0].quaternion.copy(R.w[0])}
 }
 // the 21 tracked points, joined the way MediaPipe joins them
 const dots=[],links=[],over3=new T.Group();handG.add(over3);
 const dm=()=>new T.MeshBasicMaterial({color:0xffffff,depthTest:false,transparent:true,toneMapped:false}),lm=new T.MeshBasicMaterial({color:0xff4c2b,depthTest:false,transparent:true,opacity:.85,toneMapped:false});
 for(let i=0;i<21;i++){const d=mesh(new T.SphereGeometry(i%4===0?.026:.021,14,10),dm());d.renderOrder=12;dots.push(d);over3.add(d)}
 const pairs=[[0,1],[0,5],[5,9],[9,13],[13,17],[0,17]];for(let f=0;f<5;f++)for(let k=1;k<4;k++)pairs.push([f*4+k,f*4+k+1]);
 const cyl=new T.CylinderGeometry(.0052,.0052,1,6);for(const p of pairs){const l=mesh(cyl,lm);l.renderOrder=11;l.p=p;links.push(l);over3.add(l)}
 const tmp=V(0,0,0);
 function track(a){hand.updateMatrixWorld(true);dots[0].position.set(0,-.98,.2);
  rig.forEach(({b,tip},i)=>{for(let j=0;j<4;j++){tmp.set(0,j===3?tip*.9:0,0);b[Math.min(j,2)].localToWorld(tmp);handG.worldToLocal(tmp);dots[1+i*4+j].position.copy(tmp)}});
  dots.forEach((d,i)=>{const k=clamp(a*30-i);d.visible=k>.01;d.scale.setScalar(Math.max(.01,k))});
  links.forEach(l=>{const [p,q]=l.p.map(n=>dots[n].position);l.position.copy(p).lerp(q,.5);l.scale.y=p.distanceTo(q);l.quaternion.setFromUnitVectors(Y,tmp.copy(q).sub(p).normalize());l.visible=a*30-Math.max(...l.p)>.5});
  over3.visible=a>.01}
 // viewfinder corners
 const fr=new T.Group(),fm=M.glow(0xf4f2ee,.75);for(const [x,y] of [[-1,1],[1,1],[-1,-1],[1,-1]]){fr.add(mesh(new T.PlaneGeometry(.26,.022),fm,x*(1.22-.12),y*1.72),mesh(new T.PlaneGeometry(.022,.26),fm,x*1.22,y*(1.72-.12)))}
 handG.add(fr);fr.position.set(.1,-.02,.1);
 // sound wave
 const N=58,wave=new T.InstancedMesh(new T.CapsuleGeometry(.5,1,4,8),M.glow(0xff5230),N);wave.frustumCulled=false;const waveG=group(glow(3.6,2.4,.3),wave);root.add(waveG);
 const mt=new T.Matrix4(),qi=new T.Quaternion();
 // speaker
 const spk=group(
  mesh(lathe([[.98,-.3],[1.02,-.05],[1.02,.12],[.95,.2],[.84,.17],[.8,.08],[.78,.08]]),M.chrome()),
  mesh(lathe([[.79,.09],[.72,.15],[.64,.1],[.6,.1]]),M.black()),
  mesh(lathe([[.98,-.3],[.6,-.55],[0,-.55]]),M.gun()));
 const cone=group(mesh(lathe([[.62,.1],[.5,.0],[.3,-.18],[.22,-.22]]),std(0x1b1b1f,.6,.42,{side:T.DoubleSide})),mesh(new T.SphereGeometry(.27,40,20,0,TAU,0,Math.PI/2),M.chrome(),0,-.2,0));cone.children[1].scale.y=.75;
 spk.children.forEach(c=>c.material.side=T.DoubleSide);
 for(let i=0;i<6;i++){const a=i/6*TAU;spk.add(mesh(new T.CylinderGeometry(.035,.035,.03,16),M.gun(),Math.cos(a)*.9,.195,Math.sin(a)*.9))}
 spk.add(cone);const spkG=group(spk);spk.rotation.x=Math.PI/2;root.add(spkG);
 // typed letters
 const keys=new T.Group(),letters=['A','L','I'].map((ch,i)=>{const m=M.gun(),k=mesh(slab(.72,.72,.3,.14,.05),m),t=label(ch,.52,{font:'title'});t.material.depthTest=true;t.position.set(0,0,.2);t.renderOrder=6;
  const g=group(k,t);g.position.x=(i-1)*.86;g.m=m;keys.add(g);return g});root.add(keys);
 const said=label('“I love you”',.42,{font:'sans'}),typed=label('Typed: ALI',.27,{color:'#cfcdd0'}),sees=label('21 points tracked',.25,{color:'#cfcdd0'});root.add(said,typed,sees);
 let L={};
 return {root,key:.35,size:[7.9,4.3],narrow:[4.7,4.7],dur:[4.6,5,6.6],
  layout(n){L=n?{hx:-.95,hy:.1,hs:1,x0:.15,x1:1.35,wy:-1.45,sx:1.45,sy:-1.35,ss:.62,tx:.62,ty:2.02}:{hx:-2.45,hy:.12,hs:1.08,x0:-.95,x1:1.5,wy:0,sx:2.5,sy:0,ss:.98,tx:.45,ty:1.5};
   if(n){L.x0=-.35;L.x1=.95}
   handG.position.set(L.hx,L.hy,0);side.target.position.set(L.hx,L.hy,0);side.position.set(L.hx+3.4,L.hy+4,4.2);handG.scale.setScalar(L.hs);said.position.set(L.tx,L.ty,.5);sees.position.set(n?1.25:.35,n?.75:.75,.3);typed.position.set(n?1.05:1.75,n?-.35:1.05,.5)},
  update({step,u,clock,k,val,snap}){
   const spell=['A','L','I'][Math.min(2,Math.floor(Math.max(0,u-.7)/1.9))];
   pose(step===0?(u<1.6?'open':'ily'):step===1?'ily':spell,snap?1:k(6.5));
   handG.rotation.y=.16*Math.sin(clock*.6)+(step===2?.05:.1);handG.rotation.z=.03*Math.sin(clock*.8);
   track(val('track',step===0?clamp((u-.3)/1.6):1,20));
   show(sees,val('sees',step===0&&u>1.9?1:0));
   const talk=val('talk',step===1?1:0),back=val('back',step===2?1:0);
   const reach=step===1?clamp((u-.2)/1.1):step===2?clamp((u-.3)/.9):0,rr=val('reach',reach,14);
   for(let i=0;i<N;i++){const f=i/(N-1),env=Math.exp(-(((f-.5)/.3)**2))*.9+.12,dir=step===2?1:-1;
    const a=(.3+.7*Math.abs(Math.sin(i*1.7)*Math.sin(i*.63+1)))*env*(.55+.45*Math.sin(clock*7+dir*i*.42));
    const on=rr<.02?0:step===2?smooth(1-rr-.04,1-rr+.04,f):1-smooth(rr-.04,rr+.04,f);
    const h=Math.max(.012,Math.abs(a)*(step===2?.62:1.05)*on*(L.x1-L.x0>2?1:.6)),w=(L.x1-L.x0)/N*.5;
    mt.compose(V(mix(L.x0,L.x1-(step===2?(L.ss<.9?.55:.85):0),f),L.wy,0),qi,V(w,h,w));if(on<.02)mt.makeScale(0,0,0);wave.setMatrixAt(i,mt)}
   wave.instanceMatrix.needsUpdate=true;waveG.children[0].position.set((L.x0+L.x1)/2,L.wy,-.2);waveG.children[0].scale.x=(L.x1-L.x0)*1.5;show(waveG.children[0],(talk+back*.6)*.3*rr);
   const s=val('spk',step===2?0:1);spkG.visible=s>.02;spkG.scale.setScalar(L.ss*Math.max(.01,s));spkG.position.set(L.sx+(1-s)*1.2,L.sy,0);spkG.rotation.set(.05,-.55,0);
   cone.position.y=talk*.05*Math.sin(clock*38)*(rr>.9?1:0);
   show(said,val('said',step===1&&u>1.1?1:0));said.position.y=L.ty+(1-val('said2',step===1&&u>1.1?1:0))*-.2;
   const kk=val('keys',step===2?1:0);keys.visible=kk>.02;keys.scale.setScalar(Math.max(.01,kk)*(L.ss<.9?.62:.98));keys.position.set(L.sx-(L.ss<.9?.35:.45),L.sy,0);keys.rotation.y=-.3;
   show(typed,kk);
   letters.forEach((g,i)=>{const on=val('l'+i,step===2&&u>.7&&'ALI'[i]===spell?1:0,9);g.position.z=on*.28;g.m.color.set(0x34343a).lerp(new T.Color(HOT),on);g.m.emissive.set(0xff2606);g.m.emissiveIntensity=on*.5;g.m.metalness=mix(.9,.1,on)});
  }};
}
/* ---------- a padlock, used by two scenes ---------- */
function padlock(){
 const body=mesh(slab(1.15,1.0,.5,.16,.07),std(0xff3c1c,.05,.16,{emissive:0x8a1604,emissiveIntensity:.7,transparent:true,opacity:.95}),0,-.35,0);
 const leg=(x,l,y)=>mesh(new T.CylinderGeometry(.085,.085,l,24),M.chrome(),x,y,0),arch=mesh(new T.TorusGeometry(.33,.085,20,48,Math.PI),M.chrome(),0,.5,0);
 const sh=group(arch,leg(-.33,.5,.27),leg(.33,.3,.36));
 const hole=group(mesh(new T.CylinderGeometry(.095,.095,.03,24),M.black()),mesh(slab(.085,.24,.03,.02,.004),M.black(),0,-.13,0));hole.children[0].rotation.x=Math.PI/2;hole.position.set(0,-.3,.255);
 const g=group(body,sh,hole);g.lock=o=>{sh.position.y=o*.24;sh.rotation.y=o*.55;sh.position.x=o*-.05};return g;
}
const canvasTex=(w,h,paint)=>{const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};

/* ---------- 2. PrivyMed ---------- */
function privymed(){
 const root=new T.Group(),W=2.75,H=3.5,PW=1024,PH=Math.round(PW*H/W);
 // the note, and where each personal detail sits on it
 const found=[];
 const tex=canvasTex(PW,PH,(g,w,h)=>{
  g.fillStyle='#e6e1d8';g.fillRect(0,0,w,h);
  g.fillStyle='#d8341a';g.fillRect(86,84,20,68);g.fillRect(62,108,68,20);
  g.fillStyle='#1b1a1c';g.font='700 58px "DM Sans",Arial';g.fillText('Discharge note',165,122);g.fillStyle='#6d6a6c';g.font='500 34px "IBM Plex Mono",monospace';g.fillText('Synthetic patient',167,172);
  g.fillStyle='#b9b3a9';g.fillRect(62,222,w-124,3);
  const F='500 47px "DM Sans",Arial';let y=300;
  const line=(parts)=>{let x=62;g.font=F;for(const [t,tag] of parts){g.fillStyle=tag?'#141315':'#514e51';const tw=g.measureText(t).width;g.fillText(t,x,y);if(tag)found.push({tag,x:x-4,y:y-45,w:tw+10,h:62});x+=tw}y+=84};
  line([['Patient: '],['Sam Carter','Name']]);line([['Born: '],['14 March 1968','Birth date']]);line([['Phone: '],['555 0142','Phone']]);line([['Address: '],['12 Canal Road','Address']]);line([['Record: '],['MRN 004217','Record no.']]);
  y+=34;g.fillStyle='#b9b3a9';g.fillRect(62,y-72,w-124,3);
  line([['Seen for chest pain. ECG normal,']]);line([['blood pressure stable. Advised']]);line([['rest and a follow-up in a week.']]);line([['His daughter '],['Nora','missed'],[' drove him']]);line([['home.']]);
 });
 const pm=()=>new T.MeshStandardMaterial({map:tex,roughness:.82,metalness:0,envMapIntensity:.55});
 const toX=x=>x/PW*W-W/2,toY=y=>H/2-y/PH*H;
 function sheet(){
  const g=new T.Group(),back=mesh(slab(W+.16,H+.2,.07,.06,.02),M.gun(),0,0,-.07),page=mesh(new T.PlaneGeometry(W,H),pm(),0,0,.005);g.add(back,page);
  g.scan=group(mesh(new T.PlaneGeometry(W+.3,.045),M.glow(0xff5a38)),glow(W+1,.7,.5));g.scan.children[1].material.depthTest=false;g.scan.position.z=.07;g.add(g.scan);
  g.bars=found.map(f=>{const w=f.w/PW*W,h=f.h/PH*H,b=mesh(slab(w+.01,h,.07,.025,.012),M.black(),toX(f.x+f.w/2),toY(f.y+f.h/2),.06);b.visible=false;g.add(b);return b});return g}
 const soft=o=>{o.material.depthTest=false;return o};
 const main=sheet(),copies=[0,1,3,4].map(()=>sheet());copies.forEach(c=>root.add(c));root.add(main);
 const clip=group(mesh(slab(.95,.3,.12,.06,.03),M.chrome()),mesh(new T.TorusGeometry(.17,.045,16,40),M.chrome(),0,.26,0));clip.position.set(0,H/2+.03,.06);main.add(clip);
 // red blocks that lift off the page
 const lift=found.map(f=>{const w=f.w/PW*W,h=f.h/PH*H,b=mesh(slab(w+.02,h,.05,.025,.01),std(HOT,.1,.25,{emissive:0xff2a08,emissiveIntensity:.6,transparent:true,opacity:.5}),toX(f.x+f.w/2),toY(f.y+f.h/2),.1);main.add(b);
  const t=label(f.tag==='missed'?'Name in a sentence':f.tag,.25,{color:'#ff9a82',align:'left'}),ln=mesh(new T.PlaneGeometry(1,.012),M.glow(0xff6a4d));main.add(ln);b.ln=ln;b.t=t;main.add(t);b.x0=b.position.x+w/2+.05;return b});
 const mi=found.findIndex(f=>f.tag==='missed'),ring=soft(glow(1.7,1,.8));
 const names=['Rules','Presidio','Transformer','Local LLM','Hybrid'].map(n=>{const t=label(n,.24);root.add(t);return t});
 const lock=padlock();root.add(lock);const miss=label('Every name removed',.29,{bg:'#ff4828',color:'#0b0606'});root.add(miss);
 let n=false;
 return {root,size:[7.6,4.6],narrow:[4.5,5],dur:[4.6,5.6,6.6],layout(v){n=v},
  update({step,u,clock,val}){
   const sp=val('spread',step===1?1:0,4.5),lo=val('lock',step===2?1:0);
   const hx=n?val('hx',step===0?-.98:step===2?-.25:0,4):val('hx',step===0?-.8:-1.25*lo,4);
   const slot=i=>n?[(i%3-1)*1.5+(i>2?.75:0),i>2?-1.35:1.05,0]:[(i-2)*1.52,.2,Math.abs(i-2)*.1];
   const small=n?.42:.435;
   const put=(g,i,isMain)=>{const s=slot(i),b=isMain?[hx,n?.05:-.05,0]:[hx,-.05,-.2-i*.02];g.position.set(mix(b[0],s[0],sp),mix(b[1],s[1],sp),mix(b[2],s[2],sp));g.scale.setScalar(mix(isMain?1:.96,small,sp)*(n?val('ns',step===0?.84:1.02,4):1.08));
    g.rotation.set(mix(-.3,-.12,sp),mix(.42,(2-i)*.07,sp)+.05*Math.sin(clock*.6),mix(.05,0,sp))};
   put(main,2,true);copies.forEach((c,q)=>{put(c,q<2?q:q+1);c.visible=sp>.03});
   names.forEach((t,i)=>{const s=slot(i);t.position.set(s[0],s[1]-(n?.98:1.18),s[2]+.3);show(t,smooth(.75,1,sp));if(n)t.scale.y=.2,t.scale.x=t.scale.x});
   clip.visible=sp<.6;
   // scanning the five copies
   [main,...copies].forEach((g,q)=>{const i=q===0?2:q<3?q-1:q,p=step===1?clamp((u-1.1-i*.18)/2.6):step===2?1:0;
    g.scan.visible=step===1&&p>0&&p<1;g.scan.position.y=mix(H/2,-H/2,p);
    g.bars.forEach((b,j)=>{const cy=b.position.y,on=q===0&&step===2?(j===mi?smooth(2.3,2.75,u):smooth(.35+j*.16,.75+j*.16,u)):step===1&&p>0&&mix(H/2,-H/2,p)<cy?1:0;
     b.visible=on>0;b.position.z=mix(1.3,.045,on)})});
   lift.forEach((b,j)=>{const up=step===0?smooth(.5+j*.28,1.1+j*.28,u):0,a=val('up'+j,step===2&&j===mi&&u>1.3&&u<2.6?1:up,9);b.visible=a>.02;b.position.z=.015+a*.03;b.material.opacity=.2+a*.3;
    const xe=W/2+.22,o=step===0?a:0;b.t.position.set(xe+.08,b.position.y,.1);show(b.t,o);b.ln.scale.x=(xe-b.x0)*Math.max(.01,o);b.ln.position.set(b.x0+(xe-b.x0)*o/2,b.position.y,.09);show(b.ln,o*.7)});
   show(ring,val('ring',step===2&&u>1.3&&u<2.5?.6:0,8));const m=val('miss',step===2&&u>3.2?1:0);
   show(miss,m);miss.position.set(n?0:2.35,n?-2.12:-1.62,.9);
   lock.visible=lo>.02;lock.position.set(n?1.5:2.55,n?-.15:.35,.7);lock.scale.setScalar(Math.max(.01,lo)*(n?.72:1.12));lock.rotation.set(.08,-.38+.08*Math.sin(clock*.7),0);
   lock.lock(val('open',step===2&&u>2.9?0:1,14));
  }};
}

/* ---------- 3. TurbineWatch ---------- */
function turbine(){
 const root=new T.Group(),R0=.66,R1=1.78,NB=22;
 // one twisted blade, swept along its length
 const blade=(()=>{const nv=14,nu=18,p=[],ix=[];
  for(let j=0;j<=nv;j++){const v=j/nv,r=mix(R0,R1,v),c=mix(.34,.56,v),tw=mix(.5,1.08,v),sw=.12*v*v;
   for(let i=0;i<nu;i++){const a=i/nu*TAU,x=Math.cos(a)*c/2,t=Math.sin(a)*mix(.05,.022,v)*(1-.45*Math.cos(a))+.075*(1-(2*x/c)**2)*(.6+.4*v);
    p.push(x*Math.cos(tw)-t*Math.sin(tw)+sw,r,x*Math.sin(tw)+t*Math.cos(tw))}}
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*nu+i,b=j*nu+(i+1)%nu;ix.push(a,a+nu,b,b,a+nu,b+nu)}
  for(let i=1;i<nu-1;i++)ix.push(nv*nu,nv*nu+i+1,nv*nu+i);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return g})();
 const bm=M.steel();bm.side=T.DoubleSide;const hotM=std(0x8b8b93,1,.3,{emissive:0xff2606,emissiveIntensity:0,side:T.DoubleSide});
 const rotor=new T.Group(),ins=new T.InstancedMesh(blade,bm,NB-1),m4=new T.Matrix4();
 for(let i=1;i<NB;i++)ins.setMatrixAt(i-1,m4.makeRotationZ(i/NB*TAU));const bad=mesh(blade,hotM);rotor.add(ins,bad);
 const turn=(pts,m)=>{const o=mesh(lathe(pts,96),m);o.rotation.x=Math.PI/2;return o};
 rotor.add(turn([[0,.66],[.1,.64],[.24,.52],[.36,.32],[.42,.18]],M.chrome()),turn([[.42,.18],[.46,.2],[.5,.2],[.66,.17],[.7,.1],[.7,-.3],[0,-.3]],M.steel()));
 for(let i=0;i<11;i++){const a=i/11*TAU,b=mesh(new T.CylinderGeometry(.03,.03,.05,6),M.chrome(),Math.cos(a)*.575,Math.sin(a)*.575,.2);b.rotation.x=Math.PI/2;rotor.add(b)}
 const behind=new T.InstancedMesh(blade,M.gun(),NB+4);behind.material.side=T.DoubleSide;for(let i=0;i<NB+4;i++)behind.setMatrixAt(i,m4.makeRotationZ(i/(NB+4)*TAU));behind.position.z=-.75;behind.scale.set(.93,.93,1);
 const ringC=turn([[1.86,.28],[1.93,.32],[2,.28],[2.02,-.2],[1.98,-1.1],[1.9,-1.1]],M.gun());ringC.material.side=T.DoubleSide;ringC.material.color.set(0x25252a);
 const lip=mesh(new T.TorusGeometry(1.93,.045,16,120),M.chrome(),0,0,.3);
 const shaft=turn([[.45,-.3],[.45,-1.6],[0,-1.6]],M.gun()),tg=group(rotor,behind,ringC,lip,shaft);root.add(tg);
 const heat=glow(1.7,1.7,0);bad.add(heat);heat.position.set(.1,1.3,.3);
 // signals
 const lines=[0,1,2].map(()=>{const l=ribbon(170,.034);root.add(l);return l}),tags=['Sensor A','Sensor B','Sensor C'].map(t=>{const l=label(t,.2,{color:'#aeacb0',align:'left'});root.add(l);return l});
 const hist=[ribbon(170,.036),ribbon(170,.036)];hist.forEach(h=>root.add(h));
 const pole=(c,h)=>mesh(new T.PlaneGeometry(.022,h),M.glow(c));
 const w1=pole(0xff4828,1.25),f1=pole(0xf4f2ee,1.25),f2=pole(0xf4f2ee,1.25),span=mesh(new T.PlaneGeometry(1,1),M.glow(0xff4828,.16));root.add(w1,f1,f2,span);
 const lw=label('Early warning',.23,{color:'#ff6a4d'}),lf=label('Failure',.23),lf2=label('Failure',.23),ln=label('No warning',.23,{color:'#aeacb0',align:'left'}),ls=label('Early warning',.25,{bg:'#ff4828',color:'#0b0606'});root.add(lw,lf,lf2,ln,ls);
 const tip=glow(.5,.5,.9);root.add(tip);
 let L={};
 return {root,size:[8.5,4.6],narrow:[4.7,5.5],dur:[4.4,5.2,6.8],
  layout(n){L=n?{tx:-.3,ty:1.3,ts:.74,x0:-2.05,x1:2.05,y:[-.95,-1.62,-2.29],h:[-1.3,-2.4],gap:.62}:{tx:-2.1,ty:0,ts:1,x0:.5,x1:3.75,y:[1.1,0,-1.1],h:[.5,-1.2],gap:1};
   tg.position.set(L.tx,L.ty,0);tg.scale.setScalar(L.ts);tg.rotation.set(.12,.62,0)},
  update({step,u,clock,dt,val,snap}){
   const drift=val('drift',step===1?smooth(1,3.6,u):step===2?.85:0,6),three=val('three',step===2?1:0);
   rotor.rotation.z=snap?-.35:rotor.rotation.z-dt*mix(1.15,.32,drift);behind.rotation.z=-rotor.rotation.z*.7;
   if(!snap&&step===1&&drift>.5){}
   hotM.color.set(0x8b8b93).lerp(new T.Color(0xff3a18),drift);hotM.metalness=mix(1,.25,drift);hotM.emissiveIntensity=drift*(.75+.15*Math.sin(clock*6));heat.material.opacity=drift*.4;
   const w=L.x1-L.x0;let end;
   lines.forEach((l,i)=>{const a=1-three,amp=.15*L.gap+.03;
    const e=l.draw(f=>{const x=L.x0+f*w,p=f*2.6+clock*.55,rise=i===1?drift*Math.pow(f,3.2)*(.78*L.gap):0;return [x,L.y[i]+wob(p,i*4)*amp*(1+rise*1.2)+rise,i===1?smooth(.25,.8,f)*drift*1.4:0]},step===0?clamp(u/1.3):1,a);if(i===1)end=e;
    tags[i].position.set(L.x0,L.y[i]+.36*L.gap+.04,0);show(tags[i],a*.95)});
   tip.position.set(end[0],end[1],.05);tip.material.opacity=drift*(1-three)*.9;tip.visible=drift*(1-three)>.02;
   ls.position.set(L.x1-.72,L.y[1]-.4*L.gap,.3);show(ls,val('ls',step===1&&drift>.72?1:0));
   // two past failures, side by side
   const g1=step===2?clamp((u-.3)/1.8):0,g2=step===2?clamp((u-2.5)/1.8):0,H=[.72,.72].map(v=>v*L.gap),W=.5,Fq=.86,on=x=>smooth(x-.01,x+.01,1);
   hist[0].draw(f=>[L.x0+f*w,L.h[0]+wob(f*3,2)*.07+Math.pow(smooth(.42,Fq,f),1.6)*H[0]+(f>Fq?-(f-Fq)*4:0),smooth(.42,.6,f)*1.3],g1,three);
   hist[1].draw(f=>[L.x0+f*w,L.h[1]+wob(f*3,9)*.07+smooth(.845,Fq,f)*H[1]+(f>Fq?-(f-Fq)*4:0),0],g2,three);
   const px=q=>L.x0+q*w,ph=L.gap*1.15,at=(o,q,y,a)=>{o.position.set(px(q),y+ph*.3,-.02);o.scale.y=ph/1.25;show(o,a)};
   const a1=val('a1',g1>W?1:0,9),a2=val('a2',g1>Fq?1:0,9),a3=val('a3',g2>Fq?1:0,9);
   at(w1,W,L.h[0],a1*three);at(f1,Fq,L.h[0],a2*three*.8);at(f2,Fq,L.h[1],a3*three*.8);
   span.position.set((px(W)+px(Fq))/2,L.h[0]+ph*.3,-.05);span.scale.set((Fq-W)*w,ph,1);show(span,a2*three*.16);
   const ly=ph*.8+.13;lw.position.set(px(W),L.h[0]+ly,.1);lf.position.set(px(Fq),L.h[0]+ly,.1);lf2.position.set(px(Fq),L.h[1]+ly,.1);ln.position.set(px(.02),L.h[1]+ly*.62,.1);
   show(lw,a1*three);show(lf,a2*three);show(lf2,a3*three);show(ln,a3*three);
  }};
}

/* ---------- 4. FetalGuard AI ---------- */
function fetalguard(){
 const root=new T.Group();
 // an anatomical heart, blended from simple volumes
 const el=(c,r)=>(x,y,z)=>{const a=(x-c[0])/r[0],b=(y-c[1])/r[1],d=(z-c[2])/r[2],k=Math.hypot(a,b,d);return (k-1)*Math.min(...r)};
 const lv=capsule([.12,.12,0],[.34,-.92,.1],.56,.17),rv=capsule([-.2,.1,.2],[.12,-.66,.22],.46,.2),la=el([.34,.52,-.16],[.36,.3,.34]),ra=el([-.5,.42,.02],[.3,.38,.33]);
 const tube=(pts,r)=>{const c=pts.slice(1).map((p,i)=>capsule(pts[i],p,r,r));return (x,y,z)=>{let d=9;for(const f of c)d=smin(d,f(x,y,z),.05);return d}};
 const arc=[];for(let i=0;i<=9;i++){const a=Math.PI*(1-i/9*.98);arc.push([.16+Math.cos(a)*.33,1.02+Math.sin(a)*.3,-.05-i*.03])}
 const ao=tube([[-.05,.35,.02],...arc,[.5,.7,-.32]],.15),pul=tube([[-.12,.35,.3],[.02,.78,.22],[.26,.95,.05],[.62,.98,-.05]],.145),svc=tube([[-.5,.5,-.02],[-.46,1.25,-.04]],.12);
 const br=[tube([[.02,1.28,-.09],[-.04,1.62,-.1]],.07),tube([[.2,1.32,-.14],[.22,1.66,-.15]],.062),tube([[.36,1.26,-.18],[.46,1.58,-.2]],.06)];
 const seg=(ax,ay,bx,by)=>(x,y)=>{const dx=bx-ax,dy=by-ay,h=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy));return Math.hypot(x-ax-dx*h,y-ay-dy*h)};
 const vein=[seg(-.14,.3,.0,-.1),seg(0,-.1,.16,-.5),seg(.16,-.5,.27,-.95)],twig=[seg(0,-.1,.34,-.28),seg(.34,-.28,.5,-.52),seg(-.06,.08,-.36,-.2),seg(.16,-.5,.4,-.72)];
 const sdf=(x,y,z)=>{let d=smin(lv(x,y,z),rv(x,y,z),.22);d=smin(d,la(x,y,z),.14);d=smin(d,ra(x,y,z),.14);d=smin(d,pul(x,y,z),.09);d=smin(d,ao(x,y,z),.07);d=smin(d,svc(x,y,z),.08);for(const b of br)d=smin(d,b(x,y,z),.06);
  if(z>0&&y<.35){const a=Math.min(...vein.map(f=>f(x,y))),b=Math.min(...twig.map(f=>f(x,y)));d-=.04*Math.exp(-((a/.06)**2))+.024*Math.exp(-((b/.05)**2))}return d};
 const hm=new T.MeshPhysicalMaterial({color:0xd8301a,roughness:.34,metalness:.05,clearcoat:.8,clearcoatRoughness:.25,emissive:0x5a0a02,emissiveIntensity:.7});
 // the unborn baby: grey glass around a small beating heart. The mesh is in babymesh.js
 const BB=BABYMESH,dec=(t,A)=>new A(Uint8Array.from(atob(t),c=>c.charCodeAt(0)).buffer),pt=t=>{const q=dec(t,Uint16Array),o=new Float32Array(q.length);for(let i=0;i<q.length;i++)o[i]=q[i]/65535*BB.size[i%3]+BB.lo[i%3];return o};
 const fine=refine(dec(BB.quads,Uint16Array),[pt(BB.pos),pt(BB.kick)]),bi=new T.BufferAttribute(fine.index,1),bg=new T.BufferGeometry(),kg=new T.BufferGeometry();
 bg.setAttribute('position',new T.BufferAttribute(fine.sets[0],3));bg.setIndex(bi);bg.computeVertexNormals();
 kg.setAttribute('position',new T.BufferAttribute(fine.sets[1],3));kg.setIndex(bi);kg.computeVertexNormals();bg.setAttribute('kick',kg.attributes.position);bg.setAttribute('kickN',kg.attributes.normal);
 const uk={value:0},ub={value:0},uh={value:V(...BB.heart)},uo={value:1},vs=`attribute vec3 kick,kickN;uniform float uk;varying vec3 vN,vV,vP;
  void main(){vec3 p=mix(position,kick,uk);vP=p;vec4 m=modelViewMatrix*vec4(p,1.);vN=normalMatrix*mix(normal,kickN,uk);vV=-m.xyz;gl_Position=projectionMatrix*m;}`;
 // first pass fills depth only, so just the outer skin shows and never the inside of the mesh
 const pre=new T.Mesh(bg,new T.ShaderMaterial({vertexShader:vs,fragmentShader:'void main(){gl_FragColor=vec4(0.);}',uniforms:{uk},colorWrite:false,transparent:true}));pre.renderOrder=2;
 const glass=new T.Mesh(bg,new T.ShaderMaterial({vertexShader:vs,uniforms:{uk,ub,uh,uo},transparent:true,depthWrite:false,fragmentShader:`uniform float ub,uo;uniform vec3 uh;varying vec3 vN,vV,vP;
  void main(){vec3 n=normalize(vN),v=normalize(vV);float f=1.-clamp(dot(n,v),0.,1.);
   vec3 l=normalize(vec3(.55,.8,.6)),h=normalize(l+v);float d=max(dot(n,l),0.),sp=pow(max(dot(n,h),0.),46.),sp2=pow(max(dot(n,normalize(vec3(-.8,.3,.5)+v)),0.),30.);
   vec3 c=mix(vec3(.30,.31,.34),vec3(.86,.88,.93),pow(f,1.7))*(.55+.6*d)+sp*.85+sp2*.25;
   float a=.17+.13*d+.72*pow(f,1.9)+sp*.6;
   // red rim from the left, and the heartbeat glowing through the chest
   c+=vec3(1.,.2,.08)*pow(f,2.4)*max(-n.x,0.)*.75;
   float r2=dot(vP-uh,vP-uh),near=exp(-r2*3.2);a*=1.-.62*near*(1.-f);
   float g=exp(-r2*1.7)*(.34+.6*ub);c=mix(c,vec3(1.,.16,.07),clamp(g,0.,.8));a+=g*.16;
   gl_FragColor=vec4(c,clamp(a,0.,.96)*uo);
   #include <colorspace_fragment>
  }`}));glass.renderOrder=3;pre.frustumCulled=glass.frustumCulled=false;
 const heart=mesh(wrap(sdf,[-1.05,-1.25,-.75],[1.0,1.85,.95],.05),hm),chest=group(heart);chest.position.set(...BB.heart).addScaledVector(V(...BB.front),.12).addScaledVector(V(...BB.up),-.1);uh.value.copy(chest.position);
 {const y=V(...BB.up),z=V(...BB.front),x=new T.Vector3().crossVectors(y,z);chest.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))}
 // umbilical cord: two vessels twisted together, drifting away from the belly
 const nv=V(...BB.navel),no=V(...BB.navelOut),path=new T.CatmullRomCurve3([nv.clone().addScaledVector(no,-.08),nv.clone().addScaledVector(no,.28).add(V(.1,-.12,0)),nv.clone().add(V(.4,-.6,.3)),V(.6,-2.25,-.6),V(.5,-2.6,-1.35),V(.2,-2.62,-2.2),V(-.1,-2.3,-3.1),V(-.3,-2.35,-4)]);
 const strand=(o,rr)=>{const p=[];for(let i=0;i<=160;i++){const t=i/160,c=path.getPoint(t),a=t*46+o,w=.042*smooth(0,.05,t);p.push(c.add(V(Math.cos(a)*w,Math.sin(a)*w,Math.sin(a+.8)*w)))}return new T.TubeGeometry(new T.CatmullRomCurve3(p),420,rr,10)};
 const cm=new T.MeshPhysicalMaterial({color:0x8d8f98,roughness:.3,clearcoat:.5,transparent:true,opacity:.62,depthWrite:false}),cord=group(mesh(strand(0,.05),cm),mesh(strand(Math.PI,.038),cm));cord.children.forEach(c=>c.renderOrder=1);
 cm.onBeforeCompile=q=>{q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nvarying float vL;').replace('#include <begin_vertex>','#include <begin_vertex>\nvL=uv.x;');
  q.fragmentShader=q.fragmentShader.replace('#include <common>','#include <common>\nvarying float vL;').replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.a*=1.-smoothstep(.34,.58,vL);')};
 const lie=group(pre,glass,chest,cord);lie.rotation.x=-.5;const body=group(lie),hg=group(body);root.add(hg);const hh=glow(4.6,4.6,.22);hh.position.z=-1.6;hg.add(hh);
 // chart paper
 const paper=(()=>{const p=[];for(let i=0;i<=16;i++)p.push(i/16-.5,-.5,0,i/16-.5,.5,0);for(let j=0;j<=8;j++)p.push(-.5,j/8-.5,0,.5,j/8-.5,0);const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));return new T.LineSegments(g,new T.LineBasicMaterial({color:0xff6a4d,transparent:true,opacity:.16,toneMapped:false}))})();root.add(paper);
 const line=ribbon(260,.038);root.add(line);const pen=glow(.55,.55,.9);root.add(pen);
 const cap=label('Heart rate over time',.23,{color:'#cfcdd0',align:'left'}),ex=label('Example values',.2,{color:'#aeacb0'});root.add(cap,ex);
 const br4=new T.Group(),bm=M.glow(0xff5a38,1);for(const [x,y] of [[-1,1],[1,1],[-1,-1],[1,-1]])br4.add(mesh(new T.PlaneGeometry(.2,.028),bm,x*.42,y*.62),mesh(new T.PlaneGeometry(.028,.2),bm,x*.51,y*.53));root.add(br4);
 // four models: glass tubes that fill
 const lev=[.64,.82,.71,.9];
 const tubes=lev.map((v,i)=>{const glass=mesh(new T.CylinderGeometry(.3,.3,2.1,48,1,true),new T.MeshPhysicalMaterial({color:0xffffff,roughness:.06,metalness:0,transparent:true,opacity:.13,side:T.DoubleSide,envMapIntensity:2.2,depthWrite:false})),fill=mesh(new T.CylinderGeometry(.24,.24,1,40),M.hot(.22));
  const g=group(fill,glass,mesh(new T.CylinderGeometry(.36,.36,.12,48),M.chrome(),0,-1.1,0),mesh(new T.CylinderGeometry(.33,.33,.07,48),M.chrome(),0,1.08,0));
  for(let k=1;k<5;k++)g.add(mesh(new T.TorusGeometry(.303,.006,6,48),M.glow(0xffffff,.35),0,-1.05+k*.42,0));for(let k=4;k<8;k++)g.children[k].rotation.x=Math.PI/2;
  const t=label('Model '+(i+1),.23);t.position.set(0,-1.42,.3);g.add(t);g.fill=fill;g.t=t;root.add(g);return g});
 // SHAP bars
 const feats=[['Variability',1.25],['Decelerations',.95],['Baseline rate',-.6],['Accelerations',-.95],['Contractions',.4]];
 const bars=feats.map(([n,v])=>{const b=mesh(slab(1,.3,.3,.05,.03),v>0?M.hot(.22):std(0xd5d3d6,.55,.28)),t=label(n,.23,{align:'right'});root.add(b,t);return{b,t,v}});
 const axis=mesh(new T.PlaneGeometry(.02,3),M.glow(0xf4f2ee,.5));root.add(axis);const up=label('Raises risk',.21,{color:'#ff7a5f',align:'left'}),dn=label('Lowers risk',.21,{color:'#d5d3d6',align:'right'});root.add(up,dn);
 let L={},n=false;
 const beat=t=>{const p=t%.43/.43;   // about 140 beats a minute, normal before birth
 return Math.exp(-(((p-.12)/.07)**2))+.45*Math.exp(-(((p-.36)/.08)**2))};
 return {root,spin:.6,size:[8,4.5],narrow:[4.7,5.8],dur:[4.8,5,6.2],layout(v){n=v;L=v?{hx:-.1,hy:1.32,hs:.64,x0:-2.15,x1:2.15,y:-1.5}:{hx:-2.5,hy:.0,hs:.9,x0:-.75,x1:3.75,y:.05}},
  update({step,u,clock,val,snap}){
   const s1=val('s1',step===1?1:0),s2=val('s2',step===2?1:0),b=snap?.3:beat(clock);
   const dock=Math.max(s1,s2);
   hg.position.set(L.hx,L.hy+(n?dock*.12:0)+.05*Math.sin(clock*.55),0);hg.scale.setScalar(L.hs*(n?mix(1,.88,dock):1));body.rotation.set(0,1.18+.1*Math.sin(clock*.4),.03*Math.sin(clock*.5));
   const q=clock%6.5;uk.value=snap?0:.12+.1*Math.sin(clock*.9)+.75*smooth(3.2,3.7,q)*(1-smooth(4,5.2,q));ub.value=b;heart.scale.setScalar(.36*(1+b*.09));hh.material.opacity=.18+b*.16;hm.emissiveIntensity=1.1+b*1.3;
   const a=1-dock,w=L.x1-L.x0,x0=L.x0,p=step===0?clamp(u/2.4):1;
   const sig=(f)=>{const q=f*3.4+(step===0?0:0);let y=wob(q*2.1,3)*.13+wob(q*.8,1)*.1;y+=.42*Math.exp(-(((f-.3)/.06)**2))+.32*Math.exp(-(((f-.86)/.045)**2))-.62*Math.exp(-(((f-.62)/.055)**2));return y};
   const e=line.draw(f=>[x0+f*w,L.y+sig(f)*(n?.85:1.1),smooth(.5,.56,f)*(1-smooth(.68,.74,f))*1.3],p,a);
   pen.position.set(e[0],e[1],.05);pen.visible=a>.5&&p<1&&p>0;
   paper.position.set((L.x0+L.x1)/2,L.y,-.15);paper.scale.set(w,n?1.9:2.5,1);paper.material.opacity=.17*a;paper.visible=a>.02;
   br4.position.set(x0+.62*w,L.y-.2,.05);br4.scale.set(n?.95:1.15,n?.9:1.15,1);const k=val('br',step===0&&p>.8?1:0)*a;br4.visible=k>.02;bm.opacity=k;
   cap.position.set(L.x0,L.y+(n?1.12:1.5),0);show(cap,a);
   tubes.forEach((g,i)=>{const on=val('t'+i,step===1&&u>.25+i*.2?1:0,6),fl=val('f'+i,step===1&&u>1+i*.3?lev[i]:.02,2.6);g.visible=on>.02;g.scale.setScalar(Math.max(.01,on)*(n?.82:1.12));g.position.set(n?(i-1.5)*1.12:-.5+i*1.22,(n?-1.15:.12)-(1-on)*.5,0);
    g.fill.scale.y=Math.max(.01,fl*2);g.fill.position.y=-1.03+fl;show(g.t,on)});
   bars.forEach(({b,t,v},i)=>{const g=val('b'+i,step===2&&u>.4+i*.3?1:0,4.5),ax=n?.55:1.75,len=Math.abs(v)*(n?.95:1.35)*g,y=(n?-.35:1.15)-i*(n?.5:.56);b.visible=g>.02;b.scale.x=Math.max(.01,len);b.position.set(ax+Math.sign(v)*(len/2+.03),y,0);
    t.position.set(n?-1:.15,y,.3);t.center.x=n?.5:.8;show(t,s2);if(n)t.position.x=-1.62});
   const ax=n?.55:1.75;axis.position.set(ax,n?-1.35:.03,0);axis.scale.y=n?.78:1;show(axis,s2*.5);
   const ty=n?.02:1.7;up.position.set(ax+.12,ty,0);dn.position.set(ax-.12,ty,0);show(up,s2);show(dn,s2);
   ex.position.set(n?0:(step===2?1.75:1.42),n?-2.72:-1.95,0);show(ex,Math.max(s1,s2)*.95);
  }};
}

/* ---------- 5. Ajaia Docs ---------- */
function ajaia(){
 const root=new T.Group(),PW=3.05,PH=3.9,doc=new T.Group();root.add(doc);
 doc.add(mesh(slab(PW,PH,.09,.09,.02),M.paper()),mesh(slab(PW*.98,PH*.98,.05,.09,.015),std(0x8d8a86,0,.8),-.14,-.1,-.12));doc.children[1].rotation.z=.045;
 const rows=[[1.45,1.7,.17],[1.02,2.35],[.76,2.2],[.5,2.4],[.12,2.3],[-.14,2.05],[-.4,2.35],[-.78,2.2],[-1.04,2.4],[-1.3,1.3]].map(([y,w,h=.105],i)=>{const m=std(i?0x4c4a4e:0x18171a,.1,.6),b=mesh(slab(1,h,.07,.035,.012),m,0,y,.08);b.w=w;b.y0=y;doc.add(b);return b});
 const mark=(c)=>{const m=new T.MeshBasicMaterial({color:c,transparent:true,opacity:0,toneMapped:false}),b=mesh(new T.PlaneGeometry(1,1),m,0,0,.052);doc.add(b);return b};const h1=mark(0xff6a4d),h2=mark(0x8fb6d8);
 // pointer arrows with name tags
 const arrow=()=>{const s=new T.Shape();s.moveTo(0,0);s.lineTo(.16,-.62);s.lineTo(.3,-.38);s.lineTo(.58,-.4);s.closePath();const g=new T.ExtrudeGeometry(s,{depth:.1,bevelEnabled:true,bevelSize:.035,bevelThickness:.035,bevelSegments:4});return g};
 const ptr=(m,name,name2,bg,col)=>{const a=mesh(arrow(),m);a.rotation.set(-.15,-.25,.12);const t=label(name,.27,{bg,color:col,align:'left'});t.position.set(.42,-.72,.3);const g=group(a,t);g.t=t;const t2=label(name2,.27,{bg,color:col,align:'left'});t2.position.copy(t.position);g.add(t2);g.t2=t2;doc.add(g);return g};
 const ed=ptr(M.hot(.25),'You','Editor: can type','#ff4828','#0b0606'),vw=ptr(std(0xf0f0f4,.25,.3),'Teammate','Viewer: read only','#dcdade','#0b0606');
 const caret=mesh(new T.PlaneGeometry(.035,.2),M.glow(0xff4828));caret.position.z=.14;doc.add(caret);
 // incoming files
 const files=[0,1,2].map(i=>{const pg=mesh(slab(1.0,1.3,.07,.07,.015),i===1?M.hot(.15):M.paper()),g=group(pg);for(let k=0;k<5;k++)g.add(mesh(slab([.45,.7,.64,.7,.4][k],.05,.03,.02,.006),i===1?std(0x4a0d04,0,.6):std(0x55525a,0,.6),[-.125,0,-.03,0,-.15][k],.38-k*.17,.05));root.add(g);return g});
 const lock=padlock();doc.add(lock);
 // the two people
 const person=m=>{const ring=mesh(new T.TorusGeometry(.62,.05,18,72),m),disc=mesh(new T.CylinderGeometry(.6,.6,.08,64),M.gun()),head=mesh(new T.SphereGeometry(.2,36,24),m,0,.14,.1),body=mesh(new T.SphereGeometry(.37,40,20,0,TAU,0,Math.PI/2),m,0,-.4,.06);disc.rotation.x=Math.PI/2;body.scale.set(1,.85,.5);const g=group(disc,ring,head,body);root.add(g);return g};
 const pv=person(std(0xf0f0f4,.25,.3)),pe2=person(M.hot(.25));
 let n=false;
 return {root,size:[7.6,4.7],narrow:[4.7,5.2],dur:[4.6,6,6.6],layout(v){n=v},
  update({step,u,clock,val}){
   doc.position.set(n?val('nx',step===2?-.78:-.3,3):val('dx',step===0?.35:-.45,3),n?.1:0,0);doc.scale.setScalar(n?val('ns',step===2?.86:1,3):1.02);doc.rotation.set(-.24,-.38+.05*Math.sin(clock*.6),.05);
   files.forEach((f,i)=>{const go=step===0?smooth(.5+i*.55,1.6+i*.55,u):1,s=n?[-1.7+i*.15,1.6-i*1.5,1]:[-2.9+(i%2)*.4,1.4-i*1.35,.6];f.visible=step===0&&go<.995;
    f.position.set(mix(s[0],0,go),mix(s[1],.6-i*.6,go)+Math.sin(go*Math.PI)*.5,mix(s[2],.25,go)+Math.sin(go*Math.PI)*.8);f.rotation.set(-.1*(1-go),mix(.55,-.38,go),mix(.12-i*.1,.05,go));f.scale.setScalar(mix(n?.75:.95,.35,smooth(.7,1,go)))});
   const extra=step===1?smooth(3.1,4.8,u):step===2?1:0;
   rows.forEach((b,i)=>{let w=step===0?b.w*smooth(1.3+i*.17,1.9+i*.17,u):b.w;if(i===9)w=mix(w,2.25,step===2?mix(.55,1,smooth(.6,2.4,u)):extra*.55);b.visible=w>.02;const q=val('r'+i,Math.max(.01,w),16);b.scale.x=q;b.position.x=-PW/2+.32+q/2});
   const hl=(m,row,a,p,x=0)=>{const r=rows[row],w=r.w*p;m.position.set(-PW/2+.32+x+w/2-.0,r.y0,.052);m.scale.set(Math.max(.01,w+.12),.235,1);m.material.opacity=a};
   const s1=step===1?smooth(.7,1.7,u):0,s2=step===1?smooth(1.5,2.6,u):0;hl(h1,3,val('h1',step===1?.55:0),s1);hl(h2,6,val('h2',step===1?.75:0),s2);
   // where each pointer goes
   const L=-PW/2+.32,E=step===1?(u<2.9?[L+rows[3].w*s1,.46]:[L+rows[9].scale.x,-1.32]):[L+rows[9].scale.x,-1.32],
    hit=step===2?Math.max(0,Math.sin(clamp((u-1)/4.6)*Math.PI*3)):0,Vw=step===1?[L+rows[6].w*s2,-.44]:[1.15-hit*.34,.62];
   const pe=val('pe',step>0?1:0),ex=val('ex',E[0],7),ey=val('ey',E[1],7),vx=val('vx',Vw[0],7),vy=val('vy',Vw[1],7);
   ed.visible=vw.visible=pe>.02;ed.position.set(ex+.06+(1-pe)*1.5,ey-.02,.24);vw.position.set(vx+.06+(1-pe)*2,vy,.24);ed.scale.setScalar(Math.max(.01,pe)*.9);vw.scale.setScalar(Math.max(.01,pe)*.9);const role=val('role',step===2?1:0,8);show(ed.t,pe*(1-role));show(vw.t,pe*(1-role));show(ed.t2,pe*role);show(vw.t2,pe*role);
   caret.position.set(L+rows[9].scale.x+.05,-1.3,.14);caret.visible=step>0&&(step===2||u>2.9)&&Math.sin(clock*9)>-.3;
   const k=val('lock',step===2?1:0);lock.visible=k>.02;lock.position.set(.25,.42,.42);lock.scale.setScalar(Math.max(.01,k)*(.78+hit*.05));lock.rotation.z=hit*.1*Math.sin(clock*30);lock.lock(0);
   [[pv,.95,vw],[pe2,-1.0,ed]].forEach(([o,y],i)=>{const a=val('p'+i,step>0?1:0,4);o.visible=!n&&a>.02;o.position.set(3.05+(1-a)*1.4,y,.2);o.scale.setScalar(Math.max(.01,a));o.rotation.set(0,-.35+.12*Math.sin(clock*.7+i*2),0)});
  }};
}
const makers=[signbridge,privymed,turbine,fetalguard,ajaia];

/* ---------- one stage per card ---------- */
const cam=new T.PerspectiveCamera(27,1,.1,60),scenes=[];
function open(el){
 const i=+el.dataset.demo,make=makers[i];if(!make)return null;
 const d=make(),sc=new T.Scene();sc.environment=env;sc.add(d.root);
 const key=new T.DirectionalLight(0xffffff,1.5*(d.key??1));key.position.set(2.5,5,5);const rim=new T.PointLight(0xff3a18,60,16,2);rim.position.set(-4.5,-.5,-1.5);sc.add(key,rim);
 const view=el.querySelector('.view'),cv=view.querySelector('canvas'),steps=[...el.querySelectorAll('.steps button')],say=el.querySelector('.say');
 const st={d,sc,view,card:el.closest('article'),cv,g:cv.getContext('2d'),steps,step:0,u:0,clock:0,S:{},turn:0,want:0,w:0,h:0,visible:false,dirty:true};
 const go=n=>{st.step=n;st.u=0;st.dirty=true;steps.forEach((b,k)=>{b.setAttribute('aria-pressed',k===n);b.firstElementChild.style.transform='scaleX(0)'});say.textContent=steps[n].querySelector('span').textContent};
 st.go=go;steps.forEach((b,n)=>b.addEventListener('click',()=>go(n)));
 let from=null;
 view.addEventListener('pointerdown',e=>{from=[e.clientX,st.want];view.setPointerCapture(e.pointerId)});
 view.addEventListener('pointermove',e=>{if(from){st.want=clamp(from[1]+(e.clientX-from[0])*.006,-(d.spin||1.1),d.spin||1.1);st.dirty=true}});
 for(const n of ['pointerup','pointercancel'])view.addEventListener(n,()=>{from=null;st.want=0;st.dirty=true});
 const fit=()=>{const D=Math.min(devicePixelRatio||1,2);st.w=view.clientWidth;st.h=view.clientHeight;cv.width=Math.max(1,Math.round(st.w*D));cv.height=Math.max(1,Math.round(st.h*D));st.thin=st.w/st.h<1.3;d.layout(st.thin);st.dirty=true};
 fit();new ResizeObserver(fit).observe(view);
 new IntersectionObserver(es=>{const v=es[es.length-1].isIntersecting;if(v&&!st.visible&&!motion.paused)go(0);st.visible=v;st.dirty=true},{threshold:.15}).observe(view);
 return st;
}
let last=performance.now(),rw=0,rh=0;
function draw(st,dt){
 const {d}=st,snap=motion.paused;
 if(snap&&!st.dirty)return;st.dirty=false;
 if(!snap){st.u+=dt;st.clock+=dt;if(st.u>d.dur[st.step])st.go((st.step+1)%3)}
 const u=snap?d.dur[st.step]*.92:st.u,S=st.S,k=r=>1-Math.exp(-dt*r);
 st.steps[st.step].firstElementChild.style.transform='scaleX('+(snap?1:clamp(st.u/d.dur[st.step]))+')';
 const val=(n,to,r=5)=>S[n]=snap||S[n]===undefined?to:S[n]+(to-S[n])*k(r);
 d.update({step:st.step,u,clock:snap?1.3:st.clock,dt,k,val,snap,thin:st.thin});
 st.turn=snap?st.want:st.turn+(st.want-st.turn)*k(7);
 d.root.rotation.y=st.turn+(snap?0:motion.x*.07);d.root.rotation.x=snap?0:motion.y*.03;
 const [sw,sh]=st.thin?d.narrow:d.size,a=st.w/st.h,t=Math.tan(rad(cam.fov/2));
 cam.aspect=a;cam.position.set(0,0,Math.max(sh/2/t,sw/2/t/a));cam.updateProjectionMatrix();
 if(rw!==st.cv.width||rh!==st.cv.height){rw=st.cv.width;rh=st.cv.height;renderer.setSize(rw,rh,false)}
 renderer.render(st.sc,cam);
 st.g.clearRect(0,0,rw,rh);st.g.drawImage(renderer.domElement,0,0);
 st.view.classList.add('live');
}
// build each scene shortly before its card arrives
const soon=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){soon.unobserve(e.target);try{const s=open(e.target);if(s)scenes.push(s)}catch(err){console.error(err)}}},{rootMargin:'120% 0px'});
demosEl.forEach(el=>soon.observe(el));
window.projectScenes=scenes;
// cards stack, so skip any scene sitting underneath the next card
function covered(s){const next=s.card.nextElementSibling;if(!next||s.view.closest('dialog'))return false;const a=s.view.getBoundingClientRect(),b=next.getBoundingClientRect();return b.top<a.top+a.height*.08}
function frame(now){
 requestAnimationFrame(frame);
 const dt=Math.min(.05,(now-last)/1000);last=now;
 if(window.projectHold)return;
 for(const s of scenes)if(s.visible){const c=covered(s);if(s.under&&!c&&!motion.paused)s.go(0);s.under=c;if(!c)draw(s,dt)}
}
window.projectDraw=draw;window.projectQuiet=(s,dt)=>{const r=renderer.render;renderer.render=()=>{};draw(s,dt);renderer.render=r};
requestAnimationFrame(frame);
})();
