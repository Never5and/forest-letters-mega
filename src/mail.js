// Small postmarks, one for each correspondent. Paths use a shared 40 × 40 viewBox.
const LETTER_STAMPS=[
 'M4 20Q6 8 20 8T36 20Q32 16 28 20Q24 16 20 20Q16 16 12 20Q8 16 4 20ZM20 6v2m0 12v12c0 6-7 5-7 1M12 20Q13 9 20 8Q27 10 28 20',
 'M10 5l7 8-4 4q3 7 10 10l4-4 8 7-4 5C20 36 4 21 5 10ZM22 6q11 2 12 12M22 12q5 1 6 6',
 'M3 9h12v13H3zM3 24h13M5 22v11M14 22v11M24 9h12v13H24zM23 24h14M26 22v11M34 22v11M19 15h2',
 'M20 11a9 9 0 110 18 9 9 0 010-18M20 3v4m0 26v4M3 20h4m26 0h4M8 8l3 3m18 18 3 3M8 32l3-3m18-18 3-3',
 'M10 21a7 7 0 110 14 7 7 0 010-14M30 21a7 7 0 110 14 7 7 0 010-14M10 28l6-12 4 12H10l16-11-6 11m10 0L25 9h6M12 13h7',
 'M11 12l6-7h12v6l4 5v19H9V16ZM9 16h24M17 5l5 11M23 16v19M13 24q3-4 4 0q3-4 4 0q0 2-4 6-4-4-4-6Z',
 'M19 35V15m-6 20h14m-8-12-5-4m5 8 7-7M13 27C3 29 1 17 9 14Q7 7 15 7Q21 0 26 9Q35 7 33 16Q41 28 25 28',
 'M20 12C5 7 3 18 14 30Q20 39 26 30C37 16 33 7 20 12ZM20 11Q14 4 10 6l3 5m7 0q4-7 11-6l-3 6M20 10V5M13 17v1m7 1v1m7-3v1m-11 6v1m6 0v1',
 'M5 13h30v21H5zM9 13l21-9M5 20h30M16 24a4 4 0 110 8 4 4 0 010-8M26 25h5m-5 4h5M9 17h13m-4-2v4',
 'M14 14q6-6 12 0t0 12q-6 6-12 0t0-12ZM12 17l-8-5v16l8-5m16-6 8-5v16l-8-5M13 24l10-12m-6 16 10-12',
 'M11 8Q5 7 3 22l6 2 3-15q9-5 16 0l3 15 6-2Q35 7 29 8M9 22Q9 35 20 35T31 22M15 17v2m10-2v2M17 24l3 3 3-3ZM20 28v2',
 'M7 18L5 5l10 7q5-2 10 0L35 5l-2 13q5 16-13 16T7 18ZM11 20q3 3 6 0m6 0q3 3 6 0M19 25h2l-1 1Zm-6 3L3 30m24-2 10 2',
 'M4 8q10-1 16 5 6-6 16-5v22q-10-1-16 4-6-5-16-4ZM20 13v21M9 14l6 2m-6 4 6 2m10-6 6-2m-6 8 6-2',
 'M29 19q5-2 3-8c-3-8-14-4-12 3l1 5q-8 5-16-1 0 15 16 15 14 0 10-11ZM32 13l5 2-5 2M27 12h.3M14 24q4 4 10 2',
 'M20 4a16 16 0 110 32 16 16 0 010-32M4 20h32M20 4v32M8 9q14 10 0 22M32 9Q18 19 32 31',
 'M4 13h8l3-5h10l3 5h8v20H4ZM20 16a7 7 0 110 14 7 7 0 010-14M31 17h1',
 'M5 25L25 5l10 10-20 20L5 25Zm6-5 4 4m1-9 6 6m-1-11 4 4M5 35h4M31 5h4v4',
 'M7 28C2 19 16 11 20 5c5 6 18 12 13 23-4 10-23 10-26 0ZM7 25q13-6 26 0M13 18l4-5',
 'M5 20a14 14 0 1126 7q-3 4-1 6l7 2M7 13l18 17M13 8l17 16M19 6l13 12M6 19l13 14M16 22l-6 8m11-3-4 6M20 6l-6 3',
 'M4 20l5-10q1-2 5-2h12q4 0 5 2l5 10v12H4ZM4 20h32M10 25h5m10 0h5M9 32v3m22-3v3M4 16H2m34 0h2'
];
function markOf(index){return '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="'+LETTER_STAMPS[index]+'"/></svg>'}

