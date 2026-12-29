// The online build streams only the selected route and the selected car.
// The download carries exactly the same bytes in an offline dictionary.
async function assetBytes(source){
 if(source instanceof Uint8Array)return source;
 if(!source)throw Error('资源信息缺失');
 if(!source.startsWith('./'))return getBytes(source);
 const req=async()=>{
  let res=await fetch(source,{cache:'default'});
  if(!res.ok)throw Error('读取失败 '+res.status+' '+source);
  return new Uint8Array(await res.arrayBuffer())
 };
 try{return await req()}catch{return await req()}
}
const GAME_NAME='你的理想来信，请查收';
const ROUTES=[
 {key:'forest',name:'晨露林道',title:GAME_NAME,eyebrow:'A letter for you',to:'溪畔小屋',lead:'和理想同学一起，把信送到溪畔小屋。',received:'谢谢你来。屋里刚好煮了茶。',areas:['晨露林道','蕨叶坡','听溪桥','野花谷','杉树林','溪畔小屋'],lights:['雨后晨光','林间夕照'],textures:'bark barkn bark2 bark2n boards boardsn debris debrisn fern fernn leaf litter littern loam loamn moss rock rockn root rootn shrub shrubn stump stumpn velvet velvetn sky canopy'},
 {key:'hk',name:'香港雨夜',title:GAME_NAME,eyebrow:'Hong Kong after rain',to:'海旁邮局',lead:'跟着小黄鸭雨帽，去海旁邮局收信。',received:'窗边留着灯，也留了一份热菠萝包。',areas:['春秧街','北角道','英皇道','电车站','糖水道','海旁邮局'],lights:['霓虹细雨','深夜骤雨'],textures:'street streetn wall walln canopy arcade'},
 {key:'coast',name:'落日沙滩',title:GAME_NAME,eyebrow:'Letters by the sea',to:'白沙灯塔',lead:'戴草帽的理想同学，陪你去白沙灯塔。',received:'潮水涨起来了，正好赶上灯塔亮起。',areas:['珊瑚湾','棕榈滩','风帆角','贝壳湾','潮汐栈桥','白沙灯塔'],lights:['金色海岸','落日余晖'],textures:'sand sandn shore shoren rock rockn boards boardsn bark barkn velvet velvetn sunset'},
 {key:'snow',name:'雪岭松林',title:GAME_NAME,eyebrow:'First snow in the pines',to:'雪岭驿站',lead:'和理想同学穿过雪松，去山顶收信。',received:'进来暖暖手吧，壁炉的火还没熄。',areas:['雪岭松林','桦木坡','白鹿谷','冰湖弯','风雪山口','雪岭驿站'],lights:['雪后初晴','蓝调暮雪'],textures:'powder powdern rock rockn boards boardsn bark2 bark2n velvet velvetn alpine'}
];
const FLEET=[
 {key:'mega',name:'MEGA',edition:'Home',mesh:'home',plate:'plate',rad:.375,base:3.3,count:2513879},
 {key:'i6',name:'i6',edition:'Max',mesh:'i6',plate:'i6plate',rad:.38451,base:3,count:246820},
 {key:'l9',name:'L9',edition:'Livis',mesh:'livis',plate:'livisplate',rad:.40617,base:3.125,count:301827}
];
let MAP=0;
const NIGHT=1,COAST=2,WINTER=3;
const current=()=>ROUTES[MAP];
function parseChoice(key,items,value=0){
 const tag=new URLSearchParams(location.search).get(key);
 let requested=items.findIndex(o=>o.key===tag);
 return requested>=0?requested:Number.isInteger(value)&&items[value]?value:0
}
async function concurrent(items,n,work){
 let pos=0;
 await Promise.all(Array.from({length:min(n,items.length)},async()=>{
  for(;;){
   const j=pos++;
   if(j>=items.length)return;
   await work(items[j])
  }
 }))
}
