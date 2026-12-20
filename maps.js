// ================= マップ生成・オブジェクト配置 =================
const CHESTS=[
  {id:'sword',      map:'world',  x:4, y:3, item:'sword',      base:T.GRASS},
  {id:'lamp',       map:'world',  x:69,y:27,item:'lamp',       base:T.FLOOR},
  {id:'med1',       map:'world',  x:71,y:27,item:'medicine',   base:T.FLOOR},
  {id:'shield',     map:'world',  x:74,y:42,item:'shield',     base:T.GRASS},
  {id:'ruby',       map:'world',  x:3, y:26,item:'ruby',       base:T.GRASS},
  {id:'bracer',     map:'world',  x:3, y:44,item:'bracer',     base:T.SAND},
  {id:'bow',        map:'world',  x:72,y:18,item:'bow',        base:T.GRASS},
  {id:'flame_sword',map:'world',  x:25,y:2, item:'flame_sword',base:T.GRASS},
  {id:'magic_ring', map:'world',  x:43,y:18,item:'magic_ring', base:T.GRASS,hidden:1},
  {id:'cross',      map:'dungeon',x:36,y:4, item:'cross',      base:T.FLOOR},
  {id:'med2',       map:'dungeon',x:4, y:19,item:'medicine',   base:T.FLOOR},
];

const FAIRY_TREE={x:5,y:15};
const DEAD_TREES=[{id:'dt_north',map:'world',x:25,y:4,base:T.GRASS}];
const BEE_TREES=[
  {id:'bt1',map:'world',x:24,y:15,reward:null},
  {id:'bt2',map:'world',x:34,y:16,reward:'medicine'},
  {id:'bt3',map:'world',x:29,y:20,reward:null},
];
const BRIDGE_TILES=[[60,5],[61,5],[62,5],[60,6],[61,6],[62,6],[60,7],[61,7],[62,7]];

function makeMap(w,h,fill){return{w,h,t:new Uint8Array(w*h).fill(fill)}}
function setT(m,x,y,v){if(x>=0&&y>=0&&x<m.w&&y<m.h)m.t[y*m.w+x]=v}
function getT(m,x,y){if(x<0||y<0||x>=m.w||y>=m.h)return -1;return m.t[y*m.w+x]}
function rect(m,x1,y1,x2,y2,v){for(let y=y1;y<=y2;y++)for(let x=x1;x<=x2;x++)setT(m,x,y,v)}
function outline(m,x1,y1,x2,y2,v){for(let x=x1;x<=x2;x++){setT(m,x,y1,v);setT(m,x,y2,v)}for(let y=y1;y<=y2;y++){setT(m,x1,y,v);setT(m,x2,y,v)}}
function path(m,pts,v){for(let i=0;i<pts.length-1;i++){let[x,y]=pts[i];const[x2,y2]=pts[i+1];setT(m,x,y,v);while(x!==x2||y!==y2){x+=Math.sign(x2-x);y+=Math.sign(y2-y);setT(m,x,y,v)}}}
function region(m,x1,y1,x2,y2,fn){for(let y=y1;y<=y2;y++)for(let x=x1;x<=x2;x++){const v=fn(x,y,getT(m,x,y));if(v!==undefined)setT(m,x,y,v)}}

