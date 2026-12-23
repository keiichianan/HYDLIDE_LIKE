// ================= 5x5 野外マップ・水抜き地形変化・4部屋魔竜の城 (Phase 4) =================
const CHESTS=[
  // フィールド宝箱
  {id:'cross',      map:'world',    x:15,y:14,item:'cross',      base:T.GRASS},
  {id:'bracer',     map:'world',    x:25,y:2, item:'bracer',     base:T.GRASS},
  {id:'med_tower',  map:'world',    x:44,y:4, item:'medicine',   base:T.GRASS},
  {id:'magic_ring', map:'world',    x:43,y:18,item:'magic_ring', base:T.GRASS,hidden:1},
  {id:'gold_river', map:'world',    x:72,y:18,gold:120,          base:T.GRASS},
  {id:'gem_yellow', map:'world',    x:3, y:26,item:'gem_yellow', base:T.GRASS,locked:1},
  {id:'ruby',       map:'world',    x:15,y:32,item:'ruby',       base:T.GRASS},
  {id:'key_mtn',    map:'world',    x:93,y:42,item:'key',        base:T.GRASS},
  {id:'med_desert', map:'world',    x:4, y:54,item:'medicine',   base:T.SAND},
  {id:'gem_red',    map:'world',    x:90,y:50,item:'gem_red',    base:T.GRASS},
  {id:'tome_flash', map:'world',    x:95,y:55,item:'tome_flash', base:T.GRASS,locked:1},
  {id:'light_sword',map:'world',    x:97,y:4, item:'light_sword',base:T.SAND},
  // Phase 4: 水抜き後の湖底 & 東の孤島 (クラーケン報酬)
  {id:'dragon_ring',map:'world',    x:50,y:18,item:'dragon_ring',base:T.LAKEBED,spawnFlag:'drained'},
  {id:'med_lake',   map:'world',    x:47,y:17,item:'medicine',   base:T.LAKEBED,spawnFlag:'drained'},
  {id:'hero_crown', map:'world',    x:94,y:18,item:'hero_crown', base:T.GRASS,  spawnFlag:'krakenDead'},
  // ダンジョン宝箱 (Phase 2)
  {id:'lamp',       map:'church',   x:34,y:5, item:'lamp',       base:T.FLOOR,spawnFlag:'vampireDead'},
  {id:'sword',      map:'wisp_cave',x:35,y:5, item:'sword',      base:T.FLOOR},
  {id:'key_cave',   map:'wisp_cave',x:35,y:7, item:'key',        base:T.FLOOR},
  {id:'shield',     map:'tunnel',   x:18,y:6, item:'shield',     base:T.FLOOR,spawnFlag:'ladyReward'},
  {id:'gem_blue',   map:'tunnel',   x:22,y:6, item:'gem_blue',   base:T.FLOOR,spawnFlag:'goldReward'},
  // 幻の表裏迷宮 (Phase 3)
  {id:'key_lab1',   map:'labyrinth',x:16,y:3, item:'key',        base:T.FLOOR},
  {id:'sky_key',    map:'labyrinth',x:30,y:8, item:'sky_key',    base:T.FLOOR,realOf7:1},
  {id:'gold_lab',   map:'labyrinth',x:16,y:15,gold:200,          base:T.FLOOR},
  {id:'key_lab2',   map:'labyrinth',x:16,y:20,item:'key',        base:T.FLOOR},
  {id:'sun_amulet', map:'labyrinth',x:36,y:19,item:'sun_amulet', base:T.FLOOR},
  {id:'med_lab',    map:'labyrinth',x:36,y:15,item:'medicine',   base:T.FLOOR,hidden:1},
  // 天空の塔 & 雲の浮島 (Phase 3)
  {id:'gold_tower', map:'tower',    x:33,y:3, gold:250,          base:T.FLOOR},
  {id:'key_tower',  map:'tower',    x:33,y:8, item:'key',        base:T.FLOOR},
  {id:'med_sky',    map:'sky',      x:9, y:2, item:'medicine',   base:T.SKY_FLOOR},
  {id:'sky_armor',  map:'sky',      x:30,y:2, item:'sky_armor',  base:T.SKY_FLOOR,spawnFlag:'madDragonDead'},
  // 魔竜の城 (Phase 4)
  {id:'med_castle', map:'castle',   x:35,y:3, item:'medicine',   base:T.FLOOR},
];

