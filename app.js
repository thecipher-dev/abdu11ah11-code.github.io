'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const root=document.documentElement;
const projects=[
 ['SignBridge','Computer vision','Sign-language','How can two people hold a conversation when only one knows sign language?', ['A webcam tracks hand movements and translates recognized signs into speech.','Spoken or typed words play back as sign videos.','Supports American and Pakistan Sign Language.'],['Python','MediaPipe','LSTM']],
 ['PrivyMed','Clinical NLP','privymedAI','Which personal details slip through when an AI model redacts a clinical note?', ['Compares five methods on the same set of synthetic notes.','Tests rules, Presidio, a transformer, a local language model and a hybrid method.','Research prototype using synthetic data.'],['Python','Presidio','Transformers']],
 ['TurbineWatch','Predictive maintenance','turbinewatch','How early could a maintenance team have seen a turbine failure coming?', ['Looks for warning signs in historical sensor readings.','Shows which failures had an early warning and which went undetected.','Public demo and Python reader. The model is private.'],['Python','Time series','Sensor data']],
 ['FetalGuard AI','Health data science','FetalGuard-AI','What drives a classifier’s prediction when it reads a fetal heart monitoring trace?', ['Compares four classifiers and calibrates their predictions.','Displays the features behind each result with SHAP.','A machine learning course project for research use.'],['SHAP','FastAPI','React','SQLite'],['Version 2','FetalGuard-AI-v2']],
 ['Ajaia Docs','Full-stack development','ajaia-docs','Can a team bring existing files into a shared editor and decide who can make changes?', ['Imports documents into a rich text editor powered by Quill.','Lets authors choose between viewer and editor permissions.'],['Python','FastAPI','Quill'],['Live app','https://ajaia-docs-alpha-steel.vercel.app']]
];
const projectArt=[
 [
  "signbridge.jpg",
  "A tracked hand sign becomes an audio waveform and plays through a speaker.",
  "SignBridge translates signs into speech and turns typed or spoken words into sign videos."
 ],
 [
  "privymed.jpg",
  "A padlock protects a medical record with identifying details blacked out.",
  "PrivyMed compares five ways to remove identifying information from synthetic clinical notes."
 ],
 [
  "turbinewatch.jpg",
  "A highlighted turbine blade connects to a rising sensor signal and an early warning.",
  "TurbineWatch checks sensor histories for warning signs that appeared before a turbine failed."
 ],
 [
  "fetalguard.jpg",
  "A fetal heart rate trace with a highlighted interval beside an illustrative sonogram.",
  "FetalGuard AI compares four models on fetal heart monitoring data and explains which features influenced each prediction."
 ],
 [
  "ajaiadocs.jpg",
  "Two collaborators highlight and edit different parts of one shared document.",
  "Ajaia Docs lets teams import documents, edit them together and choose who can view or change each file."
 ]
];
// What each 3D scene shows, in three steps. The scenes themselves are in projects3d.js.
const demos=[
 [['Track the hand','MediaPipe finds 21 points on the hand.'],['Say it out loud','The sign is recognized and turned into speech.'],['And back again','Typed or spoken words play back as signs. Here it spells ALI.']],
 [['Start with a made-up note','Personal details hide in the form and in the sentences.'],['Read it five ways','Five methods each redact the same note.'],['Remove every name','Names go too, even the ones inside a sentence.']],
 [['Read the sensors','Past readings are played back in order.'],['Spot the drift','One signal starts to climb before anything breaks.'],['Check every failure','Some gave an early warning. Others went undetected.']],
 [['Read the heart trace','The baby’s heart rate becomes a signal over time.'],['Compare four models','Each one gives a calibrated probability.'],['See the reasons','SHAP shows what pushed the prediction up or down.']],
 [['Bring in a file','An existing document opens in the editor.'],['Edit it together','People work on the same page in the browser.'],['Choose who can edit','Editors can change the text. Viewers can only read it.']]
];
// Live demos, in the same order as projects. Ajaia Docs has its link in projects.
const liveDemos=['https://thecipher-dev.github.io/Sign-language/','https://huggingface.co/spaces/faceabdu11aahh/privymed','https://thecipher-dev.github.io/turbinewatch/','https://thecipher-dev.github.io/FetalGuard-AI-v2/',null];
const repoBase='https://github.com/thecipher-dev/';
const repositories=[...projects.map(p=>p[2]),projects[3][6][1],'thecipher-dev','thecipher-dev.github.io'];
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const link=(name,url,project)=>'<a '+(project?'aria-label="'+name+' for '+project+'" ':'')+'href="'+(url.startsWith('https:')?url:repoBase+url)+'" target="_blank" rel="noopener">'+name+icon('out')+'</a>';
$('#projects').innerHTML=projects.map(([name,field,repo,question,features,stack,extra],i)=>`
<article data-draw="Project ${i+1}">
<div class="num"><b>0${i+1}</b><small>${field}</small></div>
<h3 data-draw="Title">${name}</h3>
<div class="demo project-art" data-draw="3D" data-demo="${i}">
<div class="view" role="img" aria-label="${projectArt[i][1]}"><img src="${projectArt[i][0]}" width="1774" height="887" loading="lazy" decoding="async" alt=""><canvas></canvas></div>
<button type="button" class="expand" data-art="${i}" aria-label="Enlarge ${name}" aria-haspopup="dialog"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6m-6 0 6-6M4 14v6h6m-6 0 6-6"/></svg></button>
<div class="steps" role="group" aria-label="How ${name} works">${demos[i].map(([t,d],k)=>`<button type="button" data-step="${k}" aria-pressed="${k===0}"><i></i><b>${t}</b><span>${d}</span></button>`).join('')}<p class="say" aria-hidden="true">${demos[i][0][1]}</p></div>
</div>
<p data-draw="Question">${question}</p>
<ul>${features.map(f=>'<li data-draw="Text">'+f+'</li>').join('')}</ul>
<div class="projectBottom" data-draw="Stack"><div class="tags">${stack.map(s=>'<span class="tag">'+s+'</span>').join('')}</div>
<div class="projectLinks">${liveDemos[i]?link('Live demo',liveDemos[i],name):''}${extra?link(...extra,name):''}${link('GitHub',repo,name)}</div></div>
</article>`).join('');
$('.repoList').innerHTML=repositories.map(repo=>link(repo,repo)).join('');
const visual=$('#visual');
let borrowed=null;
$('#projects').addEventListener('click',event=>{
 const target=event.target.closest('button[data-art]');
 if(!target)return;
 stopTour();
 const num=Number(target.dataset.art),demo=target.parentElement;
 $('#visual-title').textContent=projects[num][0];
 $('#visual-caption').textContent=projectArt[num][2];
 borrowed={demo,view:demo.querySelector('.view'),steps:demo.querySelector('.steps')};
 demo.style.minHeight=demo.offsetHeight+'px';
 $('#visual-slot').append(borrowed.view,borrowed.steps);
 visual.showModal()
});
visual.addEventListener('close',()=>{
 if(!borrowed)return;
 borrowed.demo.prepend(borrowed.view);borrowed.demo.append(borrowed.steps);borrowed.demo.style.minHeight='';borrowed=null;
});
visual.querySelector('button').onclick=()=>visual.close();
visual.addEventListener('click',event=>{if(event.target===visual)visual.close()});
const tape=$('.tape'),copy=tape.firstElementChild.cloneNode(true);copy.setAttribute('aria-hidden','true');tape.append(copy);
const localTime=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Karachi',hour:'2-digit',minute:'2-digit'});
function updateClock(){$('time').textContent=localTime.format(Date.now())+' PKT'} updateClock();setInterval(updateClock,15000);