// A round is a shuffled bag. Keep at most one local receipt per writer.
// The next draw is committed once at delivery. Opening the collection never draws.
class Mailbox{
 constructor(app){
  this.game=app;this.key='ideal-letters.box.1';this.serial=0;
  this.size=CORRESPONDENCE.length;this.book=[];this.cycle=[];
  this.source=null;this.offset=0;
  this.restore();this.count();
  for(const event of ['wheel','pointerdown','keydown']){
   $('bodyScroll').addEventListener(event,()=>{this.trackPage=false},{passive:true})
  }
  $('openBox').onclick=()=>this.archive();
  $('closeBox').onclick=()=>app.home();
  $('boxGo').onclick=()=>app.home();
  $('allLetters').onclick=()=>this.archive();
  $('listen').onclick=()=>this.toggle();
  $('mailMute').onclick=()=>app.soundToggle();
  $('mailTimeline').oninput=()=>this.seek();
  $('mailTimeline').onchange=()=>this.seek(true);
  $('again').onclick=()=>app.state==='reading'?this.archive():app.start(app.lastAuto);
  $('backHome').onclick=()=>app.home();
  window.addEventListener('storage',e=>{
   if(e.key!==this.key)return;
   this.restore();this.count();
   if(app.state==='album')this.archive()
  })
 }
 restore(){
  if(REVIEW||this.volatile)return;
  try{
   let data=JSON.parse(localStorage.getItem(this.key)||'{}'),seen=new Set;
   if(!Array.isArray(data.book)||!Array.isArray(data.cycle))return;
   const ok=i=>Number.isInteger(i)&&i>=0&&i<this.size;
   this.book=data.book.filter(r=>{
    if(!r||!ok(r.i)||seen.has(r.i)||!Number.isInteger(r.m)||!Number.isInteger(r.c)||!ROUTES[r.m]||!FLEET[r.c]||!Number.isFinite(r.ts)||r.ts<0||r.ts>864e13)return false;
    seen.add(r.i);return true
   });
   this.cycle=Array.from(new Set(data.cycle.filter(i=>seen.has(i))))
  }catch{}
 }
 count(){
  $('boxCount').textContent=this.book.length+' / '+this.size;
  $('openBox').setAttribute('aria-label','我的信匣，已收到 '+this.book.length+' 封，共 '+this.size+' 封')
 }
 prepare(){
  this.leave();this.restore();
  if(this.cycle.length===this.size)this.cycle=[];
  const candidates=CORRESPONDENCE.map((_,i)=>i).filter(i=>!this.cycle.includes(i)&&(this.cycle.length||i!==this.book[0]?.i));
  const i=candidates[Math.floor(Math.random()*candidates.length)];
  this.choose({i,m:this.game.route,c:this.game.model,ts:Date.now()})
 }
 choose(rec){
  this.current=rec;this.story=CORRESPONDENCE[rec.i];
  this.serial++;this.offset=0;this.finished=false;this.wanted=false;this.failed=false;
  this.buffer=null;this.loading=false;this.active=false;
  if(!this.game.muted&&this.game.audio.ctx)this.fetch()
 }
 deliver(){
  if(!this.current)this.prepare();
  const r=this.current;
  this.cycle.push(r.i);
  this.book=[r,...this.book.filter(x=>x.i!==r.i)];
  if(!REVIEW)try{localStorage.setItem(this.key,JSON.stringify({book:this.book,cycle:this.cycle}))}catch{this.volatile=true}
  this.count();this.show(false)
 }
 archive(){
  if(!['home','reading','done','album'].includes(this.game.state))return;
  const old=this.game.state==='reading'||this.game.state==='album';
  const y=old?this.game.state==='album'?$('kept').scrollTop:this.bookY:0;
  this.leave();this.restore();this.count();this.game.page('album');
  const tiles=$('kept');tiles.textContent='';
  $('libraryCount').textContent=this.book.length+' / '+this.size;
  $('emptyBox').hidden=!!this.book.length;
  $('localNote').textContent=this.volatile?'浏览器未允许保存，本次打开时可重读。':'信件记录保存在当前浏览器。';
  for(const r of this.book){
   const l=CORRESPONDENCE[r.i],b=document.createElement('button');
   b.className='keptNote';b.dataset.tint=ROUTES[r.m].key;
   b.innerHTML='<span class="smallStamp">'+markOf(r.i)+'</span><span class="keptInfo"><small>'+l.from+' · '+ROUTES[r.m].name+'</small><b>'+l.title+'</b></span>'+icon('right');
   b.onclick=()=>{
    if(this.game.state!=='album')return;
    if(!this.game.muted)this.game.audio.init();
    this.bookY=tiles.scrollTop;this.choose(r);this.game.page('reading');this.show(true)
   };
   tiles.append(b)
  }
  tiles.scrollTop=y||0
 }
 show(old){
  const r=this.current,l=this.story,route=ROUTES[r.m],date=new Date(r.ts);
  const put=(id,value)=>$(id).textContent=value;
  put('postmark',old?route.name+' · '+FLEET[r.c].name:route.to+' 已签收');
  put('writer','来自'+l.from+'的信'+(!l.read?' · 文字信':''));
  put('dayMark',[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('.'));
  put('subject',l.title);put('salutation',GREETING(l.from));put('signature',l.sign);
  $('stampArt').innerHTML=markOf(r.i);
  $('sheet').dataset.tint=route.key;
  $('reply').replaceChildren(...l.lines.map(line=>{let p=document.createElement('p');p.textContent=line;return p}));
  put('nextLetter',this.cycle.length===this.size?'这一轮的来信都收到了，下一程重新寄出。':'你还有其他来信，欢迎再次查收。');
  put('allCount',this.book.length+' / '+this.size);
  put('againText',old?'回到信匣':'再送一封');put('backHome',old?'返回首页':'换条路线');
  $('nextLetter').hidden=old;$('receipt').hidden=old;$('allLetters').hidden=old;
  if(old)$('finishPerf').hidden=true;
  this.trackPage=true;this.paragraph=null;$('bodyScroll').scrollTop=0;
  this.active=true;this.wanted=!this.game.muted;
  this.paint(true);
  if(this.wanted)this.play()
 }
 async fetch(){
  const audio=this.game.audio,ctx=audio.ctx;
  if(this.loading||this.buffer||!ctx||!this.story)return;
  const serial=this.serial;
  this.loading=true;this.failed=false;this.paint(true);
  try{
   const bytes=await assetBytes(audio.files['letter'+String(this.current.i+1).padStart(2,'0')+'.mp3']);
   if(serial!==this.serial)return;
   const data=await ctx.decodeAudioData(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
   if(serial!==this.serial)return;
   this.loading=false;this.buffer=data;
   if(this.active&&this.wanted)this.play();else this.paint(true)
  }catch{
   if(serial!==this.serial)return;
   this.loading=false;this.failed=true;this.wanted=false;this.paint(true)
  }
 }
 play(){
  if(!this.active||this.source||!this.wanted||document.hidden||this.game.muted)return;
  const a=this.game.audio,ctx=a.ctx;
  if(!ctx||ctx.state==='closed'){
   this.wanted=false;this.failed=true;this.paint(true);return
  }
  if(ctx.state!=='running'){
   const serial=this.serial;
   if(!this.resuming){
    this.resuming=true;ctx.resume().then(()=>{
     if(serial!==this.serial)return;
     this.resuming=false;
     if(ctx.state==='running')this.play();else this.interrupt()
    }).catch(()=>{if(serial===this.serial)this.interrupt()})
   }
   this.paint(true);return
  }
  if(!this.buffer){this.fetch();this.paint(true);return}
  const src=ctx.createBufferSource(),env=ctx.createGain();
  this.source=src;this.level=env;src.buffer=this.buffer;
  const t=ctx.currentTime;
  if(this.offset>=this.buffer.duration-.02)this.offset=0;
  if(this.finished||this.offset===0&&this.paragraph!==-1){this.trackPage=true;$('bodyScroll').scrollTop=0}
  this.paragraph=null;this.start=t-this.offset;
  this.finished=false;this.seeking=false;
  src.connect(env).connect(a.master);
  env.gain.setValueAtTime(.0001,t);env.gain.linearRampToValueAtTime(.96,t+.025);
  src.onended=()=>{
   src.disconnect();env.disconnect();if(src!==this.source)return;
   this.offset=this.buffer.duration;this.finished=true;this.source=null;this.level=null;
   this.wanted=false;this.paint(true);a.update(true)
  };
  src.start(t,this.offset);this.paint(true);a.update(true)
 }
 interrupt(){
  this.resuming=false;this.wanted=false;this.paint(true)
 }
 position(){
  return this.source?clamp(this.game.audio.ctx.currentTime-this.start,0,this.buffer.duration):this.offset
 }
 stop(){
  if(!this.source)return;
  const src=this.source,gain=this.level.gain,t=this.game.audio.ctx.currentTime;
  this.offset=this.position();this.source=null;this.level=null;
  gain.cancelScheduledValues(t);gain.setTargetAtTime(0,t,.007);
  src.stop(t+.046);this.game.audio.update(true)
 }
 toggle(){
  if(!this.active)return;
  if(this.game.muted){this.game.soundToggle();if(!this.finished)return}
  if(this.source||this.wanted&&this.loading){this.wanted=false;this.stop();this.paint(true);return}
  this.game.audio.init();this.resuming=false;this.wanted=true;this.play()
 }
 muted(){
  if(!this.active)return;
  if(this.game.muted){this.stop();this.wanted=false}
  else if(!this.finished){this.wanted=true;this.play()}
  this.paint(true)
 }
 visibility(){
  if(!this.active)return;
  if(document.hidden)this.stop();
  else if(this.wanted)this.play();
  this.paint(true)
 }
 seek(commit=false){
  if(!this.active||!this.buffer)return;
  const t=Number($('mailTimeline').value);
  this.seeking=!commit;
  this.stop();this.offset=this.buffer.duration*t/1000;
  this.finished=this.offset>=this.buffer.duration-.015;
  if(this.finished&&commit)this.wanted=false;
  if(commit&&this.wanted)this.play();
  this.paint(true)
 }
 follow(t,playing){
  const cues=this.story.cues,scroll=$('bodyScroll');
  let current=-1;
  if(cues?.length&&!this.finished&&(playing||this.offset>0)){
   for(let i=0;i<cues.length;i++)if(t+.11>=cues[i])current=i
  }
  if(current===this.paragraph)return;
  this.paragraph=current;
  const rows=Array.from($('reply').children);
  rows.forEach((p,i)=>p.classList.toggle('readingNow',i===current));
  // Keep a reader's manual scroll position. Only follow when a line would be hidden.
  if(!this.trackPage||this.seeking||!playing||scroll.scrollHeight<=scroll.clientHeight+1)return;
  const line=rows[current]||$('salutation');
  const r=line.getBoundingClientRect(),s=scroll.getBoundingClientRect();
  const last=current===rows.length-1;
  if(r.top<s.top+1||r.bottom>s.bottom-4||last){
   const top=current<0?0:last&&r.height+$('signature').offsetHeight+16<s.height?scroll.scrollHeight:scroll.scrollTop+r.top-s.top-10;
   scroll.scrollTo({top,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'})
  }
 }
 paint(force=false){
  if(!this.active)return;
  const t=this.position(),dur=this.buffer?.duration||0,ctx=this.game.audio.ctx;
  if(!force&&(!this.source||Math.abs(this.tick-t)<.095))return;
  this.tick=t;
  const busy=this.wanted&&this.loading,playing=!!this.source,paused=!playing&&this.offset>0&&this.offset<dur-.01;
  const muted=this.game.muted,ready=ctx?.state==='running';
  const label=muted?'开启声音':this.failed?'重试':busy?'取消':playing?'暂停':this.finished?'重听':paused?'继续':'播放';
  const msg=muted?'静音阅读':this.failed?'语音暂未载入':!ctx?'点此听信':!ready?'点此继续':busy?'正在收信':this.finished?(this.story.read?'朗读结束':'报信结束 · 请读信'):paused?'已暂停':!playing?'听来信':t<this.story.intro?'收到来信':this.story.from+'在读信';
  const put=(id,text)=>{let el=$(id);if(el.textContent!==text)el.textContent=text};
  const time=s=>Math.floor(s/60)+':'+String(Math.floor(s)%60).padStart(2,'0');
  if(force){
   setIcon('listen',busy||playing?'pause':this.finished?'reset':'play');
   $('listen').setAttribute('aria-label',label);$('listen').title=label;
   setIcon('mailMute',muted?'mute':'speaker');$('mailMute').setAttribute('aria-label',muted?'开启声音':'静音');
   $('mailTimeline').disabled=!dur;
   $('sheet').classList.toggle('playing',playing)
  }
  put('readState',msg);put('mailTime',dur?time(t)+' / '+time(dur):'—');
  if(!this.seeking)putSlider('mailTimeline',dur?Math.round(1000*t/dur):0);
  $('salutation').classList.toggle('announcing',playing&&t<this.story.intro);
  this.follow(t,playing)
 }
 leave(){
  this.serial++;this.active=false;this.wanted=false;this.resuming=false;this.seeking=false;
  this.stop();this.buffer=null;this.current=null;this.story=null;this.loading=false;this.offset=0
 }
}