// 幻の表裏迷宮: 7宝箱のうち6つはダミー (SEARCHで見破れる!)
const DUMMY_CHESTS=[
  {id:'dum1',map:'labyrinth',x:26,y:3,base:T.FLOOR},
  {id:'dum2',map:'labyrinth',x:30,y:3,base:T.FLOOR},
  {id:'dum3',map:'labyrinth',x:34,y:3,base:T.FLOOR},
  {id:'dum4',map:'labyrinth',x:30,y:6,base:T.FLOOR},
  {id:'dum5',map:'labyrinth',x:26,y:8,base:T.FLOOR},
  {id:'dum6',map:'labyrinth',x:34,y:8,base:T.FLOOR},
];

// 押せる人面岩
const FACE_ROCKS=[
  {id:'fr_lab1',map:'labyrinth',x:15,y:3,tx:15,ty:2,dx:0,dy:-1,base:T.FLOOR},
  {id:'fr_lab2',map:'labyrinth',x:33,y:18,tx:34,ty:18,dx:1,dy:0,base:T.FLOOR},
];

// 表裏切替スイッチ・エレベーター起動スイッチ・水門装置(水抜き)
const SWITCHES=[
  {id:'sw_lab1', map:'labyrinth',x:6, y:6, kind:'mirror'},
  {id:'sw_lab2', map:'labyrinth',x:13,y:6, kind:'mirror'},
  {id:'sw_lab3', map:'labyrinth',x:36,y:5, kind:'mirror'},
  {id:'sw_lab4', map:'labyrinth',x:5, y:18,kind:'mirror'},
  {id:'sw_lab5', map:'labyrinth',x:11,y:18,kind:'mirror'},
  {id:'sw_lab6', map:'labyrinth',x:24,y:18,kind:'mirror'},
  {id:'sw_twr2', map:'tower',    x:26,y:5, kind:'mirror'},
  {id:'sw_elev', map:'tower',    x:43,y:2, kind:'elevator'},
  {id:'sw_drain',map:'castle',   x:30,y:5, kind:'drain'},
];

const FAIRY_TREE={x:5,y:15};
const DEAD_TREES=[
  {id:'dt_north', map:'world',x:25,y:4, base:T.GRASS},
  {id:'dt_cliff', map:'world',x:90,y:52,base:T.GRASS},
  {id:'dt_island',map:'world',x:97,y:6, base:T.SAND},
];
const BEE_TREES=[
  {id:'bt1',map:'world',x:24,y:15,reward:null},
  {id:'bt2',map:'world',x:34,y:16,reward:'medicine'},
  {id:'bt3',map:'world',x:29,y:20,reward:null},
];
const BRIDGE_TILES=[[80,5],[81,5],[82,5],[80,6],[81,6],[82,6],[80,7],[81,7],[82,7]];

const NPCS=[
  {id:'inn',  map:'world',x:45,y:29,spr:'inn',  name:'宿屋の女将'},
  {id:'shop', map:'world',x:54,y:29,spr:'shop', name:'武器・道具屋'},
  {id:'elder',map:'world',x:50,y:27,spr:'elder',name:'村の長老'},
];