const reduce=matchMedia('(prefers-reduced-motion:reduce)');
const motion=window.motionState={paused:reduce.matches,visible:true,px:0,py:0,x:0,y:0,scroll:scrollY,time:0};
let w=innerWidth,h=innerHeight,small=w<=760;
const board=$('.billboard'),word=board.firstElementChild;
function resize(){
 w=innerWidth;h=innerHeight;small=w<=760;
 const sx=board.clientWidth/word.offsetWidth,sy=board.clientHeight/word.offsetHeight;
 word.style.transform='scale('+sx+','+sy+')';
 $('#collab span').textContent=motion.visible&&!motion.paused?(small?5:8)+' cursors':'Cursors off';
}
window.addEventListener('resize',resize);
new ResizeObserver(resize).observe(board);
document.fonts.ready.then(resize);resize();

const colors=['#a297fa','#f5b851','#77c7ff','#5fdbaf','#f688a6','#f4e77f','#65d7ed','#ea8d69'];
const names=['Python','C++','React','FastAPI','Git','SHAP','OpenCV','SQL'];
// Resting cursor positions leave the type and central visor unobstructed.
const home=[[.375,.39],[.739,.34],[.774,.575],[.321,.68],[.675,.78],[.392,.864],[.788,.85],[.371,.511]];
const mobile=[[.082,.31],[.815,.31],[.81,.62],[.165,.398],[.74,.845]];
const cursors=colors.map((c,i)=>{
 const el=document.createElement('div');el.className='collaborator';el.style.setProperty('--hue',c);
 el.innerHTML=icon('cursor')+'<span><i></i>'+names[i]+'</span>';$('#collaborators').append(el);
 return {el,i,x:(i*.37+.1)%1*w,y:(i*.27+.25)%1*h,z:0,job:null}
});
let index=0;
const jobs=new Set();
function finish(job){
 job.el.classList.remove('armed');job.el.style.removeProperty('clip-path');job.el.style.removeProperty('opacity');
 job.guide.remove();if(job.pen.job===job)job.pen.job=null;jobs.delete(job)
}
function reveal(el,delay=0,slow=false){
 if(motion.paused){el.classList.remove('armed');return}
 el.classList.add('armed');
 const guide=document.createElement('div');guide.className='sketch';guide.setAttribute('aria-hidden','true');guide.hidden=true;
 const label=document.createElement('label');guide.append(label);document.body.append(guide);
 const pen=cursors[index++%(small?5:8)];
 const job={guide,label,el,pen,start:performance.now()+delay,duration:slow?1120:870,active:false};jobs.add(job)
}
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ease=t=>1-(1-clamp(t))**3;
function paint(job,now){
 const {el,guide,label,pen}=job;const k=(now-job.start)/job.duration;
 if(k>=1){finish(job);return} if(k<0)return;
 const r=el.getBoundingClientRect();
 if(r.bottom<0||r.top>h+30){finish(job);return}
 if(!job.active){
  pen.job=job;job.active=true;guide.hidden=false;
  label.textContent=el.dataset.draw+'   '+Math.round(r.width)+' × '+Math.round(r.height)
 }
 const q=ease(k/.49),x=r.left-2,y=r.top-2,bw=q*(r.width+4),bh=ease((k-.04)/.48)*(r.height+4);
 guide.style.cssText='top:0;left:0;transform:translate3d('+x+'px,'+y+'px,0);width:'+bw+'px;height:'+bh+'px;--box-w:'+bw+'px;opacity:'+Math.min(1,(1-k)*4);
 job.x=x+bw;job.y=y+bh;
 if(k>.32){
  el.classList.remove('armed');
  el.style.clipPath='inset(0 '+100*(1-ease((k-.32)/.47))+'% 0 0)';
  el.style.opacity=clamp((k-.32)*6);
 }
}
function intro(again){
 for(const job of [...jobs])finish(job);
 root.classList.remove('intro');
 if(motion.paused||(scrollY>h*.55&&!again)){$$('#home .armed').forEach(el=>el.classList.remove('armed'));return}
 // the first visit plays in full; coming back is quicker
 index=0;$$('#home [data-draw]').forEach(el=>reveal(el,+el.dataset.time*(again?.45:1),!again))
}
/* Text draws itself in every time it comes back into view. An element is hidden
   again ("armed") once it has left the screen, and revealed when it returns. */
