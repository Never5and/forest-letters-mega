// The display counter uses real animation-frame intervals. GPU timestamps
// are optional: Android WebViews often do not expose disjoint timer queries.
class FrameMeter{
 constructor(app){
  this.app=app;this.pending=[];this.gpu=[];this.newTrip();
  this.reset()
 }
 newTrip(){
  this.trip={frames:0,ms:0,slow:0,highest:0,bins:new Uint32Array(2001)};
  this.prevTick=0
 }
 measure(t){
  const r=this.r,entry=this.trip;
  if(this.app.quality===3&&!r.id&&!r.fullCar){this.prevTick=0;return}
  if(this.prevTick&&t>this.prevTick){
   const ms=t-this.prevTick;
   entry.frames++;entry.ms+=ms;entry.highest=max(entry.highest,ms);
   entry.bins[min(2000,round(ms*10))]++;
   if(ms>25)entry.slow++
  }
  this.prevTick=t
 }
 summary(){
  const h=this.trip;
  if(!this.app.showFps||h.frames<15)return '';
  let i=0,n=ceil(h.frames*.95);
  while(i<h.bins.length-1&&(n-=h.bins[i])>0)i++;
  const tier=['流畅','均衡','精细','原模'][this.app.quality];
  return tier+'　平均 '+(h.frames*1000/h.ms).toFixed(1)+' FPS　P95 '+(i===2000?'≥':'')+(i*.1).toFixed(1)+' ms'
 }
 readTrip(){
  const value=this.summary();
  for(let id of ['finishPerf','pausePerf']){
   let el=$(id);
   el.hidden=!value;el.textContent=value;
   el.title=value?this.trip.frames+' 帧中有 '+this.trip.slow+' 帧超过 25 ms，最长一帧 '+this.trip.highest.toFixed(1)+' ms':''
  }
 }
 setup(r,mobile){
  this.r=r;this.mobile=mobile;
  this.ext=r.g.getExtension('EXT_disjoint_timer_query_webgl2');
  this.restart()
 }
 restart(){
  const a=this.app,r=this.r;
  if(!r)return;
  this.newTrip();r.eco=!!(a.target60&&this.mobile);r.scaleFactor=1;
  this.resizePending=false;this.settleUntil=0;this.lastResize=0;this.slack=0;this.slow=0;
  this.reset()
 }
 reset(){
  this.prevTick=0;this.timestamp=0;this.samples=0;this.fps=0;this.gaps=0;this.late=0;
  this.gpu.length=0;
  if(this.r)for(let q of this.pending)this.r.g.deleteQuery(q);
  this.pending.length=0
 }
 begin(){
  const a=this.app,r=this.r,e=this.ext;
  if(!e||!a.target60||a.state!=='drive'||r.frame%4)return;
  const g=r.g,Q=this.pending;
  if(g.getParameter(e.GPU_DISJOINT_EXT)){
   for(let q of Q)g.deleteQuery(q);
   Q.length=0;this.gpu.length=0
  }
  while(Q.length&&g.getQueryParameter(Q[0],g.QUERY_RESULT_AVAILABLE)){
   let q=Q.shift(),ms=g.getQueryParameter(q,g.QUERY_RESULT)/1e6;g.deleteQuery(q);
   if(ms>.07&&ms<500)this.gpu.push(ms)
  }
  if(Q.length<5){
   const q=g.createQuery();
   if(q){g.beginQuery(e.TIME_ELAPSED_EXT,q);this.active=q}
  }
 }
 record(t,elapsed){
  const a=this.app,r=this.r,e=this.ext;
  if(this.active){
   r.g.endQuery(e.TIME_ELAPSED_EXT);this.pending.push(this.active);this.active=null
  }
  if(a.state!=='drive')return;
  this.measure(t);
  if(!this.timestamp||elapsed>.38){this.timestamp=t;this.samples=this.gaps=this.late=0;return}
  this.samples++;if(elapsed>.0193)this.late++;
  if(elapsed>.0251)this.gaps++;
  const span=t-this.timestamp;
  if(span<800||this.samples<6)return;
  const fps=this.fps=1000*this.samples/span;
  const fraction=this.late/this.samples,drop=this.gaps/this.samples;
  const data=this.gpu.sort((a,b)=>a-b);
  let gpu=data.length>=4?data[floor(data.length*.76)]:0;
  this.gpuMs=gpu;this.gpu.length=0;
  this.timestamp=t;this.samples=this.late=this.gaps=0;
  if(a.showFps)$('liveFps').textContent=fps.toFixed(1)+' FPS　'+r.width+' × '+r.height;
  if(!a.target60||a.capturing||t<this.settleUntil||a.elapsed<.98)return;
  // The interval test also handles CPU-bound frames and missing GPU timers.
  const overloaded=fps<54.8&&(fraction>.105||drop>.092)||gpu>16.8&&fps<58.3;
  const severe=fps<43&&fraction>.26;
  const headroom=fps>58.55&&drop<.03&&(!gpu||gpu<11.65);
  this.slack=headroom?this.slack+1:0;this.slow=overloaded?this.slow+1:0;
  if((severe||this.slow>=2)&&t-this.lastResize>980){
   if(!r.eco){
    r.eco=true;
    this.rebalance(t,severe?.88:1)
   }else{
    let scale=r.scaleFactor||1;
    // Keep full-fidelity geometry, material maps and shadow atlases at every step.
    const floorScale=[.8,.706,.615][r.quality];
    if(scale>floorScale+.004)this.rebalance(t,max(floorScale,scale*(severe?.835:.912)))
   }
  }else if(this.slack>=(gpu?6:13)&&t-this.lastResize>5200){
   if(r.scaleFactor<.987)this.rebalance(t,min(1,r.scaleFactor*1.082));
   else if(!this.mobile&&r.eco&&gpu&&gpu<8.4){r.eco=false;this.rebalance(t,1)}
  }
 }
 rebalance(t,scale){
  this.slow=this.slack=0;
  // Applying fit() between drawing and compositing would clear that frame.
  // Allocate the new framebuffer just before drawing the next one.
  this.r.scaleFactor=scale;this.resizePending=true;
  this.settleUntil=t+1450;this.lastResize=t;
  this.app.dirty=true
 }
}