const SIGNS=[
  {map:'world',    x:47,y:7, text:'「天空の塔」── 古の封印を解くには「天空の鍵」が必要。鍵はローパーの森の『幻の表裏迷宮』にあるという。'},
  {map:'world',    x:4, y:14,text:'「幻の表裏迷宮」── 水晶スイッチで表裏の壁が反転する。人面岩は正面から押せるぞ。'},
  {map:'world',    x:76,y:18,text:'「東の川と孤島の石碑」── 川向こうの孤島には海魔クラーケンと秘宝が眠る。魔竜の城の『水門装置』で湖と川を干上がらせれば渡れるという…'},
  {map:'world',    x:42,y:31,text:'← 西: 始まりの草原・古い墓地 ／ 東: 東の草原・廃教会 →'},
  {map:'world',    x:68,y:41,text:'「砂漠への地下連絡道」── 岩山に囲まれた西の砂漠へ通じる。黄金と白銀の騎士に注意。'},
  {map:'labyrinth',x:23,y:5, text:'「七つの宝箱の試練」── 本物はたったひとつ! 偽物には亡霊が潜む。SEARCHで見破れ!'},
  {map:'tower',    x:45,y:3, text:'「天空の昇降機」── 上の水晶を起動すれば、1Fと3Fを瞬時に行き来できる!'},
  {map:'castle',   x:8, y:20,text:'「魔竜の城」── 北は魔竜ヴァルガの玉座。東の翼には聖なる回復の泉と、地上の湖・川の水を抜く『水門装置』がある。'},
  {map:'castle',   x:28,y:6, text:'「古の水門装置」── 水晶を作動させると、地上の『妖精の湖』と『東の川』の水が一気に干上がる!'},
];

const PORTALS=[
  // ウィスプの洞窟 ([0,0])
  {from:'world',    x:4, y:3,  to:'wisp_cave',tx:3, ty:6, dir:'right',msgDark:1,msg:'ウィスプの洞窟に入った! 壁をすり抜ける鬼火に気をつけろ!'},
  {from:'wisp_cave',x:2, y:6,  to:'world',    tx:4, ty:4, dir:'down', msg:'暗い森へ戻った。'},
  // 幻の表裏迷宮 ([0,1] ローパーの森 北西)
  {from:'world',    x:2, y:13, to:'labyrinth',tx:3, ty:2, dir:'right',msg:'幻の表裏迷宮に入った! 青と赤の水晶壁はスイッチで切り替わるぞ!'},
  {from:'labyrinth',x:2, y:2,  to:'world',    tx:2, ty:14,dir:'down', msg:'ローパーの森へ戻った。'},
  // 天空の塔 ([2,0] 天空の塔前)
  {from:'world',    x:50,y:6,  to:'tower',    tx:10,ty:9, dir:'up',   msg:'天空の塔 1Fに入った! 最上階には雲の上の世界が広がっているという…'},
  {from:'tower',    x:10,y:10, to:'world',    tx:50,ty:7, dir:'down', msg:'天空の塔の外に出た。'},
  // 天空の塔 階段 (1F <-> 2F <-> 3F <-> 雲の浮島)
  {from:'tower',    x:17,y:2,  to:'tower',    tx:23,ty:9, dir:'right',msg:'天空の塔 2Fへ上がった!'},
  {from:'tower',    x:22,y:9,  to:'tower',    tx:16,ty:2, dir:'left', msg:'天空の塔 1Fへ降りた。'},
  {from:'tower',    x:37,y:2,  to:'tower',    tx:43,ty:9, dir:'right',msg:'天空の塔 3Fへ上がった! 昇降機を起動すれば1Fと直通になるぞ!'},
  {from:'tower',    x:42,y:9,  to:'tower',    tx:36,ty:2, dir:'left', msg:'天空の塔 2Fへ降りた。'},
  {from:'tower',    x:50,y:2,  to:'sky',      tx:4, ty:6, dir:'right',msg:'雲の上の別世界「雲の浮島」に出た! 澄んだ空気が満ちている…!'},
  {from:'sky',      x:3, y:6,  to:'tower',    tx:50,ty:3, dir:'down', msg:'天空の塔 3Fへ戻った。'},
  // ヴァンパイアの廃教会 ([4,2])
  {from:'world',    x:90,y:29, to:'church',   tx:3, ty:6, dir:'right',msg:'ヴァンパイアの廃教会に入った…不気味な気配が漂う。'},
  {from:'church',   x:2, y:6,  to:'world',    tx:90,ty:30,dir:'down', msg:'廃教会の外に出た。'},
  // 砂漠への地下連絡道 (東入口 [3,3] <-> 西出口 [1,3])
  {from:'world',    x:70,y:41, to:'tunnel',   tx:36,ty:20,dir:'left', msgDark:1,msg:'砂漠への地下連絡道に入った。西へ抜ければ孤立した砂漠へ出られる!'},
  {from:'tunnel',   x:37,y:20, to:'world',    tx:70,ty:40,dir:'up',   msg:'地下道の東側（地上）に出た。'},
  {from:'world',    x:28,y:41, to:'tunnel',   tx:3, ty:2, dir:'right',msgDark:1,msg:'地下連絡道の西口から入った。'},
  {from:'tunnel',   x:2, y:2,  to:'world',    tx:28,ty:42,dir:'down', msg:'岩山に囲まれた西の砂漠地帯に出た!'},
  // 魔竜の城 ([4,0] -> 4部屋構成の入口広間 castle:0,1)
  {from:'world',    x:90,y:8,  to:'castle',   tx:10,ty:21,dir:'up',   msg:'魔竜の城に乗り込んだ! 東の翼に回復の泉と水門装置、北に魔竜ヴァルガの玉座がある!'},
  {from:'castle',   x:10,y:22, to:'world',    tx:90,ty:9, dir:'down', msg:'魔竜の城の外に出た。'},
];