function buildWorld(){
  const R=mulberry32(1984);
  const m=makeMap(80,48,T.GRASS);
  region(m,0,0,79,47,()=>{const r=R();return r<0.05?T.FLOWER:r<0.08?T.TREE:T.GRASS});
  // [0,0] 暗い森 (剣)
  region(m,1,1,19,11,()=>R()<0.6?T.TREE:T.GRASS);
  path(m,[[10,11],[10,7],[4,7],[4,3]],T.GRASS);
  path(m,[[10,7],[19,7]],T.GRASS);
  rect(m,3,2,5,4,T.GRASS);
  // [1,0] 北の岩山 (枯れ木で塞がれた炎の剣の隠し部屋)
  region(m,20,1,39,4,()=>R()<0.7?T.ROCK:T.GRASS);
  region(m,20,5,39,6,(x,y,v)=>R()<0.25?T.ROCK:v);
  rect(m,20,7,21,7,T.GRASS);
  rect(m,23,1,27,4,T.ROCK);
  rect(m,24,2,26,3,T.GRASS);
  setT(m,25,4,T.DEAD_TREE);
  rect(m,24,5,26,6,T.GRASS);
  // [2,0] 北の平原
  region(m,40,1,59,11,(x,y,v)=>R()<0.06?T.TREE:v);
  path(m,[[50,13],[50,6],[59,6]],T.SAND);
  // [3,0] 魔竜の島
  region(m,63,1,78,11,()=>R()<0.1?T.TREE:T.SAND);
  rect(m,60,1,62,14,T.WATER); rect(m,60,12,78,14,T.WATER);
  rect(m,66,2,75,8,T.WALL); setT(m,70,8,T.DOOR); rect(m,68,9,72,10,T.SAND);
  rect(m,63,5,65,7,T.SAND); path(m,[[65,6],[65,9],[68,9]],T.SAND);
  rect(m,56,5,59,7,T.SAND);
  // [0,1] ローパーの森
  region(m,1,12,19,23,()=>R()<0.35?T.TREE:T.GRASS);
  path(m,[[10,12],[10,23]],T.GRASS); path(m,[[1,18],[19,18]],T.GRASS); path(m,[[5,18],[5,16]],T.GRASS);
  setT(m,FAIRY_TREE.x,FAIRY_TREE.y,T.TREE);
  // [1,1] 草原 (揺れる蜂の木)
  for(const bt of BEE_TREES){rect(m,bt.x-1,bt.y-1,bt.x+1,bt.y+1,T.GRASS);setT(m,bt.x,bt.y,T.BEE_TREE)}
  // [2,1] 妖精の湖 (ほとりに隠し宝箱: 魔力の指輪)
  region(m,40,12,59,23,(x,y,v)=>{const dx=(x-50)/6.5,dy=(y-18)/4.2,d=dx*dx+dy*dy;if(d<1)return T.WATER;if(d<1.7)return T.GRASS;return v});
  rect(m,42,17,44,19,T.GRASS);
  // [3,1] 東の川岸 (狩人の弓)
  region(m,63,15,78,23,(x,y,v)=>R()<0.1?T.TREE:v);
  rect(m,71,17,73,19,T.GRASS);
  // [0,2] 古い墓地
  rect(m,1,24,19,35,T.GRASS);
  outline(m,2,25,17,34,T.TREE);
  setT(m,17,29,T.GRASS);setT(m,17,30,T.GRASS);setT(m,9,25,T.GRASS);setT(m,10,25,T.GRASS);
  for(const gx of [5,7,12,14])for(const gy of [27,29,32])setT(m,gx,gy,T.GRAVE);
  // [1,2] 始まりの草原
  rect(m,28,28,32,32,T.GRASS);
  path(m,[[30,32],[30,36]],T.GRASS);
  // [2,2] 東の草原
  region(m,40,24,59,35,(x,y,v)=>R()<0.05?T.TREE:v);
  // [3,2] 森の祠
  rect(m,64,24,74,32,T.GRASS);
  outline(m,66,26,72,30,T.HOUSE); rect(m,67,27,71,29,T.FLOOR); setT(m,69,30,T.FLOOR);
  path(m,[[70,32],[70,36]],T.GRASS);
  // [0,3] 西の砂漠
  region(m,1,36,19,46,()=>R()<0.08?T.CACTUS:T.SAND);
  rect(m,2,43,4,45,T.SAND);
  // [1,3] 岩の丘 (洞窟)
  region(m,20,36,39,46,()=>R()<0.45?T.ROCK:T.GRASS);
  path(m,[[30,36],[30,41]],T.GRASS);
  rect(m,29,43,31,43,T.ROCK); setT(m,29,42,T.ROCK); setT(m,31,42,T.ROCK); setT(m,30,42,T.CAVE);
  // [2,3] 南の砂漠
  region(m,40,36,59,46,()=>R()<0.06?T.CACTUS:T.SAND);
  // [3,3] 南の山脈
  region(m,60,36,78,46,()=>R()<0.55?T.ROCK:T.GRASS);
  path(m,[[70,36],[70,42],[74,42]],T.GRASS); rect(m,73,41,75,43,T.GRASS);
  outline(m,0,0,79,47,T.ROCK);
  return m;
}

function buildDungeon(){
  const m=makeMap(40,24,T.WALL);
  [[1,1,7,6],[11,2,17,8],[23,1,30,5],[33,2,38,9],[2,14,9,21],[13,13,19,18],[24,14,37,21]].forEach(r=>rect(m,r[0],r[1],r[2],r[3],T.FLOOR));
  [[[7,4],[11,4]],[[17,3],[23,3]],[[30,4],[33,4]],[[4,6],[4,14]],[[9,16],[13,16]],[[15,8],[15,13]],[[19,17],[24,17]],[[36,9],[36,14]]].forEach(c=>path(m,c,T.FLOOR));
  for(const [x,y] of [[27,16],[27,19],[31,16],[31,19],[14,4],[16,6]])setT(m,x,y,T.WALL);
  setT(m,2,2,T.STAIRS);
  return m;
}

function buildCastle(){
  const m=makeMap(20,12,T.WALL);
  rect(m,1,1,18,10,T.FLOOR);
  for(const [x,y] of [[4,3],[4,7],[15,3],[15,7]])setT(m,x,y,T.WALL);
  setT(m,10,11,T.STAIRS);
  return m;
}
