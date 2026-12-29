const paths={
 mail:'<rect x="2.5" y="6" width="19" height="13" rx="1.9"/><path d="m3.6 7.5 7.5 5.3q.9.6 1.8 0l7.6-5.3M4 18l5.35-6.1m10.65 6.1-5.35-6.1M8 3c3.1.4 4.8-1.1 8-.3"/>',
 right:'<path d="M3 12h17M13.5 5l7 7-7 7"/>',
 left:'<path d="M21 12H4m6.5-7-7 7 7 7"/>',
 play:'<circle cx="12" cy="12" r="9.5"/><path fill="currentColor" stroke="none" d="M10 7.9L16.6 12 10 16.2z"/>',
 ridge:'<path stroke-width="1.14" d="M1 17.5h22M5 17.5l4-7 2.5 3.3 3.6-6 6.2 9.6M2 15l3.3-5.3 1.8 2.4M8 20h10"/><circle cx="9.1" cy="5.9" r="2.3" stroke-width="1.14"/>',
 x:'<path d="m5 5 14 14M5 19 19 5"/>',
 pause:'<path stroke-width="3.45" d="M8.4 5.2v13.6m7.2-13.6v13.6"/>',
 expand:'<path d="M4 9V4h5M4 15v5h5M20 9V4h-5m5 11v5h-5"/>',
 collapse:'<path d="M3 8h5V3m8 0v5h5m0 8h-5v5M8 21v-5H3"/>',
 speaker:'<path d="M2.8 9H7l5.1-4.2v14.4L7 15H2.8zM15.7 8.4a5.2 5.2 0 0 1 0 7.2m2.6-10a8.7 8.7 0 0 1 0 12.8"/>',
 mute:'<path d="M2.8 9H7l5.1-4.2v14.4L7 15H2.8zm13.45.55 5.09 5m0-5-5.09 5"/>',
 camera:'<path d="M7 7l1.7-2.7h6.6L17 7h3q1.8 0 1.8 1.8v9.3q0 1.6-1.8 1.6H4q-1.8 0-1.8-1.6V8.8Q2.2 7 4 7z"/><circle cx="12" cy="13" r="4.15"/>',
 frame:'<path d="M3 8V4h4M17 4h4v4M3 16v4h4m10 0h4v-4"/><circle cx="12" cy="12" r="4.8"/>',
 settings:'<path d="M3 6h4m4 0h10M3 12h10m4 0h4M3 18h3m4 0h11"/><circle cx="9" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="8" cy="18" r="2"/>',
 reset:'<path d="M3 11a9 9 0 1 1 1 6M3 4.8V11h6.2"/>',
 wheel:'<circle cx="12" cy="12" r="9"/><path d="M3 11c3 0 6.3.1 9 2 3-1.9 6-2 9-2M12 13v8M3.5 9.8a24 24 0 0 1 17 0"/>',
 pedal:'<rect x="6.5" y="2" width="11" height="20" rx="3"/><path d="M10.2 6v12m3.6-12v12"/>',
 brake:'<rect x="2" y="6" width="20" height="13" rx="3"/><path d="M7 9.5v6m5-6v6m5-6v6"/>',
 sprig:'<path d="M3 21c4.7-5.7 7.8-8.8 14.5-14.6M9 14C4 12.2 4.3 8 5.3 5.3 7.8 7 10 9 9 14Zm3.9-4c-.3-5.1 3-7.2 8.1-7.4-.8 4.7-3.7 6.8-8.1 7.4Zm-5 5.6c4.2-2.4 8.6-2.8 12.3-1.3-2.6 3.8-6.9 5.1-12.3 1.3Z"/>'
};
const icon=name=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+paths[name]+'</svg>';
function setIcon(id,name){$(id).innerHTML=icon(name)}
const selected=(id,value)=>$all('#'+id+' button').forEach(b=>{b.classList.toggle('current',+b.dataset.v===value);b.setAttribute('aria-pressed',String(+b.dataset.v===value))});
function putSlider(k,v){
 let e=$(k);e.value=v;
 e.style.setProperty('--pct',100*(v-Number(e.min))/(Number(e.max)-Number(e.min))+'%')
}
function fullscreen(){
 if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
 else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>app.notify('浏览器暂不支持全屏'));
 else app.notify('浏览器暂不支持全屏')
}
class Devices{
 constructor(game){
  this.game=game;this.keys=new Set;this.held={};this.pointers=new Map;this.buttons={};
  window.addEventListener('keydown',e=>this.key(e,true));window.addEventListener('keyup',e=>this.key(e,false));
  window.addEventListener('blur',()=>this.cancel());
  let view=$('view');
  view.addEventListener('pointerdown',e=>this.down(e));
  view.addEventListener('pointermove',e=>this.move(e));
  for(let event of ['pointerup','pointercancel','lostpointercapture'])view.addEventListener(event,e=>{this.pointers.delete(e.pointerId);if(!this.pointers.size)game.lens.moving=false});
  view.addEventListener('contextmenu',e=>e.preventDefault());
  view.addEventListener('wheel',e=>{
   if(!['photo','drive'].includes(game.state))return;
   game.lens.zoomBy(exp(.00131*clamp(e.deltaY,-180,180)));e.preventDefault();game.dirty=true
  },{passive:false});
  for(let b of $all('[data-hold]')){
   const key=b.dataset.hold;
   b.onpointerdown=e=>{
    if(game.state!=='drive')return;
    b.setPointerCapture(e.pointerId);b.classList.add('pressed');this.held[key]=true;game.touchDrive();e.preventDefault()
   };
   b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>{
    this.held[key]=false;b.classList.remove('pressed')
   }
  }
 }
 cancel(){this.keys.clear();this.held={};this.pointers.clear();this.game.lens.moving=false;$all('.pad').forEach(p=>p.classList.remove('pressed'))}
 down(e){
  let g=this.game;
  if(!['photo','drive'].includes(g.state))return;
  $('view').setPointerCapture(e.pointerId);
  this.pointers.set(e.pointerId,[e.clientX,e.clientY]);
  g.lens.moving=true;e.preventDefault()
 }
 move(e){
  const g=this.game,id=e.pointerId,p=this.pointers.get(id);
  if(!p||!g.lens.moving)return;
  if(this.pointers.size>1){
   let q=[...this.pointers].find(x=>x[0]!==id)[1],k=hypot(p[0]-q[0],p[1]-q[1]),dist=hypot(e.clientX-q[0],e.clientY-q[1]);
   if(k>13&&dist>13)g.lens.zoomBy(k/dist)
  }else{
   g.lens.drag((p[0]-e.clientX)*235/innerWidth,(e.clientY-p[1])*83/innerHeight)
  }
  this.pointers.set(id,[e.clientX,e.clientY]);g.dirty=true
 }
 key(e,on){
  const g=this.game,k=e.code;
  if(!on){this.keys.delete(k);return}
  if(e.altKey||e.metaKey||e.ctrlKey)return;
  if(k==='Tab')return;
  if((g.state==='done'||g.state==='reading'||g.state==='album')){
   if(k==='Escape'){e.preventDefault();if(!e.repeat)g.escape();return}
   if(e.target.tagName==='INPUT'||e.target.tagName==='BUTTON'&&(k==='Enter'||k==='Space'))return;
   if(e.repeat)return;
   if(k==='KeyM')g.soundToggle();
   if(k==='KeyF')fullscreen();
   if(k==='Enter'&&g.state==='done')g.start(g.lastAuto);
   return
  }
  if(k==='KeyB'&&g.state==='home'&&!e.repeat){g.mail.archive();return}
  if(k==='Escape'){e.preventDefault();if(!e.repeat)g.escape();return}
  if(e.target.tagName==='INPUT'&&['prefs','photo'].includes(g.state)&&!(k==='Space'&&g.state==='photo')&&['Space','ArrowRight','ArrowLeft','ArrowUp','ArrowDown','Enter'].includes(k))return;
  if(e.target.tagName==='BUTTON'&&(k==='Enter'||k==='Space')&&e.target.matches(':focus-visible'))return;
  if(g.state==='load')return;
  const steer=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyW','KeyS','KeyA','KeyD','Space'].includes(k);
  if(steer)e.preventDefault();
  if(e.repeat)return;
  if(g.state==='home'&&['ArrowLeft','ArrowRight'].includes(k))g.selectRide((g.route+(k==='ArrowLeft'?3:1))%4,g.model);
  else if(g.state==='home'&&/^Digit[123]$/.test(k))g.selectRide(g.route,+k.slice(-1)-1);
  else if(g.state==='home'&&(k==='Enter'||k==='KeyW'||k==='ArrowUp'))g.start(false);
  else if(g.state==='home'&&k==='KeyT')g.start(true);
  else if(g.state==='done'&&k==='Enter')g.start(g.lastAuto);
  else if(k==='KeyF')fullscreen();
  else if(k==='KeyM')g.soundToggle();
  else if(k==='KeyP')g.togglePhoto();
  else if(k==='KeyC'&&g.state==='drive')g.nextLens();
  else if(g.state==='photo'&&k==='KeyC')g.focusPal();
  else if(g.state==='photo'&&g.lens.subject!=null&&['ArrowLeft','ArrowRight'].includes(k))g.focusPal(k==='ArrowLeft'?-1:1);
  else if(k==='KeyH'&&g.state==='drive')document.body.classList.toggle('clean');
  else if(k==='KeyT'&&g.state==='drive')g.switchCruise();
  else if(k==='KeyV'&&g.state==='drive'){
   if(!g.cruise)g.switchCruise(true);
   g.lens.set(4);g.notify('巡游运镜',1500)
  }
  else if(k==='KeyR'&&g.state==='drive')g.recenter();
  else if(k==='KeyL'&&g.state==='drive'){g.head=!g.head;g.notify(g.head?'车灯已开启':'车灯已关闭');g.store()}
  else if(k==='Enter'&&g.state==='pause')g.escape();
  else if(k==='Space'&&g.state==='photo')g.takePhoto();
  if(g.state==='drive'&&steer){this.keys.add(k);g.touchDrive()}
 }
 pad(){
  let g=this.game,control={steer:0,gas:0,slow:0,stop:false};
  let pad;
  try{pad=Array.from(navigator.getGamepads?.()||[]).find(p=>p?.connected)}catch(e){}
  if(!pad)return control;
  let pressed=i=>{let down=!!pad.buttons[i]?.pressed;let trigger=down&&!this.buttons[i];this.buttons[i]=down;return trigger};
  if(pressed(9))g.escape();
  let left=pressed(14),right=pressed(15),lb=pressed(4),rb=pressed(5);
  if(g.state==='home'&&(left||right))g.selectRide((g.route+(left?3:1))%4,g.model);
  if(g.state==='home'&&(lb||rb))g.selectRide(g.route,(g.model+(lb?2:1))%3);
  if(pressed(0)){if(g.state==='home'||g.state==='done')g.start(false);else if(g.state==='pause')g.escape()}
  if(pressed(1)&&['pause','prefs','photo','album','reading','done'].includes(g.state))g.escape();
  const topAction=pressed(3);
  if(topAction&&g.state==='drive')g.nextLens();if(pressed(2)&&g.state==='drive')g.switchCruise();
  let stick=pad.axes[0]||0;
  if(abs(stick)>.14)control.steer=clamp((abs(stick)-.14)/.86)*sign(stick);
  if(pad.buttons[14]?.pressed||pad.buttons[15]?.pressed)control.steer=pad.buttons[14].pressed?-1:1;
  control.gas=pad.buttons[7]?.value||0;control.slow=pad.buttons[6]?.value||0;
  if(control.gas<.06)control.gas=0;if(control.slow<.06)control.slow=0;
  control.stop=!!pad.buttons[4]?.pressed;
  return control
 }
 sample(){
  let k=this.keys,h=this.held,i=this.pad();
  if(k.has('KeyA')||k.has('ArrowLeft')||h.left)i.steer=-1;
  if(k.has('KeyD')||k.has('ArrowRight')||h.right)i.steer=1;
  if(k.has('KeyW')||k.has('ArrowUp')||h.gas)i.gas=1;
  if(k.has('KeyS')||k.has('ArrowDown')||h.slow)i.slow=1;
  i.stop||=k.has('Space');return i
 }
}
function bindInterface(game){
 $all('[data-ico]').forEach(e=>e.innerHTML=icon(e.dataset.ico));
 let click={
  go:()=>game.start(false),tour:()=>game.start(true),pref:()=>game.preferences(),settings:()=>game.preferences(),close:()=>game.escape(),
  sound:()=>game.soundToggle(),expand:fullscreen,rest:()=>game.pause(),resume:()=>game.escape(),shoot:()=>game.togglePhoto(),
  palToggle:()=>game.focusPal(),prevPal:()=>game.focusPal(-1),nextPal:()=>game.focusPal(1),
  returnPhoto:()=>game.togglePhoto(),lens:()=>game.nextLens(),savePhoto:()=>game.takePhoto(),resetLens:()=>game.resetPhoto(),
  leave:()=>game.home(),backHome:()=>game.home(),again:()=>game.start(game.lastAuto),restart:()=>game.start(game.cruise),
  pilot:()=>game.switchCruise(),pilotMini:()=>game.switchCruise(),swap:()=>{game.escape();game.switchCruise()},retry:()=>location.reload()
 };
 for(let id of Object.keys(click))$(id).onclick=e=>{e.currentTarget.blur();click[id]()};
 for(let id of ['gfx','lighting','display'])$all('#'+id+' button').forEach(b=>b.onclick=()=>{
  let value=+b.dataset.v;
  if(id==='gfx')game.detail(value);
  else if(id==='display'){game.display=value;setDisplay(game)}
  else{game.light=value;game.preview?.resize()}
  selected(id,value);game.dirty=true;game.store()
 });
 selected('gfx',game.quality);selected('lighting',game.light);
 const slider=(id,key,scale=100)=>{
  putSlider(id,round(game[key]*scale));
  $(id).oninput=()=>{
   game[key]=+$(id).value/scale;putSlider(id,+$(id).value);
   if(id.includes('Level')){game.muted=false;game.audio.init();game.audio.update(true);game.setSoundIcon()}
   if(!id.includes('Level'))game.dirty=true;
   if(game.state==='prefs')game.store()
  }
 };
 slider('focusRange','dof');slider('musicLevel','music');slider('airLevel','air');slider('palLevel','palVolume');slider('ev','exposure');slider('aperture','dof');
 $('focal').oninput=()=>{game.lens.refocus=+($('focal').value)/100;putSlider('focal',round(game.lens.refocus*100));game.dirty=true};
 for(let [id,key] of [['target60','target60'],['showFps','showFps'],['helpSteer','assisted'],['useTouch','touch'],['lamps','head']]){
  $(id).checked=game[key];
  $(id).onchange=()=>{game[key]=$(id).checked;if(key==='target60'){game.meter.restart();game.renderer.fit()}game.dirty=true;game.store();game.readout()}
 }
 document.addEventListener('fullscreenchange',()=>setIcon('expand',document.fullscreenElement?'collapse':'expand'));
 window.addEventListener('resize',()=>{setDisplay(game);if(game.renderer&&game.loaded){game.renderer.fit();game.dirty=true}});
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&game.state==='drive')game.pause();
  game.audio?.visibility()
 });
 if(!document.fullscreenEnabled)$('expand').hidden=true;
 game.setSoundIcon()
}