function makeMap(w,h,fill){return{w,h,t:new Uint8Array(w*h).fill(fill)}}
function setT(m,x,y,v){if(x>=0&&y>=0&&x<m.w&&y<m.h)m.t[y*m.w+x]=v}
function getT(m,x,y){if(x<0||y<0||x>=m.w||y>=m.h)return -1;return m.t[y*m.w+x]}
function rect(m,x1,y1,x2,y2,v){for(let y=y1;y<=y2;y++)for(let x=x1;x<=x2;x++)setT(m,x,y,v)}
function outline(m,x1,y1,x2,y2,v){for(let x=x1;x<=x2;x++){setT(m,x,y1,v);setT(m,x,y2,v)}for(let y=y1;y<=y2;y++){setT(m,x1,y,v);setT(m,x2,y,v)}}
function path(m,pts,v){for(let i=0;i<pts.length-1;i++){let[x,y]=pts[i];const[x2,y2]=pts[i+1];setT(m,x,y,v);while(x!==x2||y!==y2){x+=Math.sign(x2-x);y+=Math.sign(y2-y);setT(m,x,y,v)}}}
function region(m,x1,y1,x2,y2,fn){for(let y=y1;y<=y2;y++)for(let x=x1;x<=x2;x++){const v=fn(x,y,getT(m,x,y));if(v!==undefined)setT(m,x,y,v)}}

// 水抜き地形変化の対象領域: 妖精の湖 ([2,1]) と 東の川・南の入り江 ([3,1]-[4,1])
function isDrainableWater(x,y){
  if(x>=40&&x<=59&&y>=12&&y<=23)return true;       // 妖精の湖
  if(x>=78&&x<=80&&y>=15&&y<=23)return true;       // 東の川 (東の孤島の西水路)
  if(x>=80&&x<=98&&y===23)return true;             // 南の入り江 (東の孤島の南水路)
  return false;
}
function applyWorldDrain(m,drained){
  for(let y=12;y<=23;y++)for(let x=40;x<=98;x++){
    if(!isDrainableWater(x,y))continue;
    const t=getT(m,x,y);
    if(drained&&t===T.WATER)setT(m,x,y,T.LAKEBED);
    else if(!drained&&t===T.LAKEBED)setT(m,x,y,T.WATER);
  }
}