let counterStart=0;
function rearm(el){
 for(const job of [...jobs])if(job.el===el)finish(job);
 el.classList.add('armed');
}
const onScreen=el=>{const r=el.getBoundingClientRect();return r.bottom>0&&r.top<h};
function appear(list){
 let idx=0;
 for(const el of list){
  if(!el.classList.contains('armed')||!onScreen(el))continue;
  if(el.closest('.story')&&el.contains($('#counter')))counterStart=performance.now()+275;
  const parent=el.closest('article');
  let delay=idx++%4*77;
  if(parent)delay=parent===el?0:220+Array.from(parent.querySelectorAll('[data-draw]')).indexOf(el)*100;
  reveal(el,delay);
 }
}
// Project cards stack, so a card can be on screen but hidden under the next one
const cards=$$('#projects article'),hiddenCards=new Set();
function hiddenUnder(card){
 const next=card.nextElementSibling;if(!next)return false;
 const a=card.getBoundingClientRect(),gap=next.getBoundingClientRect().top-a.top;
 return hiddenCards.has(card)?gap<a.height*.42:gap<10;
}
function checkCards(){
 for(const card of cards){
  const was=hiddenCards.has(card),is=hiddenUnder(card);if(was===is)continue;
  const parts=Array.from(card.querySelectorAll('[data-draw]:not(.demo)'));
  if(is){hiddenCards.add(card);parts.forEach(rearm)}
  else{hiddenCards.delete(card);if(!onScreen(card))continue;card.classList.remove('armed');card.querySelector('.demo').classList.remove('armed');appear(parts)}
 }
}
const observer=new IntersectionObserver(entries=>{
 if(motion.paused)return;
 checkCards();
 const come=[];
 for(const e of entries){
  const card=e.target.closest('article');
  if(!e.isIntersecting)rearm(e.target);
  else if(!(card&&hiddenCards.has(card)))come.push(e.target);
 }
 appear(come);
},{rootMargin:'0px 0px -4% 0px',threshold:0});
const drawn=()=>$$('main [data-draw]').filter(el=>!el.closest('#home'));
function arm(){if(!motion.paused)drawn().forEach(el=>{el.classList.add('armed');observer.observe(el)})}
arm();
// the opening screen plays again too
let homeAway=false;
const homeWatch=new IntersectionObserver(([e])=>{
 if(motion.paused){homeAway=false;return}
 if(!e.isIntersecting){homeAway=true;$$('#home [data-draw]').forEach(rearm)}
 else if(homeAway&&e.intersectionRatio>.12){homeAway=false;intro(true);dispatchEvent(new Event('home-return'))}
},{threshold:[0,.13]});
homeWatch.observe($('#home'));
// keyboard users never land on something invisible
window.addEventListener('focusin',e=>{
 for(const job of [...jobs])if(job.el.contains(e.target))finish(job);
 for(let el=e.target;el;el=el.parentElement)el.classList.remove('armed');
});
const sections=$$('#home,#work,#about,#contact'),navLinks=$$('nav a:not(.monogram)');
let pending=true;let ink=[];
function updateScroll(){
 motion.scroll=scrollY;
 const max=root.scrollHeight-h;$('#progress').style.transform='scaleY('+clamp(scrollY/Math.max(1,max))+')';
 let active=0;sections.forEach((s,i)=>{if(s.getBoundingClientRect().top<h*.42)active=i});
 if(max-scrollY<5)active=3;
 navLinks.forEach((a,i)=>{if(i===active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 ink=$$('.identity,aside a,h2,h3,article p,article li,.project-art,.overview p,.projectBottom,.totals,.bio p,.story p,.history>div,dl,ol,blockquote,.links,footer p,.button,.signoff,.bottom,summary,.repoList a').map(el=>el.getBoundingClientRect()).filter(r=>r.width>0&&r.top<h&&r.bottom>0);
 if(!motion.paused)checkCards();
 pending=false;
}
window.addEventListener('scroll',()=>pending=true,{passive:true});
window.addEventListener('resize',()=>pending=true);
$('#index').addEventListener('toggle',()=>pending=true);
window.addEventListener('pointermove',e=>{if(e.pointerType!=='touch'){motion.px=e.clientX/w*2-1;motion.py=e.clientY/h*2-1}},{passive:true});
document.addEventListener('pointerleave',()=>motion.px=motion.py=0);
function movePens(dt){
 const t=motion.time;
 const away=clamp(motion.scroll/(h*.85));
 for(const pen of cursors){
  const {i,el,job}=pen;if(small&&i>=5)continue;
  const a=(small?mobile:home)[i],phase=t*(.65+i*.035)+i*2.13;
  let tx=(a[0]+.019*Math.sin(phase)+away*.24*Math.cos(phase*.68))*w+motion.x*(9+i*2);
  let ty=(a[1]+.023*Math.cos(phase*.89)+away*.17*Math.sin(phase*.74))*h+motion.y*14;
  if(job){tx=job.x;ty=job.y}
  else if(away>.25){
   // Move idle labels into margins and gutters when visitors read the work.
   const edge=i%2===0?7:w-76,mid=w*.5-28;
   const dest=!small&&i%3===2?mid:edge;
   tx=tx*.16+dest*.84;
  }
  const f=1-Math.exp(-dt*(job?24:2.95));
  pen.x+=(clamp(tx,7,w-78)-pen.x)*f;pen.y+=(clamp(ty,10,h-44)-pen.y)*f;
  let z=job?1:.91+.1*Math.sin(phase*.65);
  el.style.transform='translate3d('+pen.x.toFixed(2)+'px,'+pen.y.toFixed(2)+'px,0) scale('+z*(small ? .82 : 1)+')';
  const overText=ink.some(r=>r.left<pen.x+68&&r.right>pen.x&&r.top<pen.y+33&&r.bottom>pen.y+4);
  const nearMouse=Math.hypot((motion.px+1)*w/2-pen.x,(motion.py+1)*h/2-pen.y)<80;
  el.style.opacity=job?1:(overText||nearMouse ? .06 : (.92-away*.25))
 }
}
function sync(){
 root.classList.toggle('paused',motion.paused);root.classList.toggle('hiddenCursors',!motion.visible);
 $('#motion').innerHTML=icon(motion.paused?'play':'pause')+'<span>Motion '+(motion.paused?'off':'on')+'</span>';
 $('#motion').setAttribute('aria-label',motion.paused?'Play motion':'Pause motion');
 $('#collab').setAttribute('aria-pressed',motion.visible&&!motion.paused);
 $('#collab span').textContent=motion.visible&&!motion.paused?(small?'5':'8')+' cursors':'Cursors off';
 if(motion.paused){
  observer.disconnect();for(const job of [...jobs])finish(job);hiddenCards.clear();
  $$('.armed').forEach(el=>el.classList.remove('armed'));$('#counter').textContent='05';counterStart=0;
 }
}
function start(){root.classList.add('allowMotion');if(motion.paused){motion.paused=false;drawn().forEach(el=>observer.observe(el))}}
$('#motion').onclick=()=>{stopTour();if(motion.paused)start();else motion.paused=true;sync()};
$('#collab').onclick=()=>{if(motion.paused){start();motion.visible=true}else motion.visible=!motion.visible;sync()};
let tour=null;
const replay=$('#replay');
function stopTour(){
 if(!tour)return;
 tour=null;root.classList.remove('tour');
 replay.innerHTML=icon('play')+'<span>Tour</span>';
 replay.setAttribute('aria-label','Play 1 minute tour');replay.title='Scroll through the whole page';
}
function plan(){
 const end=root.scrollHeight-innerHeight;
 let last=0;
 // Time in the reference recording, target, vertical position in viewport.
 const cue=[[0,null,0],[5.7,null,0],[8.65,'.lead',.69],[9.9,'.lead',.42],
  [11.35,'.lead',.21],
  ...[1,2,3,4,5].flatMap(n=>[[6.9+n*6.1,'article:nth-child('+n+')',.1],[11.6+n*6.1,'article:nth-child('+n+')',.1]]),
  [43.6,'.tools',.48],[44.6,'.tools',.11],
  [46.7,'.story',.035],[48.2,'.bigNum',.35],[49.6,'#about',.47],
  [51.3,'#about h2',.31],[53.5,'.bio',.17],[55.3,'.aboutRow',.18],
  [56.7,'blockquote',.15],[58,'#contact h2',.68],[60.8,'end',0],[62.3,'end',0]];
 return cue.map(([time,selector,offset])=>{
  const top=!selector?0:selector==='end'?end:$(selector).getBoundingClientRect().top+scrollY-innerHeight*offset;
  return [time,last=clamp(top,last,end)]
 })
}
function drive(now){
 const at=Math.max(0,(now-tour.begin)/1000);
 const k=tour.cues.findIndex(c=>c[0]>at);
 if(k<1){stopTour();return}
 const [a,x]=tour.cues[k-1],[b,y]=tour.cues[k];
 const f=clamp((at-a)/(b-a));
 window.scrollTo({top:x+(y-x)*f*f*(3-2*f),behavior:'instant'});
}
replay.onclick=()=>{
 if(tour){stopTour();return}
 start();motion.visible=true;sync();observer.disconnect();$('#index').open=false;
 window.scrollTo({top:0,behavior:'instant'});intro();arm();
 tour={begin:performance.now(),cues:plan()};
 root.classList.add('tour');replay.innerHTML=icon('pause')+'<span>Stop</span>';
 replay.setAttribute('aria-label','Stop tour');replay.title='Stop tour'
};
for(const ev of ['wheel','touchmove','resize'])window.addEventListener(ev,stopTour,{passive:true});
window.addEventListener('keydown',e=>{
 // Let the tour button handle its own keyboard activation in onclick.
 if(e.target===replay&&(e.key==='Enter'||e.key===' '))return;
 stopTour();
});
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#replay'))stopTour()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopTour()});
reduce.addEventListener('change',e=>{stopTour();motion.paused=e.matches;sync()});
let prev=performance.now();
function frame(now){
 const dt=Math.min(.08,(now-prev)/1000);prev=now;
 if(tour)drive(now);
 if(pending)updateScroll();
 if(!motion.paused){
  motion.time+=dt;motion.x+=(motion.px-motion.x)*(1-Math.exp(-dt*4.4));motion.y+=(motion.py-motion.y)*(1-Math.exp(-dt*4.4));
  for(const job of jobs)paint(job,now);
  if(counterStart){const f=clamp((now-counterStart)/1250);$('#counter').textContent='0'+Math.round(5*f);if(f>=1)counterStart=0}
  if(motion.visible)movePens(dt)
 }
 requestAnimationFrame(frame)
}
sync();intro();requestAnimationFrame(frame);


