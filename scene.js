/* The particle portrait in the opening scene. Dots gather into the photo,
   turn slightly with the pointer, and move aside when touched. */
{
const AMOUNT=.8;    // how many dots (0.3 sparse, 1 dense)
const SPEED=1;      // 2 = forms twice as fast
const PUSH=innerWidth<=760?46:70;      // size of the pointer ripple, in pixels
const TURN=13;      // how far the head turns with the pointer, in pixels

const stage=document.getElementById('stage'),poster=document.getElementById('art'),motion=window.motionState;
const canvas=document.createElement('canvas');
const gl=canvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:true});
const load=src=>{const i=new Image();i.src=src;return i.decode().then(()=>i)};
if(gl)Promise.all([load(PORTRAIT.light),load(PORTRAIT.shade)]).then(([light,shade])=>run(light,shade)).catch(console.error);

// Brightness becomes dots. Error diffusion spaces them evenly.
function sample(img){
 const w=img.width,h=img.height,c=document.createElement('canvas');c.width=w;c.height=h;
 const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0);
 const d=g.getImageData(0,0,w,h).data,v=new Float32Array(w*h),out=[];
 const bump=(x,y,cx,cy,rx,ry)=>Math.exp(-(((x-cx)/rx)**2+((y-cy)/ry)**2));
 for(let i=0;i<w*h;i++){const l=d[i*4]/255;v[i]=l<.04?0:Math.min(1,l*AMOUNT)}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=y*w+x,on=v[i]>.35+Math.random()*.3,e=v[i]-(on?1:0);
  if(x+1<w)v[i+1]+=e*.4375;
  if(y+1<h){if(x)v[i+w-1]+=e*.1875;v[i+w]+=e*.3125;if(x+1<w)v[i+w+1]+=e*.0625}
  if(!on)continue;
  const u=(x+Math.random()*.7)/w,t=(y+Math.random()*.7)/h;
  // rough depth: head in front of the shoulders, nose in front of the face
  const z=.75*bump(u,t,.5,.4,.27,.33)+.3*bump(u,t,.51,.46,.07,.1)-.12;
  out.push(u,t,z,.5+.5*Math.min(1,d[i*4]/255*1.3),Math.random(),Math.random(),Math.random(),Math.random());
 }
 return new Float32Array(out);
}

function program(vs,fs){
 const p=gl.createProgram();
 for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
  const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
  gl.attachShader(p,s);
 }
 gl.linkProgram(p);
 return {p,at:n=>gl.getAttribLocation(p,n),u:n=>gl.getUniformLocation(p,n)};
}