function buildWorld(){
  const R=mulberry32(19842);
  const m=makeMap(100,60,T.GRASS);
  region(m,0,0,99,59,()=>{const r=R();return r<0.045?T.FLOWER:r<0.075?T.TREE:T.GRASS});

  // --- ROW 0 ---
  region(m,1,1,19,11,()=>R()<0.55?T.TREE:T.GRASS);
  path(m,[[10,11],[10,7],[4,7],[4,4]],T.GRASS);
  path(m,[[10,7],[19,7]],T.GRASS);
  rect(m,3,2,5,2,T.ROCK);setT(m,3,3,T.ROCK);setT(m,5,3,T.ROCK);setT(m,4,3,T.CAVE);setT(m,4,4,T.GRASS);
  region(m,20,1,39,4,()=>R()<0.7?T.ROCK:T.GRASS);
  region(m,20,5,39,6,(x,y,v)=>R()<0.25?T.ROCK:v);
  rect(m,20,7,21,7,T.GRASS);
  rect(m,23,1,27,4,T.ROCK);rect(m,24,2,26,3,T.GRASS);setT(m,25,4,T.DEAD_TREE);rect(m,24,5,26,6,T.GRASS);
  region(m,40,1,59,11,(x,y,v)=>R()<0.05?T.TREE:v);
  rect(m,44,4,55,9,T.GRASS);
  rect(m,47,2,53,6,T.WALL);setT(m,50,6,T.TOWER_DOOR);setT(m,47,7,T.SIGN);
  region(m,60,1,79,11,(x,y,v)=>R()<0.05?T.TREE:v);
  path(m,[[70,11],[70,6],[79,6]],T.SAND);rect(m,76,5,79,7,T.SAND);
  // [4,0] 魔竜の島 (城の東脇に枯れ木で塞がれた「光の剣」の祠)
  region(m,83,1,98,11,()=>R()<0.08?T.TREE:T.SAND);
  rect(m,80,1,82,14,T.WATER);rect(m,80,12,98,14,T.WATER);
  rect(m,86,2,95,8,T.WALL);setT(m,90,8,T.DOOR);rect(m,88,9,92,10,T.SAND);
  rect(m,83,5,85,7,T.SAND);path(m,[[85,6],[85,9],[88,9]],T.SAND);
  rect(m,96,1,98,1,T.ROCK);rect(m,96,2,98,5,T.SAND);
  setT(m,96,6,T.ROCK);setT(m,98,6,T.ROCK);setT(m,97,6,T.DEAD_TREE);
  path(m,[[92,9],[97,9],[97,7]],T.SAND);

  // --- ROW 1 ---
  // [0,1] ローパーの森 (十字架＋妖精1＋幻の表裏迷宮入口)
  region(m,1,12,19,23,()=>R()<0.35?T.TREE:T.GRASS);
  path(m,[[10,12],[10,23]],T.GRASS);path(m,[[1,18],[19,18]],T.GRASS);path(m,[[5,18],[5,16]],T.GRASS);
  path(m,[[10,14],[15,14]],T.GRASS);rect(m,14,13,16,15,T.GRASS);
  setT(m,FAIRY_TREE.x,FAIRY_TREE.y,T.TREE);
  rect(m,1,12,3,12,T.ROCK);setT(m,1,13,T.ROCK);setT(m,3,13,T.ROCK);setT(m,2,13,T.CAVE);
  path(m,[[2,14],[2,18],[5,18]],T.GRASS);setT(m,4,14,T.SIGN);setT(m,3,14,T.GRASS);
  // [1,1] 北の草原 (蜂の木)
  for(const bt of BEE_TREES){rect(m,bt.x-1,bt.y-1,bt.x+1,bt.y+1,T.GRASS);setT(m,bt.x,bt.y,T.BEE_TREE)}
  // [2,1] 妖精の湖 (隠し宝箱: 魔力の指輪 ／ 水抜き後に湖底の秘宝「竜の護り石」!)
  region(m,40,12,59,23,(x,y,v)=>{const dx=(x-50)/6.5,dy=(y-18)/4.2,d=dx*dx+dy*dy;if(d<1)return T.WATER;if(d<1.7)return T.GRASS;return v});
  rect(m,42,17,44,19,T.GRASS);
  // [3,1] 東の川岸 (金貨120G + 水門石碑 + 東の川)
  region(m,60,12,77,23,(x,y,v)=>R()<0.08?T.TREE:v);
  rect(m,71,17,77,19,T.GRASS);setT(m,76,18,T.SIGN);
  // 東の川 (x=78..80, y=15..23) & 南の入り江 (y=23, x=80..98) -> 水抜きで干上がる!
  rect(m,78,15,80,23,T.WATER);
  rect(m,80,23,98,23,T.WATER);
  // [4,1] 東の孤島 (水抜き前は水に囲まれた孤島! 水抜き後にクラーケン＆王者の冠!)
  rect(m,81,15,98,22,T.GRASS);
  for(const [px,py] of [[85,16],[85,20],[93,16],[93,20]])setT(m,px,py,T.WALL);
  setT(m,83,16,T.FLOWER);setT(m,95,21,T.FLOWER);setT(m,96,16,T.TREE);

  // --- ROW 2 ---
  rect(m,1,24,19,35,T.GRASS);outline(m,2,25,17,34,T.TREE);
  setT(m,17,29,T.GRASS);setT(m,17,30,T.GRASS);setT(m,9,25,T.GRASS);setT(m,10,25,T.GRASS);
  for(const gx of [5,7,12,14])for(const gy of [27,29,32])setT(m,gx,gy,T.GRAVE);
  rect(m,27,27,33,33,T.GRASS);path(m,[[30,30],[41,30]],T.SAND);
  rect(m,40,24,59,35,T.GRASS);
  outline(m,41,25,58,34,T.TREE);
  setT(m,41,29,T.SAND);setT(m,41,30,T.SAND);
  setT(m,58,29,T.SAND);setT(m,58,30,T.SAND);
  setT(m,49,25,T.SAND);setT(m,50,25,T.SAND);
  setT(m,49,34,T.SAND);setT(m,50,34,T.SAND);
  path(m,[[40,30],[59,30]],T.SAND);path(m,[[50,24],[50,35]],T.SAND);
  rect(m,43,26,47,27,T.ROOF);rect(m,43,28,47,29,T.HOUSE);rect(m,44,28,46,29,T.FLOOR);setT(m,45,29,T.FLOOR);
  rect(m,52,26,56,27,T.ROOF);rect(m,52,28,56,29,T.HOUSE);rect(m,53,28,55,29,T.FLOOR);setT(m,54,29,T.FLOOR);
  setT(m,48,28,T.FLOWER);setT(m,51,28,T.FLOWER);setT(m,42,31,T.SIGN);
  path(m,[[42,29],[45,30]],T.SAND);path(m,[[41,29],[43,29]],T.SAND);
  region(m,60,24,79,35,(x,y,v)=>R()<0.05?T.TREE:v);
  path(m,[[60,30],[80,30]],T.SAND);
  rect(m,80,24,98,35,T.GRASS);
  rect(m,86,25,94,29,T.WALL);setT(m,90,29,T.CHURCH_DOOR);
  path(m,[[80,30],[90,30]],T.SAND);setT(m,84,28,T.GRAVE);setT(m,96,28,T.GRAVE);

  // --- ROW 3 ---
  region(m,1,36,19,47,()=>R()<0.07?T.CACTUS:T.SAND);
  region(m,20,36,38,47,()=>R()<0.3?T.ROCK:T.SAND);
  rect(m,26,39,30,43,T.SAND);rect(m,27,40,29,40,T.ROCK);setT(m,27,41,T.ROCK);setT(m,29,41,T.ROCK);setT(m,28,41,T.CAVE);
  path(m,[[28,42],[28,47]],T.SAND);path(m,[[19,42],[28,42]],T.SAND);
  region(m,40,36,59,47,(x,y,v)=>R()<0.06?T.TREE:v);
  path(m,[[50,36],[50,47]],T.GRASS);
  region(m,60,36,79,47,()=>R()<0.35?T.ROCK:T.GRASS);
  path(m,[[60,40],[70,40],[70,36]],T.GRASS);path(m,[[70,40],[79,40]],T.GRASS);
  rect(m,69,42,71,42,T.ROCK);setT(m,69,41,T.ROCK);setT(m,71,41,T.ROCK);setT(m,70,41,T.CAVE);setT(m,68,41,T.SIGN);
  region(m,80,36,98,47,()=>R()<0.45?T.ROCK:T.GRASS);
  path(m,[[80,40],[88,40],[88,42],[93,42]],T.GRASS);path(m,[[88,42],[88,47]],T.GRASS);
  rect(m,92,41,94,43,T.GRASS);

  // --- ROW 4 ---
  region(m,1,48,19,58,()=>R()<0.06?T.CACTUS:T.SAND);
  rect(m,3,52,16,56,T.SAND);
  for(const [rx,ry] of [[6,50],[12,50],[6,56],[12,56]])setT(m,rx,ry,T.WALL);
  region(m,20,48,38,58,()=>R()<0.07?T.CACTUS:T.SAND);
  path(m,[[19,53],[34,53]],T.SAND);
  region(m,40,48,59,58,(x,y,v)=>y>=56?T.WATER:v);
  rect(m,45,50,55,54,T.SAND);path(m,[[50,47],[50,51]],T.SAND);
  for(const [px,py] of [[46,50],[54,50],[46,54],[54,54]])setT(m,px,py,T.WALL);
  region(m,60,48,79,58,()=>R()<0.12?T.TREE:T.SWAMP);
  path(m,[[59,51],[79,51]],T.SWAMP);
  region(m,80,48,98,58,()=>R()<0.4?T.ROCK:T.GRASS);
  path(m,[[80,51],[88,51],[88,47]],T.GRASS);path(m,[[88,51],[90,54],[95,54],[95,55]],T.GRASS);
  rect(m,94,54,96,56,T.GRASS);
  rect(m,88,49,92,52,T.ROCK);rect(m,89,50,91,51,T.GRASS);setT(m,90,52,T.DEAD_TREE);rect(m,89,53,91,54,T.GRASS);

  for(let x=1;x<=39;x++)setT(m,x,35,T.ROCK);
  for(let y=35;y<=58;y++)setT(m,39,y,T.ROCK);

  outline(m,0,0,99,59,T.ROCK);
  return m;
}

