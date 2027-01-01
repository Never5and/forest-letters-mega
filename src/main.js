const REVIEW=new URLSearchParams(location.search).has('review');
class Letter{
 constructor(){
  this.state='load';this.time=0;this.elapsed=0;this.lastAuto=false;
  this.launch=0;this.finishTime=0;this.glow=.062;this.light=0;this.exposure=1;this.head=true;
  this.dof=1;this.music=.84;this.air=.68;this.palVolume=.78;this.muted=false;this.assisted=true;this.touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
  this.quality=/iPhone|Android|iPad/i.test(navigator.userAgent)?0:2;this.dirty=true;this.remembered=false;
  this.target60=true;this.showFps=false;this.display=0;this.side=0;this.meter=new FrameMeter(this);
  this.settings=['target60','showFps','display','music','air','palVolume','muted','dof','light','head','assisted','touch','quality','route','model'];
  this.route=this.model=0;
  if(!REVIEW)try{
   let data=JSON.parse((window.N5Display?.store||localStorage).getItem('forest-letters-1')||'{}');
   for(let k of this.settings)if(typeof data[k]===typeof this[k])this[k]=data[k];
   this.remembered=Number.isInteger(data.quality)
  }catch{}
  const query=new URLSearchParams(location.search);
  let preset=['smooth','balanced','fine','original'].indexOf(query.get('quality'));
  if(preset>=0){this.quality=preset;this.remembered=true}
  if(query.has('fps'))this.showFps=query.get('fps')==='1';
  this.quality=clamp(round(this.quality),0,3);
  this.display=clamp(round(this.display),0,3);
  this.model=parseChoice('car',FLEET,this.model);
  this.route=parseChoice('route',ROUTES,this.route);
  this.lens=new Lens();this.noticeTimer=null;
  this.devices=new Devices(this);bindInterface(this)
 }
 store(){
  if(REVIEW||this.state==='photo')return;
  try{
   let data={};for(let k of this.settings)data[k]=this[k];
   (window.N5Display?.store||localStorage).setItem('forest-letters-1',JSON.stringify(data))
  }catch{}
 }
 async boot(){
  if(window.N5Display.low)this.quality=0;
   let canvas=$('view'),gl=canvas.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:REVIEW,depth:true,powerPreference:'high-performance'});
  if(!gl)throw Error('需要 WebGL 2，请用开启硬件加速的 Chrome 或 Edge 浏览器打开。');
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.lost=true;this.fail('图形设备已暂停。请重新加载关卡。')});
  if(!('DecompressionStream' in window))throw Error('浏览器不支持内置解压，请使用较新版本的 Chrome 或 Edge。');
  this.gl=gl;
  let report=p=>{
   $('loadingLine').firstElementChild.style.width=(100*p)+'%';
   $('loadingText').textContent=p<.39?'准备'+ROUTES[this.route].name:p<.63?'铺设道路':p<.9?'准备 '+FLEET[this.model].name:'即将出发'
  };
  let files=JSON.parse($('files').textContent);$('files').remove();
  if(location.protocol==='file:'&&files['tune.mp3']?.startsWith('./')){
   this.fail('这是网页版。请用本地 HTTP 服务打开，或下载单文件离线版。');
   $('retry').textContent='下载离线版';
   $('retry').onclick=()=>{location.href='https://github.com/Never5and/forest-letters-mega/releases/latest/download/forest-letters-four-seasons.html'};
   return
  }
  bindGarage(this,files);this.audio=new ForestAudio(files,this);this.mail=new Mailbox(this);
  let dbg=gl.getExtension('WEBGL_debug_renderer_info');
  const gpu=dbg?gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL):'';
  const mobile=/Android|iPhone|iPad/i.test(navigator.userAgent)||/Mali|Adreno|PowerVR|Apple GPU/i.test(gpu);
  if(!this.remembered){
   if(window.N5Display.low)this.quality=0;
    else if(mobile)this.quality=max(innerWidth,innerHeight)>=1152&&innerWidth>=innerHeight?2:1;
   else if(/Intel|SwiftShader|llvmpipe/i.test(gpu))this.quality=1;
   else if(/NVIDIA GeForce RTX|Radeon RX [67]\d\d0/i.test(gpu))this.quality=3
  }
  if(window.N5Display.best)this.quality=3;
  else if(window.N5Display.balanced)this.quality=1;
  else if(window.N5Display.wide&&!window.N5Display.low)this.quality=2;
  selected('gfx',this.quality);
  const r=this.renderer=new Forest(canvas,gl,this.quality);
  const desktop=!mobile&&/NVIDIA|Radeon RX/i.test(gpu)&&(navigator.deviceMemory||8)>=8;
  r.textureBudget=(desktop?464:mobile?218:268)*1048576;
  this.report=report;this.meter.setup(r,mobile);
  if(!REVIEW)setTimeout(()=>this.audio.preflight(),52);
  await r.prepare(files,report,this.route,this.model);
  if(this.quality===3&&!r.original){this.quality=2;selected('gfx',2);this.store()}
  this.car=new Ride(r.wheels,r.spec);
  if(window.N5Display.embedded)$('load').style.transition='none';
  this.loaded=true;this.queueStart();
  this.home();
  this.draw(.016,true);report(.98);
  if(REVIEW){
   window.game={app:this,r,gl,car:this.car,draw:(s=0,y=22,b=23,d=12,f=37,l=1.25,x=0,h=.87,a=1.1,t=1.42,sun=0,exposure=1)=>{
    this.car.jump(s);
    let cam=frameCar(this.car,y,b,d,f,r.width/r.height,l,x,h,a,t);cam.exposure=exposure;
    r.render(cam,this.car,2,{light:sun,glow:1},true);
    return {...r.stats,err:gl.getError()}
   }}
  }
  report(1);
  if(!REVIEW){this.clock=performance.now();requestAnimationFrame(t=>this.run(t))}
 }
 // The selection lives independently of the active route. Keep the menu
 // interactive and resolve every async hand-off against the latest ticket.
 queueStart(auto=null){
  this.queuedStart=auto;
  for(const [key,mode] of [['go',false],['tour',true]]){
   $(key).setAttribute('aria-busy',String(auto===mode))
  }
 }
 async selectRide(route,id){
  if(!this.loaded||!ROUTES[route]||!FLEET[id]||this.state!=='home')return;
  if(this.route===route&&this.model===id&&!this.choiceError)return;
  const ticket=this.request=(this.request||0)+1;
  const wanted=()=>this.request===ticket&&!this.lost;
  this.choiceError=false;this.switching=true;this.queueStart();
  this.route=route;this.model=id;updateGarage(this);this.preview.resize();
  this.audio.select();this.store();$('notice').classList.remove('on');
  const r=this.renderer;
  try{
   if(!REVIEW){
    // Let rapid key repeats or taps settle before building a new location.
    const delay=r.route===route&&r.models[id]?0:r.shop.roads.has(route)?48:122;
    if(delay)await new Promise(resolve=>{
     const timer=setTimeout(resolve,delay);
     this.wakeChoice=()=>{clearTimeout(timer);resolve()}
    });
    if(!wanted())return;
    this.wakeChoice=null;
    await nextFrame()
   }
   if(!wanted()||!await r.rebuild(route,id,undefined,wanted)||!wanted())return;
   this.car=new Ride(r.wheels,r.spec);
   if(REVIEW&&window.game)window.game.car=this.car;
   if(this.quality===3&&!r.original){this.quality=2;selected('gfx',2)}
   if(window.N5Display.waitScene&&(!await window.N5Display.waitScene(ticket)||!wanted()))return;
   const queued=this.queuedStart;
   this.switching=false;this.queueStart();
   if(this.state==='home')this.home();
   else{this.time=0;this.lens.reset();updateGarage(this);this.readout()}
   this.store();this.clock=performance.now();
   if(queued!=null&&this.state==='home')this.start(queued);
   this.draw(0,true);this.preview.hide()
  }catch(e){
   if(!wanted())return;
   window.N5Display.sceneError?.();
   this.switching=false;this.choiceError=true;this.queueStart();
   this.notify('这段旅程还没有准备好，请检查网络后再点一次出发。',5600);
   if(REVIEW)throw e
  }
 }
 fail(message){
  this.mail?.leave();
  document.body.dataset.page='load';this.state='load';
  $('loadingLine').hidden=true;$('loadingText').textContent=message;
  $('retry').hidden=false;this.audio?.ctx?.suspend()
 }
 notify(t,duration=2200){
  $('notice').textContent=t;$('notice').classList.add('on');
  clearTimeout(this.noticeTimer);this.noticeTimer=setTimeout(()=>$('notice').classList.remove('on'),duration)
 }
 page(state){
  if(this.queuedStart!=null&&state!=='home')this.queueStart();
  if(['done','reading','arrive'].includes(this.state)&&state!=='done'&&state!==this.state)this.mail?.leave();
  this.state=state;this.meter.reset();if(state==='pause'||state==='done')this.meter.readTrip();document.body.dataset.page=state;document.body.classList.remove('clean');$('notice').classList.remove('on');
  this.devices.cancel();this.dirty=true;this.audio?.update(true)
 }
 home(){
  this.renderer.pals.clear();this.lens.subject=null;
  updateGarage(this);this.page('home');if(this.switching||this.choiceError)return;
  this.car.jump(0);this.renderer.traces?.reset();this.time=0;this.elapsed=0;this.finishTime=0;this.glow=.062;
  this.lens.set(0);this.lens.reset();this.cruise=false;this.readout();
  if(this.renderer.modelWarning){this.notify('原模未能载入，暂用精细画质。可在设置里重试。',4100);this.renderer.modelWarning=false}
 }
 start(auto=false){
  if(this.choiceError)this.selectRide(this.route,this.model);
  if(this.switching){
   this.audio.init();this.queueStart(auto);this.wakeChoice?.();return
  }
  this.meter.newTrip();$('liveFps').textContent='';this.cruise=auto;this.lastAuto=auto;this.page('drive');
  this.elapsed=this.time=this.launch=this.finishTime=0;
  this.glow=.062;this.lens.set(auto?4:0);this.lens.reset();this.lens.subject=null;this.car.jump(0);
  this.renderer.pals.begin(this.car,this.route,this.model);
  this.renderer.traces?.reset();this.renderer.traces?.step(this.car);this.audio.init();this.readout();this.clock=performance.now();
  if(auto)this.notify(this.touch?'巡游中　触碰踏板可接管':'巡游中　按方向键可接管',3200)
 }
 escape(){
  if(this.state==='home'&&this.queuedStart!=null){this.queueStart();return}
  if(this.state==='photo'){this.togglePhoto();return}
  if(this.state==='drive'){this.pause();return}
  if(this.state==='pause'){this.page('drive');this.clock=performance.now();return}
  if(this.state==='prefs'){this.page(this.menuFrom);this.store();return}
  if(this.state==='reading'){this.mail.archive();return}
  if(this.state==='done'||this.state==='album')this.home()
 }
 pause(){
  if(this.state!=='drive')return;
  this.page('pause');
  $('pauseTitle').textContent=region(this.car.s);
  $('pauseDesc').textContent='离'+current().to+'还有 '+round(remaining(this.car.s))+' 米';
  $('swap').textContent=this.cruise?'手动驾驶':'自动巡游'
 }
 preferences(){
  if(!this.loaded)return;
  this.menuFrom=this.state;this.page('prefs');putSlider('focusRange',this.dof*100);$('lamps').checked=this.head
 }
 soundToggle(){
  if(!this.audio)return;
  this.muted=!this.muted;if(!this.muted)this.audio.init();
  this.audio.update(true);this.setSoundIcon();this.store()
 }
 setSoundIcon(){setIcon('sound',this.muted?'mute':'speaker');$('sound').setAttribute('aria-pressed',String(!this.muted))}
 switchCruise(force){
  if(this.state!=='drive')return;
  this.cruise=force==null?!this.cruise:force;this.lastAuto=this.cruise;
  if(this.lens.preset===4&&!this.cruise)this.lens.set(0);
  else if(this.lens.preset===0&&this.cruise)this.lens.set(4);
  this.notify(this.cruise?'自动巡游':'手动驾驶',1200);this.readout()
 }
 touchDrive(){if(this.state==='drive'&&this.cruise)this.switchCruise(false)}
 nextLens(){
  this.lens.set((this.lens.preset+1)%(this.cruise?5:4));this.notify(['移轴跟拍','高空俯瞰','贴地跟随','前侧跟拍','巡游运镜'][this.lens.preset],1450)
 }
 recenter(){
  let s=this.car.s;this.car.jump(s);if(this.renderer.traces)this.renderer.traces.last=[];this.lens.reset();this.notify('已回到路中央',1300)
 }
 togglePhoto(){
  if(this.state==='drive'){
   this.lens.view(this,0,this.renderer.width/this.renderer.height);
   this.lens.frozen=this.lens.raw?.slice()||[0,24,12.5,38,1,0,1,1,1.26];
   this.saved={aperture:this.dof,exp:this.exposure,az:this.lens.orbitX,y:this.lens.orbitY,z:this.lens.zoom};
   this.page('photo');this.resetPhoto();
   const pals=this.renderer.pals;
   $('palToggle').hidden=!pals.options().length;
   if(pals.active)this.focusPal()
  }else if(this.state==='photo'){
   let b=this.saved;
   this.dof=b.aperture;this.exposure=b.exp;this.lens.orbitX=b.az;this.lens.orbitY=b.y;this.lens.zoom=b.z;
   this.lens.subject=null;this.lens.refocus=0;this.page('drive');this.clock=performance.now()
  }
 }
 focusPal(dir=0){
  if(this.state!=='photo')return;
  const L=this.lens,pals=this.renderer.pals.options();
  const i=pals.findIndex(p=>p.id===L.subject);
  const select=dir!==0||i<0;
  const idx=i<0?max(0,pals.findIndex(p=>p.stop===this.renderer.pals.active?.stop)):(i+pals.length+dir)%pals.length;
  if(!select||!pals.length){this.resetPhoto();return}
  L.subject=pals[idx].id;L.orbitX=L.orbitY=L.refocus=0;L.zoom=1;
  $('photoLabel').hidden=true;$('palNav').hidden=false;
  $('palName').textContent=PAL_HATS[L.subject];
  $('palIndex').textContent=(idx+1)+' / '+pals.length;
  $('palToggleText').textContent='回到车辆';
  $('palToggle').setAttribute('aria-pressed','true');
  putSlider('focal',0);this.dirty=true
 }
 resetPhoto(){
  this.lens.subject=null;
  $('palToggleText').textContent='理想同学';$('palToggle').setAttribute('aria-pressed','false');
  $('photoLabel').hidden=false;$('palNav').hidden=true;
    this.lens.orbitX=this.saved.az;this.lens.orbitY=this.saved.y;this.lens.zoom=this.saved.z;
  this.lens.refocus=0;this.exposure=this.saved.exp;this.dof=this.saved.aperture;
  putSlider('aperture',round(this.dof*100));putSlider('ev',round(this.exposure*100));putSlider('focal',0);this.dirty=true
 }
 takePhoto(){
  if(!this.loaded||this.capturing)return;
  let r=this.renderer;this.capturing=true;
  try{
   const g=r.g,small=this.meter.mobile||!r.hdr;
   const limit=min(g.getParameter(g.MAX_TEXTURE_SIZE),g.getParameter(g.MAX_RENDERBUFFER_SIZE),small?2880:5120);
   let scale=min(3,limit/max(innerWidth,innerHeight),sqrt((small?3570000:8294400)/(innerWidth*innerHeight)));
   if(r.quality===0)scale=min(scale,1.26);
   r.captureSamples=small||!r.quality?4:8;
   r.nativeCapture=true;r.fit(round(innerWidth*scale),round(innerHeight*scale));this.draw(0,true);
   r.canvas.toBlob(blob=>{
    this.capturing=false;
    if(!blob){this.notify('未生成照片');return}
    let a=document.createElement('a'),url=URL.createObjectURL(blob);
    a.href=url;a.download=GAME_NAME+'-'+region(this.car.s)+'-'+Date.now()+'.jpg';a.click();
    this.notify('照片已生成');setTimeout(()=>URL.revokeObjectURL(url),8000)
   },'image/jpeg',.975)
  }catch(e){
   this.capturing=false;console.warn(e);this.notify('照片未能生成，请稍后重试')
  }finally{
   r.captureSamples=0;r.nativeCapture=false;r.fit();this.draw(0,true)
  }
 }
 detail(q){
  this.quality=q;this.remembered=true;const r=this.renderer;
  r.quality=min(q,2);r.original=q===3;
  if(r.original&&!r.fullCar&&!r.id){
   r.fineCar().then(()=>{this.dirty=true}).catch(()=>{
    if(!r.original||r.id!==0)return;
    r.original=false;this.quality=2;selected('gfx',2);this.notify('当前设备已切换至精细画质');this.store();this.dirty=true
   })
  }
  this.meter.restart();r.newLight();r.width=0;r.fit();this.dirty=true
 }
 readout(){
  if(!this.car)return;
  document.body.classList.toggle('touch',this.touch);
  if($('liveFps').hidden===this.showFps)$('liveFps').hidden=!this.showFps;
  const c=this.car,s=c.s,v=round(abs(c.v)*3.6);
  let pc=(100*progressAt(s)/METRES[END]).toFixed(2)+'%';
  const put=(id,t)=>{if($(id).textContent!==String(t))$(id).textContent=t};
  put('speed',v);put('gear',c.v<-.05?'R':'D');put('area',region(s));
  put('metres',round(remaining(s))+' m');put('miniReadout',(c.v<-.05?'R  ':'')+v+' km/h');
  $('trail').style.width=pc;$('tip').style.left=pc;
  let label=this.cruise?'接管驾驶':'自动巡游';
  if($('pilotMini').textContent!==label){
   put('pilotMini',label);$('pilot').innerHTML=icon(this.cruise?'wheel':'play')+'<span>'+label+'</span>';
   for(let id of ['pilot','pilotMini'])$(id).classList.toggle('active',this.cruise)
  }
  $('hint').style.opacity=this.elapsed>6.4||this.cruise?0:1
 }
 tick(dt,held){
  if(this.lost||!this.loaded||this.switching||this.choiceError)return;
  if(this.state==='home'){this.time+=dt;return}
  if(this.state==='drive'){
   if(this.cruise&&(held.gas||held.stop||held.slow||abs(held.steer)>.02))this.touchDrive();
   this.elapsed+=dt;dt=this.renderer.pals.progress(this,dt);this.time+=dt;this.launch+=dt;
   let n=ceil(dt*119.999);
   for(let j=0;j<n;j++){
    if(this.car.step(dt/n,held,this.cruise,this.assisted)){
     this.car.v=0;this.car.brake=1;this.finishTime=0;this.page('arrive');this.mail.prepare();break
    }
   }
   this.readout()
  }else if(this.state==='arrive'||this.state==='done'){
   this.time+=dt;this.finishTime+=dt;this.glow=.062+.938*smooth(1.9,3.18,this.finishTime);
   this.car.brake=damp(this.car.brake,.05,1.28,dt);
   if(this.finishTime>=5.23&&this.state!=='done'){
    this.page('done');this.mail.deliver();const t=floor(this.elapsed);
    $('receipt').innerHTML='<span>'+round(METRES[END])+' m</span><span>'+String(floor(t/60)).padStart(2,'0')+'′ '+String(t%60).padStart(2,'0')+'″</span>'
   }
  }
 }
 draw(dt,force=false){
  let r=this.renderer;
  if(this.meter.resizePending&&!r.nativeCapture){this.meter.resizePending=false;r.fit()}
  let cam=this.lens.view(this,dt,r.width/r.height);
  r.render(cam,this.car,this.time,this,force);this.dirty=false
 }
 run(t){
  if(this.lost)return;
  // A frame queued before the input event can carry an older timestamp.
  // Do not run simulation time backwards on launch or after resuming.
  if(t<this.clock){requestAnimationFrame(next=>this.run(next));return}
  let elapsed=(t-this.clock)*.001;this.clock=t;
  let dt=min(.095,elapsed),input=this.devices.sample();
  if(t<this.clock){requestAnimationFrame(next=>this.run(next));return}
  if(!document.hidden&&this.loaded&&!this.switching&&!this.choiceError){
   this.tick(dt,input);
   if(this.dirty||['drive','arrive','home','done'].includes(this.state)){
    this.meter.begin();this.draw(dt,this.dirty);this.meter.record(t,elapsed)
   }
   this.audio.update()
  }
  requestAnimationFrame(next=>this.run(next))
 }
}
let app;
CarArcade.use({
 limit:1,ready:()=>!!app?.loaded,home:()=>app.state==='home',paused:()=>app.state==='pause',
 place:(a,w,h)=>{
   if(app.state!=='home')return [a>2.35?50:54,7.6,h<470];
   const mark=document.getElementById('creator').getBoundingClientRect();
   const box=document.getElementById('openBox').getBoundingClientRect();
   return [(mark.right+box.left)*50/w,(box.top+box.height*.5)*100/h,h<470||w<620,box.left-mark.right-12]
 },
 guide:()=>({title:'你的理想来信，请查收',rows:[
   ['左摇杆 / 方向键','车库选路线 / 驾驶时转向'],[[4,5],'切换车型'],[0,'开始 / 确认'],[7,'油门'],[6,'刹车 / 倒车'],[4,'驻车'],[2,'切换自动巡游'],[3,'切换镜头'],[5,'拍照模式'],[9,'暂停或继续']],
   note:'开车时右摇杆环顾，按下右摇杆回正。车库里可用上下键浏览其他选项。'}),
 lost:()=>app.pause(),
 control(c){
   const g=app,state=g.state,{hit,slot}=c;
   if(slot.extra.context!==state){slot.extra.context=state;slot.focus?.classList.remove('car-pad-focus');slot.focus=null}
   if(hit(9)){if(state==='home')g.start(false);else g.escape();return}
   if(state==='drive'){
     if(hit(3))g.nextLens();
     if(hit(2))g.switchCruise();
     if(hit(5))g.togglePhoto();
     if(hit(11))g.recenter();
     if(hit(1))g.pause();
     if(hit(0))g.togglePhoto();
     if(hit(13))c.key('KeyL');
     if(c.rx||c.ry)moveForestLens(c);
     return
   }
   if(state==='home'&&!slot.focus){
     if(hit(4)||hit(5)){g.selectRide(g.route,(g.model+(hit(4)?2:1))%3);return}
     if(c.nav>=2){g.selectRide((g.route+(c.nav===2?3:1))%4,g.model);return}
     if(hit(0)||hit(2)){g.start(hit(2));return}
     if(hit(3)){g.preferences();return}
   }
   if(state==='photo'){
     if(hit(5)||hit(1)){g.togglePhoto();return}
     if(hit(11)){g.resetPhoto();return}
     if(hit(3))g.focusPal();
     const zoom=c.value(6)-c.value(7);if(zoom){g.lens.zoomBy(Math.exp(zoom*c.dt*1.2));g.dirty=true}
     if(c.rx||c.ry)moveForestLens(c)
   }
   CarArcade.nav(c,document,'#go,#resume,#savePhoto,#again,#close',()=>g.escape(),'button,input[type=range],input[type=checkbox],[role=button]')
 }
});
function moveForestLens(c){
 app.lens.drag(119*c.rx*c.dt,72*c.ry*c.dt);app.dirty=true
}

window.addEventListener('DOMContentLoaded',async()=>{
 try{app=new Letter();await app.boot()}
 catch(e){console.error(e);if(app)app.fail(e.message.includes('浏览器')?e.message:'当前设备没有完成图形初始化，请开启硬件加速并重新加载。')}
});