function run(light,shade){
 const data=sample(light),count=data.length/8;
 // dark silhouette, so the big letters pass behind the head
 const back=program(`attribute vec2 q;uniform vec4 box;uniform vec2 res,turn;varying vec2 v;
  void main(){v=q;vec2 p=box.xy+q*box.zw+turn*.35;gl_Position=vec4(p.x/res.x*2.-1.,1.-p.y/res.y*2.,0.,1.);}`,
  `precision mediump float;uniform sampler2D tex;uniform float fade;varying vec2 v;void main(){gl_FragColor=texture2D(tex,v)*fade;}`);
 const dots=program(`attribute vec4 home,rnd;
  uniform vec4 box;uniform vec2 res,turn,ptr;uniform float t,clock,size,push;varying float a;
  void main(){
   float k=clamp((t-rnd.x*1.1)/(1.3+rnd.y*1.2),0.,1.),e=1.-pow(1.-k,4.);
   float ang=rnd.z*6.2832;
   vec2 cloud=vec2(.5,.45)+vec2(cos(ang),sin(ang))*(.08+rnd.w*.5)*vec2(1.,.95);
   cloud+=.03*vec2(sin(clock*.7+ang*3.),cos(clock*.6+ang*5.));
   vec2 m=mix(cloud,home.xy,e)-.5;
   float w=(1.-e)*e*2.*(rnd.w-.3);m=mat2(cos(w),sin(w),-sin(w),cos(w))*m;
   vec2 p=box.xy+(m+.5)*box.zw+turn*home.z*e;
   p+=.45*vec2(sin(clock*1.3+ang),cos(clock*1.1+ang*2.));
   vec2 d=p-ptr;float f=push*exp(-dot(d,d)/(${PUSH.toFixed(1)}*${PUSH.toFixed(1)}));
   p+=(normalize(d+.01)*(.25+.75*rnd.y)+(rnd.zw-.5)*.4)*f*${(PUSH*.9).toFixed(1)};
   gl_Position=vec4(p.x/res.x*2.-1.,1.-p.y/res.y*2.,0.,1.);
   gl_PointSize=size*(.8+.45*rnd.y);
   a=home.w*mix(.5,1.,e)*smoothstep(0.,.4,t-rnd.x*.4);
  }`,`precision mediump float;varying float a;
  void main(){gl_FragColor=vec4(.96,.95,.95,1.)*a*smoothstep(.5,.28,length(gl_PointCoord-.5));}`);

 const quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW);
 const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,shade);
 for(const [k,v] of [['WRAP_S','CLAMP_TO_EDGE'],['WRAP_T','CLAMP_TO_EDGE'],['MIN_FILTER','LINEAR'],['MAG_FILTER','LINEAR']])gl.texParameteri(gl.TEXTURE_2D,gl['TEXTURE_'+k],gl[v]);
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 const U=(prog,names)=>Object.fromEntries(names.map(n=>[n,prog.u(n)]));
 const ub=U(back,['box','res','turn','fade']),ud=U(dots,['box','res','turn','ptr','t','clock','size','push']);
 const aq=back.at('q'),ah=dots.at('home'),ar=dots.at('rnd');

 let W=1,H=1,D=1,box=[0,0,1,1];
 function fit(){
  W=stage.clientWidth;H=stage.clientHeight;D=Math.min(devicePixelRatio||1,innerWidth<=760?3:2);
  canvas.width=Math.round(W*D);canvas.height=Math.round(H*D);
  // contained in the stage: on the floor, or at the top on phones
  const r=light.width/light.height;let w=W,h=w/r;if(h>H){h=H;w=h*r}
  if(innerWidth<=760){w*=.86;h*=.86}   // keeps the chin clear of the name
  box=[(W-w)/2,innerWidth<=760?-H*.012:H-h,w,h];
 }
 stage.append(canvas);fit();new ResizeObserver(fit).observe(stage);

 let t=motion.paused?9:0,last=0,px=-9e3,py=-9e3,sx=-9e3,sy=-9e3,want=0,push=0;
 const point=e=>{px=e.clientX;py=e.clientY;if(push<.03){sx=px;sy=py}want=1};
 addEventListener('pointermove',point,{passive:true});addEventListener('pointerdown',point,{passive:true});
 for(const n of ['pointerup','pointercancel'])addEventListener(n,e=>{if(e.pointerType!=='mouse')want=0});
 document.addEventListener('pointerleave',()=>want=0);
 // the tour starts from the top, so the portrait forms again with it
 document.getElementById('replay').addEventListener('click',()=>{if(document.documentElement.classList.contains('tour'))t=0});
 // and again whenever the visitor scrolls back up to it
 addEventListener('home-return',()=>t=0);
 stage.classList.add('ready');

 function frame(now){
  requestAnimationFrame(frame);
  const dt=Math.min(.05,(now-last)/1000);last=now;
  const r=stage.getBoundingClientRect();
  if(r.bottom<0||r.top>innerHeight)return;
  if(motion.paused){t=9;push=0}
  else{
   t=Math.min(9,t+dt*SPEED);
   const g=1-Math.exp(-dt*10);sx+=(px-sx)*g;sy+=(py-sy)*g;push+=(want-push)*(1-Math.exp(-dt*5));
  }
  const turn=[motion.x*TURN,motion.y*TURN*.6-Math.min(1,motion.scroll/innerHeight)*TURN];
  gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
  gl.useProgram(back.p);gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.enableVertexAttribArray(aq);gl.vertexAttribPointer(aq,2,gl.FLOAT,false,0,0);
  gl.uniform4fv(ub.box,box);gl.uniform2f(ub.res,W,H);gl.uniform2fv(ub.turn,turn);
  const f=Math.max(0,Math.min(1,(t-.5)/1.3));gl.uniform1f(ub.fade,f*f*(3-2*f));gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  gl.useProgram(dots.p);gl.bindBuffer(gl.ARRAY_BUFFER,buf);
  gl.enableVertexAttribArray(ah);gl.vertexAttribPointer(ah,4,gl.FLOAT,false,32,0);
  gl.enableVertexAttribArray(ar);gl.vertexAttribPointer(ar,4,gl.FLOAT,false,32,16);
  gl.uniform4fv(ud.box,box);gl.uniform2f(ud.res,W,H);gl.uniform2fv(ud.turn,turn);
  gl.uniform2f(ud.ptr,sx-r.left,sy-r.top);gl.uniform1f(ud.push,push);
  gl.uniform1f(ud.t,t);gl.uniform1f(ud.clock,motion.time);gl.uniform1f(ud.size,Math.max(1.4,box[3]*D/light.height*1.3));
  gl.drawArrays(gl.POINTS,0,count);
 }
 requestAnimationFrame(frame);
}
}