function buildChurch(){
  const m=makeMap(40,12,T.WALL);
  rect(m,2,2,17,9,T.FLOOR);rect(m,22,2,37,9,T.FLOOR);
  rect(m,17,5,22,6,T.FLOOR);
  for(const [x,y] of [[6,4],[6,7],[12,4],[12,7],[26,3],[26,8],[32,3],[32,8]])setT(m,x,y,T.WALL);
  setT(m,2,6,T.STAIRS);
  return m;
}

function buildWispCave(){
  const m=makeMap(40,12,T.WALL);
  rect(m,2,2,10,9,T.FLOOR);rect(m,14,1,24,10,T.FLOOR);rect(m,28,2,37,9,T.FLOOR);
  path(m,[[10,4],[14,4]],T.FLOOR);path(m,[[10,8],[14,8]],T.FLOOR);
  path(m,[[24,3],[28,3]],T.FLOOR);path(m,[[24,8],[28,8]],T.FLOOR);
  for(const [x,y] of [[18,4],[18,7],[21,5],[31,4],[31,7]])setT(m,x,y,T.WALL);
  setT(m,2,6,T.STAIRS);
  return m;
}

function buildTunnel(){
  const m=makeMap(40,24,T.WALL);
  [[1,1,8,7],[12,2,27,9],[31,2,38,8],[2,14,10,21],[14,13,26,20],[30,14,38,21]].forEach(r=>rect(m,r[0],r[1],r[2],r[3],T.FLOOR));
  [[[8,4],[12,4]],[[27,5],[31,5]],[[5,7],[5,14]],[[10,17],[14,17]],[[20,9],[20,13]],[[26,17],[30,17]],[[35,8],[35,14]]].forEach(c=>path(m,c,T.FLOOR));
  for(const [x,y] of [[16,5],[23,5],[18,16],[22,16]])setT(m,x,y,T.WALL);
  setT(m,2,2,T.STAIRS);
  setT(m,37,20,T.STAIRS);
  return m;
}

