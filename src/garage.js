// First frames are rendered by this same camera with all three meshes,
// four locations and both light settings. Decode just the current aspect
// and lighting, not all 48 variants, while the home scene is being built.
class GaragePreview{
 constructor(game){
  this.game=game;this.frame=$('garageFrame');this.pics=new Map();this.version=0;
  this.resize()
 }
 resize(){
  const aspect=innerWidth/innerHeight,view=homeLens(aspect,this.game.route===NIGHT);
  const scene=(view.tall?'P':'W')+(this.game.light?1:0);
  const style=this.frame.style;
  style.setProperty('--anchor-x',100*view.x+'%');style.setProperty('--anchor-y',100*view.y+'%');
  style.setProperty('--plate-w',Math.ceil(view.w*innerHeight+1)+'px');
  style.setProperty('--plate-h',Math.ceil(view.h*innerHeight+1)+'px');
  if(scene!==this.scene){
   this.pics.clear();this.scene=scene;
   if(!REVIEW){
    const keys=ROUTES.flatMap((r,i)=>FLEET.map((m,j)=>''+i+j));
    // Start with the two other cars in the selected location.
    const {route,model}=this.game;
    keys.sort((a,b)=>(a[0]!=route)-(b[0]!=route)||(a[1]!=model)-(b[1]!=model));
    this.ready=concurrent(keys,3,key=>scene===this.scene?this.picture(key).promise:null)
   }
  }
  if(this.game.switching)this.show()
 }
 picture(key){
  if(this.pics.has(key))return this.pics.get(key);
  const pic=new Image(),record={pic,ok:false},file='visit'+this.scene+key+'.webp';
  pic.alt='';pic.decoding='async';pic.draggable=false;
  pic.src=artURL(this.game.images[file]);
  record.promise=pic.decode().then(()=>{record.ok=true},()=>{record.ok=pic.naturalWidth>0});
  this.pics.set(key,record);return record
 }
 show(){
  const {route,model}=this.game,seq=++this.version,key=''+route+model;
  const record=this.picture(key);
  const apply=()=>{
   if(this.version!==seq||!record.ok)return;
   if(this.frame.firstChild!==record.pic)this.frame.replaceChildren(record.pic);
   this.frame.dataset.ride=key;this.frame.classList.add('present')
  };
  if(record.ok)apply();else record.promise.then(apply)
 }
 hide(){
  this.version++;
  this.frame.classList.remove('present')
 }
}
function artURL(file){
 return file.startsWith('./')?file:'data:image/webp;base64,'+file
}
// Keep the feedback inside the credit so it never covers the title or driving HUD.
function bindCreator(){
 const button=$('creator'),status=$('creatorStatus');
 let clear;
 button.onclick=async()=>{
  const name=$('creatorName').textContent;
  let copied=false;
  if(navigator.clipboard?.writeText){
   try{await navigator.clipboard.writeText(name);copied=true}catch{}
  }else{
   // Local files and older in-car browsers may lack the Clipboard API.
   const field=document.createElement('input');
   field.readOnly=true;field.value=name;field.style.cssText='position:fixed;left:0;top:0;opacity:0;pointer-events:none;user-select:text';
   document.body.appendChild(field);
   try{field.select();copied=document.execCommand('copy')}catch{}
   finally{field.remove();button.focus({preventScroll:true})}
  }
  clearTimeout(clear);
  if(document.body.dataset.page!=='home')return;
  status.textContent=copied?'已复制':'复制未成功';
  button.classList.add('feedback');
  clear=setTimeout(()=>{button.classList.remove('feedback');status.textContent=''},1450)
 }
}
function bindGarage(game,files){
 bindCreator();
 game.images=files;game.preview=new GaragePreview(game);
 const select=(container,row,v,label)=>{
  let b=document.createElement('button');b.dataset.v=v;b.setAttribute('aria-label',label);
  b.onclick=()=>{b.blur();if(game.state==='home')game.selectRide(...row())};
  $(container).appendChild(b);return b
 };
 FLEET.forEach((m,i)=>{
  const b=select('fleet',()=>[game.route,i],i,m.name+' '+m.edition);
  b.innerHTML='<span>'+m.name+'</span><small>'+m.edition+'</small>'
 });
 ROUTES.forEach((r,i)=>{
  const b=select('postcards',()=>[i,game.model],i,r.name);
  b.innerHTML='<img alt=""><div class="caption"><small>0'+(i+1)+'</small><span>'+r.name+'</span></div>';
  b.firstElementChild.src=artURL(files['post'+i+'.webp'])
 });
 for(let id of ['coverInk']){
  let e=$(id);
  e.onload=()=>e.parentNode.classList.add('inkReady');
  e.onerror=()=>e.parentNode.classList.remove('inkReady')
 }
 $('coverInk').src=artURL(files['arrival.webp']);
 updateGarage(game);setDisplay(game)
}
function updateGarage(game){
 const r=ROUTES[game.route],m=FLEET[game.model];
 selected('postcards',game.route);selected('fleet',game.model);
 document.body.dataset.route=r.key;
 const write=(id,t)=>$(id).textContent=t;
 write('stamp',r.eyebrow.toUpperCase());write('headline',r.lead);
 write('homeTitle',GAME_NAME);write('loadingTitle',GAME_NAME);
 write('postmark',r.to+' 已签收');
 write('stampDistance',[458,433,437,451][game.route]+' m');

 $('view').setAttribute('aria-label','驾驶理想 '+m.name+' '+m.edition+'，从'+r.name+'前往'+r.to);
 $all('#lighting button').forEach((b,i)=>b.textContent=r.lights[i]);
 write('versionLine',r.name+'　·　理想 '+m.name+' '+m.edition+'　·　车顶同行版 2.3.1');
 setIcon('sprig',game.route===0?'sprig':game.route===1?'mail':'ridge')
}
function setDisplay(game){
 game.preview?.resize();
 const aspect=innerWidth/innerHeight,wide=aspect>=2.35;
 const pos=!wide?2:(game.display||((aspect>=3.14)?3:2));
 game.side=pos-2;
 document.body.dataset.seat=['','left','center','right'][pos];
 $('displayRow').hidden=!wide;
 selected('display',game.display);
 game.dirty=true
}
function offsetView(cam,x=0,y=0){
 if(x||y){
  cam.proj[8]=x;cam.proj[9]=y;
  cam.m=mm(cam.proj,cam.view)
 }
 return cam
}