function buildLabyrinth(){
  const m=makeMap(40,24,T.WALL);
  rect(m,2,2,17,9,T.FLOOR);
  for(let y=2;y<=9;y++)setT(m,10,y,T.MIRROR_A);
  rect(m,14,2,17,4,T.WALL);
  setT(m,15,2,T.FLOOR);setT(m,15,3,T.FLOOR);setT(m,16,3,T.FLOOR);setT(m,15,4,T.FLOOR);
  setT(m,2,2,T.STAIRS);
  rect(m,18,6,21,6,T.FLOOR);setT(m,18,6,T.MIRROR_B);
  rect(m,6,10,6,13,T.FLOOR);setT(m,6,10,T.MIRROR_A);

  rect(m,22,2,37,9,T.FLOOR);
  for(const [x,y] of [[24,3],[24,8],[36,3],[36,8]])setT(m,x,y,T.WALL);
  setT(m,23,5,T.SIGN);
  rect(m,30,10,30,13,T.FLOOR);setT(m,30,10,T.MIRROR_A);

  rect(m,2,14,17,21,T.FLOOR);
  for(let y=14;y<=21;y++){setT(m,9,y,T.MIRROR_B);setT(m,14,y,T.MIRROR_A)}
  rect(m,18,18,21,18,T.FLOOR);

  rect(m,22,14,37,21,T.FLOOR);
  for(let y=14;y<=21;y++)setT(m,33,y,T.WALL);
  for(let y=14;y<=18;y++)setT(m,35,y,T.WALL);
  setT(m,33,18,T.FLOOR);setT(m,34,18,T.FLOOR);setT(m,33,19,T.FLOOR);setT(m,34,17,T.WALL);
  setT(m,27,16,T.WALL);setT(m,27,19,T.WALL);
  return m;
}

function buildTower(){
  const m=makeMap(60,12,T.WALL);
  rect(m,2,2,17,9,T.FLOOR);
  for(const [x,y] of [[6,4],[6,7],[13,4],[13,7]])setT(m,x,y,T.WALL);
  setT(m,10,10,T.STAIRS);setT(m,3,3,T.ELEVATOR);setT(m,17,2,T.STAIRS);

  rect(m,22,2,37,9,T.FLOOR);
  for(let y=2;y<=9;y++)setT(m,29,y,T.MIRROR_A);
  for(const [x,y] of [[24,3],[24,8],[35,5],[35,6]])setT(m,x,y,T.WALL);
  setT(m,22,9,T.STAIRS);setT(m,37,2,T.STAIRS);

  rect(m,42,2,57,9,T.FLOOR);
  for(const [x,y] of [[46,4],[46,7],[54,4],[54,7]])setT(m,x,y,T.WALL);
  setT(m,42,9,T.STAIRS);setT(m,43,4,T.ELEVATOR);setT(m,45,3,T.SIGN);setT(m,50,2,T.STAIRS);
  return m;
}

function buildSky(){
  const m=makeMap(40,12,T.CLOUD);
  rect(m,2,2,16,9,T.SKY_FLOOR);
  for(const [x,y] of [[6,3],[6,8],[12,3],[12,8]])setT(m,x,y,T.WALL);
  setT(m,3,6,T.STAIRS);
  rect(m,17,5,22,6,T.BRIDGE);
  rect(m,23,1,37,10,T.SKY_FLOOR);
  for(const [x,y] of [[25,2],[35,2],[25,9],[35,9]])setT(m,x,y,T.WALL);
  return m;
}

// Phase 4: 4画面構成の魔竜の城 (40x24 = 2x2)
function buildCastle(){
  const m=makeMap(40,24,T.WALL);
  // (0,0) 北西: 魔竜ヴァルガの玉座の間
  rect(m,1,1,18,10,T.FLOOR);
  for(const [x,y] of [[4,3],[4,7],[15,3],[15,7]])setT(m,x,y,T.WALL);
  // 南通路 -> (0,1) 入口の広間
  rect(m,9,10,10,14,T.FLOOR);

  // (0,1) 南西: 入口の広間 (番兵の間)
  rect(m,2,14,17,21,T.FLOOR);
  for(const [x,y] of [[6,16],[6,19],[13,16],[13,19]])setT(m,x,y,T.WALL);
  setT(m,10,22,T.STAIRS);
  setT(m,8,20,T.SIGN);
  // 東通路 -> (1,1) 聖なる安全小部屋
  rect(m,17,17,22,18,T.FLOOR);

  // (1,1) 南東: 聖なる安全小部屋 (回復の泉!)
  rect(m,22,14,37,21,T.FLOOR);
  for(const [x,y] of [[26,15],[34,15],[26,20],[34,20]])setT(m,x,y,T.WALL);
  setT(m,30,17,T.SPRING);
  // 北通路 -> (1,0) 古の水門制御室
  rect(m,29,9,30,14,T.FLOOR);

  // (1,0) 北東: 古の水門制御室 (水抜き装置!)
  rect(m,22,2,37,9,T.FLOOR);
  for(const [x,y] of [[25,3],[25,8],[34,8]])setT(m,x,y,T.WALL);
  setT(m,28,6,T.SIGN);
  return m;
}
