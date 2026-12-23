// ================= 状態・メインロジック (Phase 4: 4部屋城・水抜き地形変化・クラーケン・図鑑) =================
const $=id=>document.getElementById(id);
const cv=$('cv'),ctx=cv.getContext('2d');ctx.imageSmoothingEnabled=false;
const dark=mkCanvas(VW,VH),dctx=dark.getContext('2d');
let G=null,P=null,MAPS={},cur={sx:0,sy:0},enemies=[],projs=[],pickups=[],fx=[],now=0,state='title';
let fade=0,shake=0,flashFx=0,searchTimer=0,regenAcc=0,mpAcc=0,knightSpawnCd=0,eid=0,memSave=null,msgs=[];
let popLines=[],popTimer=0,popLastAt=-9999,popPos='top';
let endT=0,endBeat=-1,endPetals=[],endCardShown=false,endDragonPos={x:144,y:48};
const SAVE_KEY='valhyde_save_v5',OLD_KEYS=['valhyde_save_v4','valhyde_save_v3','valhyde_save_v2','valhyde_save_v1'];

const maxHP=()=>30+(G.lv-1)*12+(G.items.ruby?25:0)+(G.items.dragon_ring?35:0);
const maxMP=()=>10+(G.lv-1)*4+(G.items.magic_ring?16:0)+(G.items.hero_crown?10:0);
const pAtk=()=>3+(G.lv-1)*2+(G.items.light_sword?11:G.items.steel_sword?9:G.items.sword?6:0)+(G.items.bracer?4:0)+(G.items.dragon_ring?3:0)+(G.items.hero_crown?5:0);
const pDef=()=>(G.lv-1)+(G.items.shield?6:G.items.iron_shield?3:0)+(G.items.sun_amulet?2:0)+(G.items.sky_armor?5:0)+(G.items.hero_crown?3:0);
const hasAllGems=()=>Boolean(G.items.gem_blue&&G.items.gem_yellow&&G.items.gem_red);
const needExp=lv=>Math.floor(6*Math.pow(lv,1.6));
const lerp=(a,b,t)=>a+(b-a)*t;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const unlockedSpells=()=>SPELLS.filter(s=>G.lv>=s.lv&&(!s.req||G.items[s.req]));
const currentSpell=()=>{const u=unlockedSpells();if(!u.length)return null;return u.find(s=>s.id===G.spell)||u[0]};
const isDarkMap=()=>G.map==='wisp_cave'||G.map==='tunnel';

function newState(){
  return{
    ver:5,map:'world',x:30,y:30,dir:'down',lv:1,exp:0,hp:30,mp:10,gold:0,
    mode:'attack',spell:'fire',
    items:{
      sword:0,steel_sword:0,light_sword:0,
      iron_shield:0,shield:0,sun_amulet:0,sky_armor:0,dragon_ring:0,hero_crown:0,
      warrior_stone:0,lamp:0,cross:0,ruby:0,bracer:0,magic_ring:0,sky_key:0,tome_flash:0,
      gem_blue:0,gem_yellow:0,gem_red:0
    },
    keys:0,med:0,fairies:[0,0,0],
    flags:{
      chests:{},burned:{},beeClaimed:{},revealed:{},
      pushedRocks:{},dummyOpened:{},
      labyrinthFlip:0,towerOpen:0,elevatorOn:0,madDragonDead:0,
      drained:0,krakenDead:0,
      fairy1Freed:0,fairy2Freed:0,wizardDead:0,vampireDead:0,
      ladyReward:0,goldReward:0,armorStreak:{type:null,count:0},
      bridge:0,toldExp:0,toldCross:0,toldBack:0,toldMadHead:0
    },
    bestiary:{},visited:{},time:0,kills:0
  };
}

function migrateState(s){
  const base=newState(),bi=base.items,bf=base.flags;
  const oldVer=s.ver||1;
  const g=Object.assign(base,s);
  g.items=Object.assign({},bi,s.items||{});
  if(s.items&&s.items.flame_sword)g.items.light_sword=1;
  delete g.items.flame_sword;delete g.items.bow;delete g.items.silver_bow;
  g.flags=Object.assign({},bf,s.flags||{});
  for(const k of ['chests','burned','beeClaimed','revealed','pushedRocks','dummyOpened'])if(!g.flags[k])g.flags[k]={};
  if(g.flags.chests.flame_sword)g.flags.chests.light_sword=1;
  if(!g.flags.armorStreak)g.flags.armorStreak={type:null,count:0};
  if(!g.bestiary)g.bestiary={};
  if(typeof g.mp!=='number')g.mp=10+(g.lv-1)*4;
  if(typeof g.gold!=='number')g.gold=0;
  if(typeof g.keys!=='number')g.keys=0;
  g.med=Math.min(1,Math.max(0,g.med||0));
  if(g.spell==='flash')g.spell='lightning';
  if(!g.spell)g.spell='fire';
  if(oldVer<3){g.map='world';g.x=30;g.y=30;g.visited={}}
  g.ver=5;
  return g;
}

function buildMaps(){
  MAPS={
    world:buildWorld(),
    church:buildChurch(),
    wisp_cave:buildWispCave(),
    tunnel:buildTunnel(),
    labyrinth:buildLabyrinth(),
    tower:buildTower(),
    sky:buildSky(),
    castle:buildCastle(),
  };
  applyFlags();
}

function applyFlags(){
  // 水抜き地形変化 (妖精の湖・東の川・南の入り江を湖底へ)
  applyWorldDrain(MAPS.world,Boolean(G.flags.drained));
  for(const c of CHESTS){
    const m=MAPS[c.map];if(!m)continue;
    if(G.flags.chests[c.id])setT(m,c.x,c.y,c.base);
    else if(c.spawnFlag&&!G.flags[c.spawnFlag]){
      if(!(c.spawnFlag==='drained'&&!G.flags.drained))setT(m,c.x,c.y,c.base);
    }
    else if(c.hidden&&!G.flags.revealed[c.id])setT(m,c.x,c.y,c.base);
    else setT(m,c.x,c.y,c.locked?T.LOCKED_CHEST:T.CHEST);
  }
  for(const dc of DUMMY_CHESTS){
    const m=MAPS[dc.map];if(!m)continue;
    setT(m,dc.x,dc.y,G.flags.dummyOpened[dc.id]?dc.base:T.CHEST);
  }
  for(const fr of FACE_ROCKS){
    const m=MAPS[fr.map];if(!m)continue;
    if(G.flags.pushedRocks[fr.id]){setT(m,fr.x,fr.y,fr.base);setT(m,fr.tx,fr.ty,T.FACE_ROCK)}
    else{setT(m,fr.tx,fr.ty,fr.base);setT(m,fr.x,fr.y,T.FACE_ROCK)}
  }
  for(const sw of SWITCHES){
    const m=MAPS[sw.map];if(!m)continue;
    const on=sw.kind==='elevator'?Boolean(G.flags.elevatorOn):sw.kind==='drain'?Boolean(G.flags.drained):Boolean(G.flags.labyrinthFlip);
    setT(m,sw.x,sw.y,on?T.SWITCH_ON:T.SWITCH_OFF);
  }
  for(const dt of DEAD_TREES)setT(MAPS[dt.map],dt.x,dt.y,G.flags.burned[dt.id]?dt.base:T.DEAD_TREE);
  if(G.flags.bridge)for(const [x,y] of BRIDGE_TILES)setT(MAPS.world,x,y,T.BRIDGE);
  if(G.flags.fairy1Freed)setT(MAPS.world,FAIRY_TREE.x,FAIRY_TREE.y,T.GRASS);
  setT(MAPS.world,50,6,G.flags.towerOpen?T.DOOR:T.TOWER_DOOR);
}

function resetPlayer(x,y,dir){
  P={x,y,fx:x,fy:y,t:1,moving:false,dir:dir||'down',anim:0,inv:0,atkCd:0,shootCd:0,atkAnim:0,lastAct:0,lastHurt:0};
}

function startNew(){
  G=newState();buildMaps();resetPlayer(G.x,G.y,'down');msgs=[];clearMsgPop();searchTimer=0;flashFx=0;
  state='play';hideOverlay();enterScreen();
  msg('魔竜ヴァルガの呪いで、王女リーナは三人の妖精に姿を変えられた…','#9ad0ff');
  msg('東に「始まりの村」がある。三人の妖精と三つの宝石を集め、魔竜を討て! (Hでヒント)','#ffe066');
}

// ================= メッセージ・エフェクト =================
function pickPopPos(){
  if(!P)return 'top';
  const ly=lerp(P.fy,P.y,P.t)-cur.sy*SH;
  const topSafe=enemies.some(e=>e.d.boss&&e.hp>0)?4.5:2.8;
  if(ly<=topSafe)return 'bottom';
  if(ly>=8.8)return 'top';
  const look=P.dir==='up'?-3.0:P.dir==='down'?3.0:0;
  return (ly+look)<5.5?'bottom':'top';
}
function heroOverlapsPop(pop){
  if(!P||!pop)return false;
  if(cv&&cv.getBoundingClientRect&&pop.getBoundingClientRect){
    const cr=cv.getBoundingClientRect(),pr=pop.getBoundingClientRect();
    if(cr.width>0&&cr.height>0&&pr.width>0&&pr.height>0){
      const sx=cr.width/VW,sy=cr.height/VH;
      const hx=cr.left+(lerp(P.fx,P.x,P.t)-cur.sx*SW)*TS*sx;
      const hy=cr.top+(lerp(P.fy,P.y,P.t)-cur.sy*SH)*TS*sy;
      return hx<pr.right&&hx+TS*sx>pr.left&&hy<pr.bottom&&hy+TS*sy>pr.top;
    }
  }
  const ly=lerp(P.fy,P.y,P.t)-cur.sy*SH;
  const hasBoss=enemies.some(e=>e.d.boss&&e.hp>0);
  return popPos==='top'?ly<(hasBoss?4.2:2.6):ly>8.8;
}
function clearMsgPop(){
  popLines=[];popTimer=0;popLastAt=-9999;popPos='top';
  const pop=$('msgPop');
  if(pop){pop.classList.remove('show','below-boss','at-bottom');pop.innerHTML=''}
}
function msg(t,col='#e8e8e8'){
  msgs.push({t,col});if(msgs.length>4)msgs.shift();
  const el=$('msg');el.innerHTML='';
  msgs.forEach((m,i)=>{const d=document.createElement('div');d.textContent=m.t;d.style.color=m.col;d.style.opacity=i===msgs.length-1?1:0.55;el.appendChild(d)});
  const pop=$('msgPop');
  if(pop&&state==='play'){
    const isAppend=now-popLastAt<350&&popLines.length<3;
    if(isAppend)popLines.push({t,col});
    else{
      popLines=[{t,col}];
      popPos=pickPopPos();
    }
    popLastAt=now;
    const chars=popLines.reduce((s,m)=>s+m.t.length,0);
    popTimer=clamp(400+chars*55,1200,4200);
    pop.innerHTML='';
    for(const m of popLines){
      const d=document.createElement('div');
      d.className='pop-line';d.textContent=m.t;d.style.color=m.col;
      if(d.style.setProperty)d.style.setProperty('--c',m.col);
      pop.appendChild(d);
    }
    const hasBoss=enemies.some(e=>e.d.boss&&e.hp>0);
    pop.classList.toggle('at-bottom',popPos==='bottom');
    pop.classList.toggle('below-boss',hasBoss&&popPos==='top');
    pop.classList.add('show');
  }
}
function floatText(wx,wy,text,col){fx.push({k:'txt',x:wx,y:wy,text:String(text),col,life:750,max:750})}
function puff(wx,wy,col='#fff'){fx.push({k:'puff',x:wx,y:wy,col,life:360,max:360})}

// ================= 画面・マップ遷移 =================
function screenKey(){return `${G.map}:${cur.sx},${cur.sy}`}
function floodScreen(m,x0,y0,sx,sy){
  const bx=sx*SW,by=sy*SH,seen=new Set([y0*m.w+x0]),q=[[x0,y0]];
  while(q.length){
    const[x,y]=q.pop();
    for(const[dx,dy]of DIRS){
      const nx=x+dx,ny=y+dy;
      if(nx<bx||ny<by||nx>=bx+SW||ny>=by+SH)continue;
      const k=ny*m.w+nx;if(seen.has(k))continue;
      if(!isPassable(getT(m,nx,ny)))continue;
      seen.add(k);q.push([nx,ny]);
    }
  }
  return seen;
}
function npcAt(x,y){return NPCS.find(n=>n.map===G.map&&n.x===x&&n.y===y)||null}
function enemyCan(d,t){
  if(d.ghost)return t>=0&&t!==T.CLOUD;
  if(d.water)return t===T.WATER;
  return isPassable(t)&&t!==T.CHEST&&t!==T.LOCKED_CHEST&&t!==T.CAVE&&t!==T.DOOR&&t!==T.CHURCH_DOOR&&t!==T.STAIRS&&t!==T.BRIDGE&&t!==T.ELEVATOR;
}
function enemyAt(x,y,includeBurrowed=false){
  for(const e of enemies){
    if(e.hp<=0)continue;
    if(!includeBurrowed&&e.burrowed)continue;
    if(x>=e.x&&x<e.x+e.size&&y>=e.y&&y<e.y+e.size)return e;
  }
  return null;
}

// 三つ首マッドドラゴン用 頭の位置計算 & 判定
function initMadHeads(e){
  const bx=(e.x+1)*TS,by=e.y*TS+8;
  e.heads=[
    {id:0,name:'左首',hp:140,maxHp:140,ox:-15,oy:4, phase:0,  state:'idle',t:0,timer:900, flash:0,lx:0,ly:0,hx:bx-18,hy:by+18,fired:false},
    {id:1,name:'中首',hp:160,maxHp:160,ox:0,  oy:8, phase:2.1,state:'idle',t:0,timer:1550,flash:0,lx:0,ly:0,hx:bx,   hy:by+22,fired:false},
    {id:2,name:'右首',hp:140,maxHp:140,ox:15, oy:4, phase:4.2,state:'idle',t:0,timer:2200,flash:0,lx:0,ly:0,hx:bx+18,hy:by+18,fired:false},
  ];
  e.hp=440;
}
function madHeadAtTile(tx,ty){
  const cx=tx*TS+8,cy=ty*TS+8;
  for(const e of enemies){
    if(!e.heads||e.hp<=0)continue;
    for(const h of e.heads){
      if(h.hp<=0)continue;
      if(Math.hypot(h.hx-cx,h.hy-cy)<14)return{e,h};
    }
  }
  return null;
}
function nearestLivingHead(e,px,py){
  let best=null,bd=1e9;
  for(const h of e.heads){
    if(h.hp<=0)continue;
    const d=Math.hypot(h.hx-px,h.hy-py);
    if(d<bd){bd=d;best=h}
  }
  return best;
}

function addEnemy(type,x,y){
  const d=ET[type];
  const e={
    id:eid++,type,d,x,y,fx:x,fy:y,t:1,moving:false,mms:200,hp:d.hp,
    timer:d.flee?180:(400+Math.random()*600),flash:0,size:d.size||1,
    cd:1300+Math.random()*500,anim:0,face:1,
    dir:DIR_NAMES[Math.random()*4|0],
    stun:0,freeze:0,burrowed:false,burrowCd:2200+Math.random()*1200,
    disguised:Boolean(d.mimic),
    closed:false,blinkCd:1800+Math.random()*900,
    barrier:type==='wizard'?3:0,
    enraged:false,
    dashCd:2800,
    fleeState:'run',
    escapeGrace:d.flee?2400:0,
    pauseCd:d.flee?(1300+Math.random()*900):0,
    pauseT:0
  };
  if(d.multiHead)initMadHeads(e);
  enemies.push(e);return e;
}
function freeTiles(type,reach,minDist){
  const d=ET[type],m=MAPS[G.map],out=[];
  for(let y=cur.sy*SH;y<cur.sy*SH+SH;y++)for(let x=cur.sx*SW;x<cur.sx*SW+SW;x++){
    const t=getT(m,x,y);
    const ok=d.water?t===T.WATER:d.ghost?(isPassable(t)&&t!==T.CAVE&&t!==T.STAIRS&&t!==T.ELEVATOR):((!reach||reach.has(y*m.w+x))&&enemyCan(d,t));
    if(!ok)continue;
    if(Math.abs(x-P.x)+Math.abs(y-P.y)<minDist)continue;
    if(enemyAt(x,y,true)||npcAt(x,y)||pickups.some(p=>p.x===x&&p.y===y))continue;
    out.push([x,y]);
  }
  return out;
}
function spawnRandom(type,reach){
  const c=freeTiles(type,reach,4);
  if(c.length){const[x,y]=c[Math.random()*c.length|0];return addEnemy(type,x,y)}
  return null;
}
function spawnFairy(i,x,y){if(!pickups.some(p=>p.i===i))pickups.push({i,x,y})}

function enterScreen(){
  cur={sx:Math.floor(P.x/SW),sy:Math.floor(P.y/SH)};
  const key=screenKey();G.visited[key]=1;
  enemies=[];projs=[];pickups=[];fx=[];fade=1;
  const m=MAPS[G.map];

  // 固定ボス・イベント配置
  if(key==='church:1,0'&&!G.flags.vampireDead){
    addEnemy('vampire',30,5);
    msg('祭壇の奥にヴァンパイアが現れた!','#ff8a8a');
    if(!G.items.cross)msg('(十字架がなければ倒せそうにない…ローパーの森を探そう)','#bbb');
  }
  if(key==='world:0,4'&&!G.flags.fairy2Freed){
    addEnemy('fairy_treant',9,53);
    msg('砂漠の遺跡の中央に、奇妙な輝きを放つ大木が立っている…','#fde047');
  }
  if(key==='world:2,4'&&!G.flags.wizardDead){
    addEnemy('wizard',50,52);
    msg('ウィザード「妖精は渡さぬ! わしの魔力障壁を破れるかな?」','#c4a5ff');
    msg('(ヒント: ウィザードの呪文をDEFENDで受け止めると障壁が弱まる!)','#a7f3d0');
  }
  if(key==='sky:1,0'&&!G.flags.madDragonDead){
    addEnemy('mad_dragon',29,2);
    sfx('roar');shake=280;
    msg('天空の祭壇に「三つ首マッドドラゴン」が立ちはだかる!!','#4ade80');
    msg('(ヒント: 伸びてくる3本の首を1本ずつ攻撃やICE・LIGHTNINGで打ち砕け!)','#a7f3d0');
  }
  if(key==='world:4,1'&&G.flags.drained&&!G.flags.krakenDead){
    addEnemy('kraken',88,17);
    sfx('roar');shake=260;
    msg('干上がった東の孤島に「海魔クラーケン」が待ち構えていた!!','#818cf8');
    msg('(ヒント: 水棲の海魔には雷魔法 LIGHTNING が特効!)','#a7f3d0');
  }
  if(key==='castle:1,1'){
    msg('「聖なる泉の間」に着いた。敵は入ってこない安全地帯だ! 泉に触れると全回復＆セーブできる!','#67e8f9');
  }
  if(key==='castle:0,0'){
    knightSpawnCd=3400;
    addEnemy('dragon',9,2);
    if(hasAllGems()){
      sfx('gem');sfx('roar');flashFx=260;
      msg('3つの宝石が共鳴し、魔竜ヴァルガの暗黒結界が砕け散った!','#fde047');
      msg('魔竜ヴァルガ「よくぞここまで来たな…全力で焼き尽くしてくれる!」','#ff8a8a');
    }else{
      sfx('roar');
      msg('魔竜ヴァルガは暗黒結界に守られている! 3つの宝石(青・黄・赤)が足りない!','#ff8a8a');
    }
  }

  // 未回収の妖精
  if(key==='world:0,1'&&G.flags.fairy1Freed&&!G.fairies[0])spawnFairy(0,FAIRY_TREE.x,FAIRY_TREE.y);
  if(key==='world:0,4'&&G.flags.fairy2Freed&&!G.fairies[1])spawnFairy(1,9,53);
  if(key==='world:2,4'&&G.flags.wizardDead&&!G.fairies[2])spawnFairy(2,50,52);

  if(key==='world:2,2'){
    msg('「始まりの村」に着いた。宿屋で回復、道具屋で装備強化、長老に話を聞こう!','#a7f3d0');
  }

  const reach=floodScreen(m,P.x,P.y,cur.sx,cur.sy);
  for(const [type,n] of (SPAWN[key]||[]))for(let i=0;i<n;i++)spawnRandom(type,reach);

  // BGM 切替 (専用ボスBGM・城内安全部屋対応!)
  if(key==='world:2,2'||key==='castle:1,1')setTrack('village');
  else if(key==='castle:0,0'||(key==='sky:1,0'&&!G.flags.madDragonDead)||(key==='world:4,1'&&G.flags.drained&&!G.flags.krakenDead))setTrack('boss');
  else if(G.map==='world')setTrack('field');
  else if(G.map==='sky')setTrack('sky');
  else if(G.map==='castle')setTrack('castle');
  else setTrack('dungeon');

  buildMinimap();
}

function warp(map,x,y,dir){G.map=map;resetPlayer(x,y,dir||P.dir);P.lastAct=now;sfx('warp');enterScreen()}

// ================= NPC・宿屋・ショップ =================
function interactNPC(npc){
  P.atkCd=350;P.lastAct=now;
  if(npc.id==='inn'){
    const cost=G.lv<=2?0:20;
    if(G.gold<cost){sfx('tink');msg(`宿屋の女将「ごめんなさい、宿泊には ${cost}G 必要よ。」`,'#ff8a8a');return}
    G.gold-=cost;G.hp=maxHP();G.mp=maxMP();
    sfx('inn');save(true);
    msg(cost?`宿屋に泊まった (${cost}G)。LIFE・MPが全回復し、セーブした!`:'宿屋の女将「駆け出しの勇者さんは無料よ! ゆっくり休んでね」(全回復＆セーブ)','#a7f3d0');
  }else if(npc.id==='shop'){
    openShop();
  }else if(npc.id==='elder'){
    let line;
    if(!G.items.cross)line='長老「まずは西の『ローパーの森』で十字架を見つけるのじゃ。ローパーを全滅させれば妖精も現れるぞ。」';
    else if(!G.items.lamp)line='長老「十字架があれば東の果ての『廃教会』にいるヴァンパイアを倒せる。奥には永遠のランプがあるぞ。」';
    else if(!G.items.sword&&!G.items.steel_sword&&!G.items.light_sword)line='長老「ランプを手に入れたら北西『暗い森』のウィスプの洞窟へ! 勇者の剣と魔法の鍵が眠っておる。」';
    else if(!G.items.gem_yellow)line='長老「『古い墓地』の施錠宝箱には黄色い宝石がある。魔法の鍵で開けるのじゃ。」';
    else if(!G.items.gem_blue||!G.fairies[1])line='長老「南東の『地下道入口』から西の砂漠へ抜けられる。地下道の黄金・白銀の騎士は同じ種を3体連続で倒すと宝が現れるぞ!」';
    else if(!G.fairies[2])line='長老「『南の海岸』にウィザードが妖精を隠しておる。呪文をDEFENDで3回受けると魔力障壁が弱まるぞ!」';
    else if(!G.items.sky_key)line='長老「ローパーの森の北西に『幻の表裏迷宮』の入口がある。奥に『天空の鍵』と『太陽の護符』が眠るというぞ!」';
    else if(!G.flags.madDragonDead)line='長老「『天空の鍵』で北の『天空の塔』が開く! 頂上の雲の浮島で三つ首マッドドラゴンを倒せば最強の『天空の鎧』が手に入るぞ!」';
    else if(!G.items.gem_red)line='長老「最後の赤い宝石は南東の果て『隠し宝の崖』の枯れ木の奥にある。FIREやLIGHTNINGで燃やすのじゃ!」';
    else if(!G.flags.drained)line='長老「魔竜の城の東の翼には聖なる泉と『古の水門装置』があるという。水を抜けば妖精の湖の底や『東の孤島』へ行けるぞ!」';
    else if(!G.flags.krakenDead)line='長老「湖と川が干上がったか! 湖底の『竜の護り石』や、東の孤島に潜む海魔クラーケンに挑んでみるがよい! 雷魔法が特効じゃ!」';
    else line='長老「妖精も3つの宝石も、天空と孤島の秘宝も揃ったな! 魔竜ヴァルガを倒し、王女リーナを救い出してくれ!」';
    msg(line,'#fde047');sfx('mode');
  }
}

function openShop(){
  state='shop';dirStack=[];clearMsgPop();
  renderShop();
}
function closeShop(){
  state='play';hideOverlay();
  msg('武器・道具屋「またのお越しを!」','#9ad0ff');
}
function renderShop(){
  const rows=SHOP_ITEMS.map(it=>{
    const meta=ITEMS[it.id];
    let owned=false,cntTxt='';
    if(it.id==='key'){cntTxt=`所持:${G.keys}/${it.max}`;owned=G.keys>=it.max}
    else if(it.id==='medicine'){cntTxt=`所持:${G.med}/${it.max}`;owned=G.med>=it.max}
    else{owned=Boolean(G.items[it.id]);cntTxt=owned?'購入済':''}
    const can=!owned&&G.gold>=it.price;
    return `<div class="shop-row">
      <div class="shop-info"><div><b>${meta.n}</b> <span style="color:#fde047">${it.price}G</span> <span style="color:#9ad0ff">${cntTxt}</span></div><div class="shop-desc">${it.d}</div></div>
      <button class="gbtn shop-buy" data-buy="${it.id}" ${can?'':'disabled style="opacity:.4"'}>${owned?'済':'買う'}</button>
    </div>`;
  }).join('');
  showOverlay(`
    <div class="shop-box">
      <div class="shop-head"><span>武器・道具屋</span><span style="color:#fde047">所持金: ${G.gold} G</span></div>
      <div class="shop-list">${rows}</div>
      <div class="ov-btns" style="justify-content:center;margin-top:8px"><button id="oShopClose" class="${btnCls}">店を出る (Esc)</button></div>
    </div>`);
  $('oShopClose').onclick=closeShop;
  ov.querySelectorAll('[data-buy]').forEach(b=>{
    b.onclick=()=>buyItem(b.dataset.buy);
  });
}
function buyItem(id){
  const it=SHOP_ITEMS.find(x=>x.id===id);if(!it||G.gold<it.price)return;
  if(id==='key'){if(G.keys>=it.max)return;G.keys++}
  else if(id==='medicine'){if(G.med>=it.max)return;G.med++}
  else{if(G.items[id])return;G.items[id]=1}
  G.gold-=it.price;sfx('buy');
  msg(`「${ITEMS[id].n}」を ${it.price}G で購入した!`,'#ffe066');
  renderShop();
}

// ================= モンスター図鑑 =================
const sprUrlCache={};
function sprDataUrl(k){
  if(sprUrlCache[k])return sprUrlCache[k];
  try{const im=IMG[k]&&IMG[k].f[0];if(im&&im.toDataURL){sprUrlCache[k]=im.toDataURL();return sprUrlCache[k]}}catch(e){}
  return '';
}
function openBestiary(){
  if(!G)return;
  state='bestiary';dirStack=[];clearMsgPop();
  const keys=Object.keys(ET);
  const found=keys.filter(k=>(G.bestiary[k]||0)>0).length;
  const cards=keys.map(k=>{
    const d=ET[k],cnt=G.bestiary[k]||0,url=cnt?sprDataUrl(k):'';
    if(!cnt){
      return `<div class="best-card unk ${d.boss?'boss':''}"><div class="best-spr" style="display:flex;align-items:center;justify-content:center;color:#475569;font-weight:700">?</div><div class="best-meta"><div class="best-name"><span>？？？</span><span>未発見</span></div><div class="best-note">まだ倒していない魔物だ…</div></div></div>`;
    }
    return `<div class="best-card ${d.boss?'boss':''}">
      ${url?`<img class="best-spr" src="${url}" alt="${d.n}">`:`<div class="best-spr"></div>`}
      <div class="best-meta">
        <div class="best-name"><span>${d.boss?'★':''}${d.n}</span><span style="color:#fde047">討伐:${cnt}</span></div>
        <div class="best-stats">HP:${d.hp} ATK:${d.atk} DEF:${d.def} EXP:${d.exp} ${d.gold}G</div>
        <div class="best-note">${ENEMY_NOTES[k]||''}</div>
      </div>
    </div>`;
  }).join('');
  showOverlay(`
    <div class="best-box">
      <div class="shop-head"><span>モンスター図鑑</span><span style="color:#fde047">発見: ${found} / ${keys.length} 種</span></div>
      <div class="best-grid">${cards}</div>
      <div class="ov-btns" style="justify-content:center;margin-top:8px"><button id="oBestClose" class="${btnCls}">閉じる (Esc / B)</button></div>
    </div>`);
  $('oBestClose').onclick=closeBestiary;
}
function closeBestiary(){
  state='play';hideOverlay();
}

// ================= 入力 =================
let dirStack=[];
const KEYDIR={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',s:'down',a:'left',d:'right',W:'up',S:'down',A:'left',D:'right'};
function pressDir(d){if(!dirStack.includes(d))dirStack.push(d)}
function releaseDir(d){dirStack=dirStack.filter(x=>x!==d)}

window.addEventListener('keydown',e=>{
  const d=KEYDIR[e.key];
  if(d||e.key===' '){e.preventDefault()}
  if(state==='shop'){if(e.key==='Escape')closeShop();return}
  if(state==='bestiary'){if(e.key==='Escape'||e.key.toLowerCase()==='b')closeBestiary();return}
  if(state==='win'){if((e.key==='Enter'||e.key===' '||e.key==='Escape')&&endT<13200){endT=13200;updateEndingOverlay()}return}
  if(state!=='play'){if((e.key==='Enter'||e.key===' ')&&state==='title'){initAudio();startNew()}return}
  if(d){pressDir(d);return}
  if(e.repeat)return;
  const k=e.key.toLowerCase();
  if(k===' '||k==='z')toggleMode();
  else if(k==='x')fireRanged();
  else if(k==='c')castSpell();
  else if(k==='v')cycleSpell();
  else if(k==='b')openBestiary();
  else if(k==='k')save();
  else if(k==='l')load();
  else if(k==='m')toggleSound();
  else if(k==='h')hint();
});
window.addEventListener('keyup',e=>{const d=KEYDIR[e.key];if(d||e.key===' ')e.preventDefault();if(d)releaseDir(d)});
document.querySelectorAll('.gbtn').forEach(b=>{b.tabIndex=-1;b.addEventListener('mousedown',e=>e.preventDefault())});
window.addEventListener('blur',()=>{dirStack=[]});
document.querySelectorAll('[data-dir]').forEach(b=>{
  const d=b.dataset.dir;
  b.addEventListener('pointerdown',e=>{e.preventDefault();initAudio();pressDir(d)});
  ['pointerup','pointerleave','pointercancel'].forEach(ev=>b.addEventListener(ev,e=>{e.preventDefault();releaseDir(d)}));
});
$('bMode').onclick=()=>{if(state==='play')toggleMode()};
$('bShoot').onclick=()=>{if(state==='play')fireRanged()};
$('bCast').onclick=()=>{if(state==='play')castSpell()};
$('bCycle').onclick=()=>{if(state==='play')cycleSpell()};
$('bBest').onclick=()=>{if(state==='play')openBestiary();else if(state==='bestiary')closeBestiary()};
$('bSave').onclick=()=>{if(state==='play')save()};
$('bLoad').onclick=()=>{initAudio();load()};
$('bSound').onclick=()=>toggleSound();
$('bHint').onclick=()=>{if(state==='play')hint()};
$('frame').addEventListener('pointerdown',()=>$('frame').focus({preventScroll:true}));

function toggleMode(){G.mode=G.mode==='attack'?'defend':'attack';sfx('mode');msg(G.mode==='attack'?'ATTACKモード: 攻撃重視':'DEFENDモード: 守り重視','#9ad0ff')}
function toggleSound(){soundOn=!soundOn;initAudio();if(soundOn&&AC){AC.resume&&AC.resume();bgmNext=AC.currentTime+0.05}if(state==='play')msg(soundOn?'サウンド ON':'サウンド OFF','#bbb')}

function hint(){
  let h;const f=G.fairies;
  if(!G.items.cross)h='まずは東の「始まりの村」で準備し、北西の「ローパーの森」で十字架を手に入れよう。';
  else if(!G.items.lamp)h='十字架を持って東の果て「廃教会」のヴァンパイアを倒すと、永遠のランプが手に入る。';
  else if(!G.items.sword&&!G.items.steel_sword&&!G.items.light_sword)h='北西「暗い森」のウィスプの洞窟に勇者の剣と魔法の鍵があるぞ。';
  else if(!f[0])h='「ローパーの森」のローパーを全て倒すと、1人目の妖精が現れる。';
  else if(!G.items.gem_yellow)h='「古い墓地」の施錠宝箱を「魔法の鍵」で開けると黄色い宝石が手に入る。';
  else if(!G.items.gem_blue||!f[1])h='南東の「地下道入口」から西の砂漠へ! 地下道でゴールドアーマー3体連続撃破で青い宝石、レディアーマー3体連続で正義の盾! 西の砂漠遺跡には2人目の妖精がいる。';
  else if(!f[2])h='「南の海岸」でウィザードを倒して3人目の妖精を助けよう(呪文をDEFENDで3回受けると障壁が弱まる!)。';
  else if(!G.items.sky_key)h='ローパーの森の北西に「幻の表裏迷宮」の洞窟がある! 水晶スイッチと人面岩を解いて「天空の鍵」と「太陽の護符」を手に入れよう!';
  else if(!G.flags.madDragonDead)h='「天空の鍵」で北の「天空の塔」の封印を解け! 3Fから「雲の浮島」へ渡り、三つ首マッドドラゴンを倒して最強防具「天空の鎧」を得よう!';
  else if(!G.items.gem_red)h='南東の果て「隠し宝の崖」の枯れ木を FIRE や LIGHTNING で燃やすと、最後の赤い宝石が手に入る!';
  else if(!G.flags.drained)h='魔竜の城の東の翼に回復の泉と「古の水門装置」がある! 湖と川を干上がらせれば湖底の秘宝と「東の孤島(クラーケン)」が開くぞ!';
  else if(!G.flags.krakenDead)h='干上がった「妖精の湖」の湖底に竜の護り石、「東の孤島」に海魔クラーケンと王者の冠が眠っている! (クラーケンにはLIGHTNINGが特効!)';
  else if(G.map==='world'&&!(cur.sx===4&&cur.sy===0))h='「北の平原」(最上段・右から2番目)の砂の道を東へ! 光の橋を渡って魔竜ヴァルガを倒せ!';
  else h='魔竜の島の東脇に「光の剣」、城の東の翼に聖なる泉がある。万全の準備で玉座の間の魔竜ヴァルガを討て!';
  msg('ヒント: '+h,'#a7f3d0');
}

// ================= セーブ/ロード =================
function save(silent){
  const data=JSON.stringify({G,P:{x:P.x,y:P.y,dir:P.dir}});
  memSave=data;
  try{localStorage.setItem(SAVE_KEY,data)}catch(e){}
  if(!silent){sfx('save');msg('セーブしました。','#a7f3d0')}
}
function getSave(){
  let d=null;
  try{
    d=localStorage.getItem(SAVE_KEY);
    if(!d)for(const k of OLD_KEYS){d=localStorage.getItem(k);if(d)break}
  }catch(e){}
  return d||memSave;
}
function load(){
  const d=getSave();if(!d){msg('セーブデータがありません。','#bbb');return}
  try{
    const o=JSON.parse(d);
    const oldVer=o.G.ver||1;
    G=migrateState(o.G);buildMaps();
    let px=oldVer<3?30:o.P.x,py=oldVer<3?30:o.P.y;
    if(oldVer<5&&G.map==='castle'){px=10;py=21}
    resetPlayer(px,py,o.P.dir);
    searchTimer=0;flashFx=0;state='play';clearMsgPop();hideOverlay();enterScreen();
    sfx('save');
    msg(oldVer<3?'旧セーブを新5×5ワールドへ引き継ぎました!':'ロードしました。','#a7f3d0');
  }catch(e){msg('ロードに失敗しました。','#ff8a8a')}
}

// ================= 魔法・飛び道具 =================
function cycleSpell(){
  const u=unlockedSpells();
  if(!u.length){msg('まだ魔法を覚えていない (LV3で「FIRE」を習得)','#bbb');return}
  const idx=u.findIndex(s=>s.id===G.spell);
  const nxt=u[(idx+1)%u.length];
  G.spell=nxt.id;sfx('mode');
  msg(`魔法選択: ${nxt.n} (MP${nxt.mp}) — ${nxt.d}`,nxt.col);
}

function isSolidBlock(t){
  return t===T.WALL||t===T.TREE||t===T.BEE_TREE||t===T.DEAD_TREE||t===T.ROCK||t===T.HOUSE||t===T.ROOF||t===T.FACE_ROCK||(t===T.MIRROR_A&&!G.flags.labyrinthFlip)||(t===T.MIRROR_B&&G.flags.labyrinthFlip);
}

function castSpell(){
  const sp=currentSpell();
  if(!sp){msg('まだ魔法を覚えていない (LV3で「FIRE」を習得)','#bbb');return}
  if(G.mp<sp.mp){sfx('tink');msg(`MPが足りない! (${sp.n} には MP${sp.mp} 必要)`,'#ff8a8a');return}
  G.mp-=sp.mp;P.lastAct=now;
  const[ppx,ppy]=playerPix(),[dx,dy]=DIRV[P.dir];

  if(sp.id==='turn'){
    sfx('turn');puff(ppx+8,ppy+8,'#67e8f9');
    let hit=0;
    for(const e of enemies){
      if(e.hp<=0||e.burrowed)continue;
      if(e.d.immuneTurn){floatText((e.x+e.size/2)*TS,e.y*TS,'IMMUNE','#ff8a8a');continue}
      if(Math.abs(e.x-P.x)+Math.abs(e.y-P.y)<=6){
        e.dir=P.dir;if(dx)e.face=dx;
        e.stun=1900;e.disguised=false;hit++;
        floatText((e.x+e.size/2)*TS,e.y*TS,'TURN!','#67e8f9');
      }
    }
    msg(hit?`TURN! ${hit}体の敵が背を向けた! 今が背後攻撃のチャンス!`:'TURNは効かなかった。','#67e8f9');
  }else if(sp.id==='fire'){
    sfx('fire');
    projs.push({team:'player',kind:'fire',x:ppx+8,y:ppy+8,vx:dx*0.18,vy:dy*0.18,dmg:10+G.lv*2,armorPierce:0.5,col:'#fb923c',life:1800,r:4});
  }else if(sp.id==='search'){
    sfx('search');searchTimer=6500;puff(ppx+8,ppy+8,'#fde047');
    let found=0;
    for(const c of CHESTS){
      if(c.map===G.map&&c.hidden&&!G.flags.chests[c.id]&&inCurrentScreen(c.x,c.y)){
        G.flags.revealed[c.id]=1;setT(MAPS[c.map],c.x,c.y,T.CHEST);
        puff(c.x*TS+8,c.y*TS+8,'#fde047');found++;
      }
      if(c.map===G.map&&c.realOf7&&!G.flags.chests[c.id]&&inCurrentScreen(c.x,c.y))found++;
    }
    for(const fr of FACE_ROCKS)if(fr.map===G.map&&!G.flags.pushedRocks[fr.id]&&inCurrentScreen(fr.x,fr.y))found++;
    for(const e of enemies){if(e.disguised||e.burrowed)found++}
    msg(found?'SEARCH! 隠された仕掛けや本物の宝箱が光って浮かび上がった!':'SEARCHを唱えた。周囲の怪しい場所を探っている…','#fde047');
  }else if(sp.id==='ice'){
    sfx('ice');
    projs.push({team:'player',kind:'ice',x:ppx+8,y:ppy+8,vx:dx*0.2,vy:dy*0.2,dmg:11+G.lv*2,armorPierce:0.75,col:'#7dd3fc',life:2000,r:3.5});
  }else if(sp.id==='ghost'){
    sfx('ghost');puff(ppx+8,ppy+8,'#e0f2fe');
    projs.push({team:'player',kind:'ghost',x:ppx+8,y:ppy+8,vx:dx*0.115,vy:dy*0.115,spd:0.115,dmg:11+G.lv*2,armorPierce:0.75,pierceWall:1,col:'#e0f2fe',life:5200,r:6});
    msg('GHOST! 幽霊が近くの敵を追尾して飛び出した!','#e0f2fe');
  }else if(sp.id==='lightning'){
    sfx('flash');flashFx=120;shake=140;
    const m=MAPS[G.map],sx=ppx+8,sy=ppy+8,bx=cur.sx*VW,by=cur.sy*VH;
    let exEnd=sx,eyEnd=sy,hitWall=false,burnedTree=false;
    for(let dist=4;dist<=VW+VH;dist+=4){
      const cx=sx+dx*dist,cy=sy+dy*dist;
      if(cx<bx||cy<by||cx>bx+VW||cy>by+VH){
        exEnd=clamp(cx,bx,bx+VW);eyEnd=clamp(cy,by,by+VH);break;
      }
      const tx=Math.floor(cx/TS),ty=Math.floor(cy/TS),t=getT(m,tx,ty);
      if(t===T.DEAD_TREE){
        burnedTree=burnDeadTree(tx,ty);
        exEnd=cx;eyEnd=cy;hitWall=true;break;
      }
      if(t<0||isSolidBlock(t)){
        exEnd=cx-dx*2;eyEnd=cy-dy*2;hitWall=true;break;
      }
      exEnd=cx;eyEnd=cy;
    }
    const len=Math.max(8,Math.hypot(exEnd-sx,eyEnd-sy));
    const segs=Math.max(3,Math.round(len/18));
    const pts=[[sx,sy]];
    for(let i=1;i<segs;i++){
      const t=i/segs,jit=(Math.random()*12-6);
      pts.push([lerp(sx,exEnd,t)+(dy?jit:0),lerp(sy,eyEnd,t)+(dx?jit:0)]);
    }
    pts.push([exEnd,eyEnd]);
    fx.push({k:'bolt',x:sx,y:sy,pts,life:280,max:280});
    if(hitWall)puff(exEnd,eyEnd,'#fef08a');

    const base=17+Math.round(G.lv*1.7);
    let cnt=0;
    const onRay=(tx,ty,rad)=>{
      const rx=tx-sx,ry=ty-sy;
      const along=rx*dx+ry*dy;
      if(along<=4||along>len+rad*0.5)return false;
      const perp=Math.abs(rx*dy-ry*dx);
      return perp<=rad;
    };
    for(const e of enemies.slice()){
      if(e.hp<=0||e.burrowed)continue;
      if(e.heads){
        let hitAny=false;
        for(const h of e.heads){
          if(h.hp<=0)continue;
          if(onRay(h.hx,h.hy,14)){
            const effDef=Math.round(e.d.def*0.3);
            const dmg=Math.max(4,Math.round((base*(0.9+Math.random()*0.2)-effDef)*0.65));
            damageMadHead(e,h,dmg,'#fef08a');
            puff(h.hx,h.hy,'#fef08a');cnt++;hitAny=true;
          }
        }
        if(!hitAny){
          const cx=(lerp(e.fx,e.x,e.t)+e.size/2)*TS,cy=(lerp(e.fy,e.y,e.t)+e.size/2)*TS;
          if(onRay(cx,cy,18)){
            const h=nearestLivingHead(e,cx,cy);
            if(h){damageMadHead(e,h,Math.max(3,Math.round(base*0.4)),'#fef08a');puff(cx,cy,'#fef08a');cnt++}
          }
        }
      }else{
        const cx=(lerp(e.fx,e.x,e.t)+e.size/2)*TS,cy=(lerp(e.fy,e.y,e.t)+e.size/2)*TS;
        if(onRay(cx,cy,e.size*8+7)){
          if(e.d.immuneMagic){
            floatText(cx,cy-8,'NO MAGIC','#cbd5e1');sfx('tink');puff(cx,cy,'#cbd5e1');
            continue;
          }
          const effDef=Math.round(e.d.def*0.3);
          const raw=Math.max(4,Math.round(base*(0.9+Math.random()*0.2)-effDef));
          const dmg=(e.d.boss&&e.type!=='dragon')?Math.max(4,Math.round(raw*0.75)):raw;
          damageEnemy(e,dmg,'#fef08a',true,false,'lightning');
          puff(cx,cy,'#fef08a');cnt++;
        }
      }
    }
    if(cnt)msg(`LIGHTNING! 貫通イナズマが${cnt}体の標的を撃ち抜いた!`,'#fef08a');
    else if(!burnedTree)msg('LIGHTNINGを放った!','#fef08a');
  }
}

function fireRanged(){
  if(!G.items.light_sword){
    msg('「光の剣」を装備していない (魔竜の島の東脇に眠る光の剣でビームが撃てる!)','#bbb');return;
  }
  if(P.shootCd>0)return;
  P.shootCd=G.items.warrior_stone?230:380;P.lastAct=now;P.atkAnim=90;
  const[ppx,ppy]=playerPix(),[dx,dy]=DIRV[P.dir];
  sfx('beam');
  // 光のビーム: FIREより控えめな威力だが、魔竜など全敵に通用する!
  projs.push({team:'player',kind:'beam',x:ppx+8,y:ppy+8,vx:dx*0.26,vy:dy*0.26,dmg:Math.max(2,Math.round(pAtk()*0.42)),armorPierce:0.25,col:'#fde047',life:1350,r:3});
}

function inCurrentScreen(x,y){
  return x>=cur.sx*SW&&x<cur.sx*SW+SW&&y>=cur.sy*SH&&y<cur.sy*SH+SH;
}

// ================= 戦闘 =================
function incoming(atk,src){
  let d=Math.max(1,Math.round(atk*(0.85+Math.random()*0.3)-pDef()));
  if(src==='breath'||src==='wizard_spell'||src==='fire_enemy'){
    if(G.items.sky_armor)d=Math.max(1,Math.round(d*0.65));
    if(G.items.sun_amulet)d=Math.max(1,Math.round(d*0.8));
  }
  if(G.items.dragon_ring)d=Math.max(1,Math.round(d*0.85));
  if(G.mode==='defend')d=Math.round(d*0.42);
  return d;
}
function playerPix(){return[lerp(P.fx,P.x,P.t)*TS,lerp(P.fy,P.y,P.t)*TS]}
function hurt(d,src){
  if(P.inv>0||state!=='play')return;
  const[px,py]=playerPix();
  if(src==='wizard_spell'){
    const wiz=enemies.find(e=>e.type==='wizard'&&e.barrier>0);
    if(wiz){
      wiz.barrier--;
      if(wiz.barrier===0)msg('ウィザードの魔力障壁が完全に崩れた! 今なら大ダメージが通る!','#fde047');
      else msg(`ウィザードの魔力障壁が弱まった! (残り ${wiz.barrier})`,'#c4b5fd');
    }
  }
  if(d<=0){floatText(px+8,py,'GUARD','#9ad0ff');sfx('tink');P.inv=200;return}
  G.hp-=d;P.inv=260;P.lastHurt=now;shake=140;floatText(px+8,py,d,'#ff6b6b');sfx('hurt');
  if(G.hp<=0)die();
}
function die(){
  if(G.med>0){G.med--;G.hp=maxHP();G.mp=maxMP();P.inv=1500;msg('薬の力で復活した!','#ffe066');sfx('level');return}
  G.hp=0;state='over';clearMsgPop();setTimeout(showGameOver,600);
}

function applyBossModifiers(e,dmg,isRanged,kind){
  if(e.type==='dragon'){
    if(!hasAllGems())return{dmg:Math.max(1,Math.round(dmg*0.1)),tag:'BARRIER'};
    if(isRanged)dmg=Math.max(1,Math.round(dmg*0.55));
    else if(kind==='lightning'||kind==='fire'||kind==='ice')dmg=Math.max(2,Math.round(dmg*0.65));
  }
  if(e.type==='wizard'){
    if(e.barrier>0)dmg=Math.max(1,Math.round(dmg*0.5));
    else dmg=Math.round(dmg*1.25);
  }
  if(e.d.weakIce&&kind==='ice')return{dmg:Math.round(dmg*1.65),tag:'WEAK!'};
  if(e.d.weakLightning&&kind==='lightning')return{dmg:Math.round(dmg*1.6),tag:'WEAK!'};
  return{dmg,tag:null};
}

function summonCastleKnight(silent){
  if(screenKey()!=='castle:0,0')return null;
  let c=freeTiles('knight',null,5);
  const edge=c.filter(([x,y])=>x<=3||x>=16||y<=2||y>=9);
  if(edge.length)c=edge;
  if(!c.length)c=freeTiles('knight',null,3);
  if(!c.length)return null;
  const[x,y]=c[Math.random()*c.length|0];
  const k=addEnemy('knight',x,y);k.flash=160;
  puff(x*TS+8,y*TS+8,'#ef4444');puff(x*TS+8,y*TS+8,'#c084fc');
  sfx('warp');
  if(!silent)msg('闇の奥から新たなダークナイトが駆けつけた!','#ff8a8a');
  return k;
}

// 三つ首マッドドラゴン個別頭ダメージ
function damageMadHead(e,h,dmg,col='#ffffff'){
  if(e.hp<=0||h.hp<=0)return false;
  h.hp=Math.max(0,h.hp-dmg);h.flash=140;e.flash=70;
  floatText(h.hx,h.hy-8,dmg,col);
  e.hp=e.heads.reduce((s,x)=>s+Math.max(0,x.hp),0);
  if(h.hp<=0){
    const alive=e.heads.filter(x=>x.hp>0).length;
    puff(h.hx,h.hy,'#4ade80');puff(h.hx,h.hy-6,'#fde047');
    sfx('head');shake=240;
    if(alive>0){
      msg(`三つ首マッドドラゴンの「${h.name}」を打ち砕いた! (残りの首: ${alive}本)`,'#fde047');
    }else{
      killEnemy(e);return true;
    }
  }
  return false;
}

function playerAttackMadHead(e,h){
  P.lastAct=now;P.atkAnim=120;
  const openBonus=h.state==='lunge'?1.25:1.0;
  const a=pAtk()*(G.mode==='attack'?1:0.5)*openBonus;
  const d=Math.max(2,Math.round(a*(0.85+Math.random()*0.3)-e.d.def*0.75));
  sfx(openBonus>1?'backstab':'hit');
  if(openBonus>1)puff(h.hx,h.hy,'#fde047');
  damageMadHead(e,h,d,openBonus>1?'#fde047':'#ffffff');
  if(e.hp>0&&h.hp>0&&Math.random()<0.3)hurt(incoming(e.d.atk));
}

function checkDragonEnrage(e){
  if(e.type==='dragon'&&!e.enraged&&e.hp>0&&e.hp<=e.d.hp/2){
    e.enraged=true;sfx('roar');shake=420;flashFx=300;
    msg('魔竜ヴァルガ「グオオオ!! 貴様、本気で焼き尽くしてくれる!!」','#ff5252');
    const ex=(e.x+1)*TS,ey=(e.y+1)*TS;
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5;
      projs.push({team:'enemy',src:'breath',x:ex,y:ey,vx:Math.cos(a)*0.105,vy:Math.sin(a)*0.105,dmg:34,col:'#ff5252',life:3200,r:4});
    }
    if(enemies.filter(x=>x.type==='knight'&&x.hp>0).length<2)summonCastleKnight(false);
  }else if(e.type==='kraken'&&!e.enraged&&e.hp>0&&e.hp<=e.d.hp/2){
    e.enraged=true;sfx('roar');shake=320;
    msg('海魔クラーケンが激昂し、大渦の墨弾を放った!!','#818cf8');
    const ex=(e.x+1)*TS,ey=(e.y+1)*TS;
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      projs.push({team:'enemy',src:'breath',x:ex,y:ey,vx:Math.cos(a)*0.098,vy:Math.sin(a)*0.098,dmg:28,col:'#6366f1',life:3600,r:4});
    }
  }
}

function damageEnemy(e,dmg,col='#ffffff',isMagic=false,isRanged=false,kind=null){
  const wx=(e.x+e.size/2)*TS,wy=e.y*TS;
  if(e.d.immuneMagic&&(isMagic||isRanged||kind==='beam'||kind==='lightning'||kind==='fire'||kind==='ice'||kind==='ghost')){
    floatText(wx,wy,'NO MAGIC','#cbd5e1');sfx('tink');return false;
  }
  if(e.d.immuneFire&&(kind==='fire'||kind==='flame')){
    floatText(wx,wy,'NO FIRE','#fb923c');sfx('tink');return false;
  }
  if(kind==='ghost'&&e.d.boss){
    floatText(wx,wy,'IMMUNE','#94a3b8');sfx('tink');return false;
  }
  if(e.d.noIceDmg&&kind==='ice'){
    e.freeze=Math.max(e.freeze||0,2600);
    puff(wx,wy+8,'#7dd3fc');sfx('freeze');
    floatText(wx,wy,'FREEZE!','#7dd3fc');
    return false;
  }
  if(e.heads){
    const[px,py]=playerPix();
    const h=nearestLivingHead(e,px+8,py+8);
    if(h){
      const mult=kind==='ice'?1.2:0.5;
      return damageMadHead(e,h,Math.max(1,Math.round(dmg*mult)),kind==='ice'?'#7dd3fc':col);
    }
    return false;
  }
  if(e.type==='vampire'&&!G.items.cross){
    floatText(wx,wy,'NO','#bbb');sfx('tink');
    if(!G.flags.toldCross){msg('攻撃が効かない! 十字架が必要だ…','#ff8a8a');G.flags.toldCross=1}
    return false;
  }
  if(!isMagic&&e.d.blink&&e.closed){
    floatText(wx,wy,'GUARD','#c4b5fd');sfx('tink');return false;
  }
  if(e.disguised){e.disguised=false;msg('木が突然動き出した! トレントだ!','#4ade80')}
  const mod=applyBossModifiers(e,dmg,isRanged,kind);
  e.hp-=mod.dmg;e.flash=120;
  let tagTxt=mod.tag?`${mod.dmg} ${mod.tag}`:String(mod.dmg);
  if(kind==='ice'&&!e.d.immuneTurn){
    const fDur=e.d.boss?700:1800;
    e.freeze=Math.max(e.freeze||0,fDur);
    sfx('freeze');puff(wx,wy+8,'#7dd3fc');
    if(!mod.tag)tagTxt=`${mod.dmg} ICE`;
  }
  floatText(wx,wy,tagTxt,mod.tag==='BARRIER'?'#a78bfa':kind==='ice'?'#7dd3fc':col);
  if(mod.tag==='BARRIER')sfx('tink');
  checkDragonEnrage(e);
  if(e.hp<=0){killEnemy(e);return true}
  return false;
}

function playerAttack(e){
  P.lastAct=now;P.atkAnim=120;
  const wx=(e.x+e.size/2)*TS,wy=e.y*TS;
  if(e.heads){
    const[px,py]=playerPix();
    const h=nearestLivingHead(e,px+8,py+8);
    if(h){
      const a=pAtk()*(G.mode==='attack'?1:0.5);
      const d=Math.max(1,Math.round((a-e.d.def)*0.45));
      sfx('tink');damageMadHead(e,h,d,'#94a3b8');
      if(!G.flags.toldMadHead){msg('本体の鱗は硬い! 伸びてくる3本の「首」を狙え! (ICEやLIGHTNINGも有効)','#a7f3d0');G.flags.toldMadHead=1}
      if(Math.random()<0.45)hurt(incoming(e.d.atk));
    }
    return;
  }
  if(e.burrowed){floatText(wx,wy,'MISS','#9ca3af');sfx('tink');return}
  if(e.type==='vampire'&&!G.items.cross){
    floatText(wx,wy,'NO','#bbb');sfx('tink');
    if(!G.flags.toldCross){msg('攻撃が効かない! 十字架が必要だ…','#ff8a8a');G.flags.toldCross=1}
    if(Math.random()<0.4)hurt(incoming(e.d.atk));
    return;
  }
  if(e.d.blink&&e.closed){
    floatText(wx,wy,'GUARD','#c4b5fd');sfx('tink');
    if(Math.random()<0.3)hurt(incoming(e.d.atk));
    return;
  }
  if(e.disguised){e.disguised=false;msg(e.type==='fairy_treant'?'古のトレントが目覚めた!':'木が突然動き出した! トレントだ!','#4ade80')}

  const isBack=P.dir===e.dir;
  const isFront=P.dir===OPP[e.dir];
  const isSide=!isBack&&!isFront;
  const isDragon=e.type==='dragon';
  const mult=isDragon?(isBack?1.2:isSide?1.1:1.0):(isBack?1.5:isSide?1.2:1.0);
  let counterChance=(e.stun>0||e.freeze>0)?0:(isDragon?(isBack?0.15:isSide?0.35:0.6):(isBack?0:isSide?0.15:0.45));
  const a=pAtk()*(G.mode==='attack'?1:0.5)*mult;
  let d=Math.max(1,Math.round(a*(0.85+Math.random()*0.3)-e.d.def));
  if(e.d.heavy&&d<3)d=isBack?2:1;
  const mod=applyBossModifiers(e,d,false,null);
  d=mod.dmg;

  e.hp-=d;e.flash=120;
  if(mod.tag==='BARRIER'){
    floatText(wx,wy,`${d} BARRIER`,'#a78bfa');sfx('tink');
  }else if(isBack){
    floatText(wx,wy,`${d} BACK!`,'#fde047');puff(wx,wy+8,'#fde047');sfx('backstab');
    if(!G.flags.toldBack){msg('背後攻撃! 反撃を受けずに大ダメージ!','#fde047');G.flags.toldBack=1}
  }else if(isSide){
    floatText(wx,wy,`${d} SIDE`,'#67e8f9');sfx('side');
  }else{
    floatText(wx,wy,d,'#ffffff');sfx('hit');
  }

  checkDragonEnrage(e);
  if(e.hp<=0){killEnemy(e);return}
  if(Math.random()<counterChance)hurt(incoming(e.d.atk));
}

function enemyHit(e){
  if(e.burrowed||e.stun>0||e.freeze>0)return;
  hurt(incoming(e.d.atk));
}

function gainExp(base,elv){
  let x=base;
  if(elv<G.lv-2){x=Math.floor(x/4);if(!G.flags.toldExp){msg('(弱い敵からはほとんど経験値を得られない)','#bbb');G.flags.toldExp=1}}
  if(G.lv>=MAXLV)return;
  G.exp+=x;
  while(G.lv<MAXLV&&G.exp>=needExp(G.lv)){
    G.exp-=needExp(G.lv);G.lv++;G.hp=maxHP();G.mp=maxMP();
    msg(`レベルアップ! LV${G.lv} になった!`,'#ffe066');sfx('level');
    for(const sp of SPELLS){
      if(sp.lv===G.lv&&(!sp.req||G.items[sp.req])){
        G.spell=sp.id;
        msg(`新しい魔法「${sp.n}」を覚えた! (Cで発動 / Vで切替)`,sp.col);
      }
    }
  }
  if(G.lv>=MAXLV)G.exp=0;
}

function killEnemy(e){
  enemies=enemies.filter(x=>x!==e);G.kills++;
  G.bestiary[e.type]=(G.bestiary[e.type]||0)+1;
  if(e.d.gold)G.gold+=e.d.gold;
  const cx=(e.x+e.size/2)*TS,cy=(e.y+e.size/2)*TS;
  puff(cx,cy,'#fff');
  if(e.size>1){puff(cx-12,cy-8,'#ff7a1a');puff(cx+12,cy+8,'#ff7a1a');puff(cx,cy-12,'#fde047');puff(cx-8,cy+10,'#4ade80')}
  sfx('kill');
  if(e.d.exp)gainExp(e.d.exp,e.d.lv);

  // 高レベル時のスライム逆襲イベント
  if(G.map==='world'&&e.type==='slime'&&G.lv>=5&&Math.random()<0.35&&enemies.length<7){
    const r=addEnemy('roper',e.x,e.y);r.flash=150;
    puff(cx,cy,'#ea580c');msg('スライムが怒ってローパーに変身した! (弱いものいじめに注意!)','#fb923c');
  }

  // 地下連絡道: ゴールド/レディアーマー 3体連続撃破ギミック
  if(G.map==='tunnel'&&(e.type==='lady_armor'||e.type==='gold_armor')){
    const st=G.flags.armorStreak;
    if(st.type===e.type)st.count++;else{st.type=e.type;st.count=1}
    if(e.type==='lady_armor'&&!G.flags.ladyReward){
      if(st.count>=3){
        G.flags.ladyReward=1;applyFlags();sfx('item');
        msg('レディアーマー3体連続撃破! 地下道の中央広間に「正義の盾」の宝箱が現れた!','#ffe066');
      }else msg(`レディアーマー連続撃破 (${st.count}/3)…`,'#fda4af');
    }else if(e.type==='gold_armor'&&!G.flags.goldReward){
      if(st.count>=3){
        G.flags.goldReward=1;applyFlags();sfx('gem');
        msg('ゴールドアーマー3体連続撃破! 地下道の中央広間に「青い宝石」の宝箱が現れた!','#38bdf8');
      }else msg(`ゴールドアーマー連続撃破 (${st.count}/3)…`,'#fde047');
    }
  }

  // ボス・イベント撃破
  if(e.type==='vampire'){
    G.flags.vampireDead=1;applyFlags();sfx('item');
    msg('ヴァンパイアは灰になった! 奥に「永遠のランプ」の宝箱が現れた!','#ffe066');
  }else if(e.type==='fairy_treant'){
    G.flags.fairy2Freed=1;spawnFairy(1,e.x,e.y);
    msg('古のトレントを倒した! 幹の中から2人目の妖精が現れた!','#ff9ad5');sfx('fairy');
  }else if(e.type==='wizard'){
    G.flags.wizardDead=1;spawnFairy(2,e.x,e.y);
    msg('ウィザードを倒した! 捕らわれていた妖精が現れた!','#ff9ad5');sfx('fairy');
  }else if(e.type==='mad_dragon'){
    G.flags.madDragonDead=1;applyFlags();sfx('gem');flashFx=320;shake=320;setTrack('sky');
    msg('三つ首マッドドラゴンを打ち倒した!! (+500G)','#fde047');
    msg('天空の祭壇に伝説の「天空の鎧」の宝箱が現れた!','#7dd3fc');
  }else if(e.type==='kraken'){
    G.flags.krakenDead=1;applyFlags();sfx('gem');flashFx=280;shake=280;setTrack('field');
    msg('海魔クラーケンを撃破した!! (+800G)','#fde047');
    msg('東の孤島の奥に伝説の「王者の冠」の宝箱が現れた!','#7dd3fc');
  }else if(e.type==='dragon'){
    endDragonPos={x:(e.x-cur.sx*SW+1)*TS,y:(e.y-cur.sy*SH+1)*TS};
    startEnding();return;
  }

  if(screenKey()==='world:0,1'&&!G.flags.fairy1Freed&&!enemies.some(x=>x.type==='roper')){
    G.flags.fairy1Freed=1;setT(MAPS.world,FAIRY_TREE.x,FAIRY_TREE.y,T.GRASS);
    spawnFairy(0,FAIRY_TREE.x,FAIRY_TREE.y);puff(FAIRY_TREE.x*TS+8,FAIRY_TREE.y*TS+8,'#ff9ad5');
    msg('森の大木が光り、1人目の妖精が姿を現した!','#ff9ad5');sfx('fairy');
  }
}

function collect(pk){
  pickups=pickups.filter(p=>p!==pk);G.fairies[pk.i]=1;sfx('fairy');
  const n=G.fairies.filter(Boolean).length;
  msg(`妖精を救い出した! (${n}/3)`,'#ff9ad5');
  if(n===1)msg('妖精「ありがとう…私たちは王女リーナの心のかけら。あと2人を探して!」','#ffd1ec');
  else if(n===2)msg('妖精「あと1人…3人そろえば魔竜の島へ光の橋を架けられるわ」','#ffd1ec');
  else{
    G.flags.bridge=1;applyFlags();buildMinimap();
    msg('妖精「3人そろったわ! 「北の平原」の東の端から魔竜の島へ光の橋を架けたわ!」','#ffd1ec');
    msg(hasAllGems()?'魔竜の島への橋が架かった! 3つの宝石もある、決戦だ!':'橋が架かった! ただし魔竜の結界を破るには3つの宝石(青・黄・赤)も必要だ!','#ffe066');
  }
}

function openChest(x,y){
  // 偽宝箱(ダミー)チェック
  const dc=DUMMY_CHESTS.find(d=>d.map===G.map&&d.x===x&&d.y===y&&!G.flags.dummyOpened[d.id]);
  if(dc){
    G.flags.dummyOpened[dc.id]=1;setT(MAPS[G.map],x,y,dc.base);
    puff(x*TS+8,y*TS+8,'#c084fc');sfx('roar');
    const spot=DIRS.map(([dx,dy])=>[x+dx,y+dy]).find(([sx,sy])=>isPassable(getT(MAPS[G.map],sx,sy))&&!(sx===P.x&&sy===P.y)&&!enemyAt(sx,sy,true));
    if(spot)addEnemy('ghost',spot[0],spot[1]);
    hurt(Math.max(4,Math.round(maxHP()*0.07)));
    msg('トラップ! 偽の宝箱からゴーストが飛び出した! (本物はSEARCHで見破れる!)','#ff8a8a');
    return;
  }
  const c=CHESTS.find(c=>c.map===G.map&&c.x===x&&c.y===y);
  if(!c||G.flags.chests[c.id])return;
  if(c.spawnFlag&&!G.flags[c.spawnFlag])return;
  if(c.locked){
    if(G.keys<=0){
      P.atkCd=380;sfx('tink');
      msg('施錠された宝箱だ! 「魔法の鍵」が必要だ (ウィスプの洞窟や迷宮・村の店にある)','#9ad0ff');
      return;
    }
    G.keys--;sfx('unlock');
    msg('魔法の鍵で宝箱を開けた!','#fde047');
  }
  if(c.item==='medicine'&&G.med>=1){
    if(c.hidden&&!G.flags.revealed[c.id]){G.flags.revealed[c.id]=1;setT(MAPS[c.map],c.x,c.y,T.CHEST)}
    P.atkCd=380;sfx('tink');
    msg('宝箱の中に「薬」があるが、もう1個持っているため持てない! (最大1個)','#fde047');
    return;
  }
  G.flags.chests[c.id]=1;G.flags.revealed[c.id]=1;setT(MAPS[G.map],x,y,c.base);
  if(c.gold){
    G.gold+=c.gold;puff(x*TS+8,y*TS+8,'#fde047');sfx('item');
    msg(`宝箱を開けた! 金貨 ${c.gold}G を手に入れた!`,'#ffe066');
    return;
  }
  if(c.item==='medicine')G.med=1;
  else if(c.item==='key')G.keys=Math.min(5,G.keys+1);
  else G.items[c.item]=1;
  if(c.item==='ruby')G.hp+=25;
  if(c.item==='dragon_ring')G.hp+=35;
  if(c.item==='magic_ring'||c.item==='hero_crown')G.mp=maxMP();
  if(c.item==='tome_flash'){
    if(G.lv>=10){G.spell='lightning';msg('雷光の書を読み解いた! 貫通魔法「LIGHTNING」が使えるようになった!','#fef08a')}
    else msg('雷光の書を手に入れた! LV10以上になると貫通魔法「LIGHTNING」が使える!','#fef08a');
  }
  const isGem=c.item.startsWith('gem_')||c.item==='sky_key'||c.item==='sky_armor'||c.item==='dragon_ring'||c.item==='hero_crown';
  puff(x*TS+8,y*TS+8,isGem?'#38bdf8':'#ffe066');
  sfx(isGem?'gem':'item');
  const prefix=c.hidden?'隠し宝箱を発見! ':c.realOf7?'本物の宝箱を引き当てた! ':'宝箱を開けた! ';
  msg(`${prefix}「${ITEMS[c.item].n}」を手に入れた (${ITEMS[c.item].d})`,isGem?'#7dd3fc':'#ffe066');
}

function bumpSwitch(nx,ny){
  const sw=SWITCHES.find(s=>s.map===G.map&&s.x===nx&&s.y===ny);
  if(!sw)return;
  P.atkCd=380;P.atkAnim=90;P.lastAct=now;
  if(sw.kind==='mirror'){
    G.flags.labyrinthFlip=G.flags.labyrinthFlip?0:1;
    applyFlags();sfx('switch');flashFx=140;
    puff(nx*TS+8,ny*TS+8,G.flags.labyrinthFlip?'#f472b6':'#38bdf8');
    msg(G.flags.labyrinthFlip?'水晶が紅く輝いた! 青の壁が沈み、紅の壁がせり上がった! (裏モード)':'水晶が蒼く輝いた! 紅の壁が沈み、青の壁がせり上がった! (表モード)','#c4b5fd');
  }else if(sw.kind==='elevator'){
    if(!G.flags.elevatorOn){
      G.flags.elevatorOn=1;applyFlags();sfx('elevator');flashFx=240;
      puff(nx*TS+8,ny*TS+8,'#67e8f9');
      msg('天空の昇降機が起動した! 1Fと3Fの魔法陣で瞬時に行き来できる!','#67e8f9');
    }else{
      sfx('mode');
      msg('天空の昇降機は起動中だ。下の魔法陣に乗ると 1F へ一気に降りられる!','#9ad0ff');
    }
  }else if(sw.kind==='drain'){
    if(!G.flags.drained){
      G.flags.drained=1;applyFlags();buildMinimap();
      sfx('rumble');setTimeout(()=>sfx('elevator'),380);
      shake=650;flashFx=340;
      puff(nx*TS+8,ny*TS+8,'#38bdf8');
      msg('ゴゴゴゴ……!! 城の古の水門が開き、地上の「妖精の湖」と「東の川」の水が一気に干上がった!!','#38bdf8');
      msg('湖底の秘宝や、川向こうの「東の孤島」へ歩いて渡れるようになったぞ!','#fde047');
    }else{
      sfx('mode');
      msg('古の水門はすでに開かれている。地上の妖精の湖と東の川は干上がったままだ!','#9ad0ff');
    }
  }
}

function bumpFaceRock(nx,ny,dx,dy){
  P.atkCd=380;P.atkAnim=100;P.lastAct=now;
  const fr=FACE_ROCKS.find(r=>r.map===G.map&&!G.flags.pushedRocks[r.id]&&r.x===nx&&r.y===ny);
  if(fr&&fr.dx===dx&&fr.dy===dy){
    G.flags.pushedRocks[fr.id]=1;applyFlags();sfx('push');shake=170;
    puff(fr.tx*TS+8,fr.ty*TS+8,'#cbd5e1');
    msg('ゴゴゴ…人面岩が動き、奥への隠し通路が開いた!','#fde047');
  }else{
    sfx('tink');
    msg('不気味な彫刻の人面岩だ…動かせる方向から押してみよう。','#cbd5e1');
  }
}

function bumpBeeTree(nx,ny){
  const bt=BEE_TREES.find(b=>b.map===G.map&&b.x===nx&&b.y===ny);
  if(!bt)return;
  P.atkCd=360;P.atkAnim=100;P.lastAct=now;
  puff(nx*TS+8,ny*TS+8,'#fde047');sfx('buzz');
  if(bt.reward==='medicine'&&!G.flags.beeClaimed[bt.id]){
    if(G.med>=1){
      msg('蜂の巣の奥に「薬」が見えるが、もう1個持っているため持てない! ワスプが飛び出した!','#facc15');
    }else{
      G.flags.beeClaimed[bt.id]=1;G.med=1;sfx('item');
      msg('蜂の巣の奥から「薬」を見つけた! だがワスプが飛び出した!','#ffe066');
    }
  }else{
    msg('木を揺らしたら蜂の巣からワスプが飛び出した!','#facc15');
  }
  const curWasps=enemies.filter(e=>e.type==='wasp').length;
  const toSpawn=Math.max(0,Math.min(2,4-curWasps));
  const reach=floodScreen(MAPS[G.map],P.x,P.y,cur.sx,cur.sy);
  for(let i=0;i<toSpawn;i++){
    const spot=DIRS.map(([dx,dy])=>[nx+dx,ny+dy]).find(([sx,sy])=>isPassable(getT(MAPS[G.map],sx,sy))&&!(sx===P.x&&sy===P.y)&&!enemyAt(sx,sy,true));
    if(spot)addEnemy('wasp',spot[0],spot[1]);
    else spawnRandom('wasp',reach);
  }
}

function burnDeadTree(tx,ty){
  const dt=DEAD_TREES.find(d=>d.map===G.map&&d.x===tx&&d.y===ty&&!G.flags.burned[d.id]);
  if(!dt)return false;
  G.flags.burned[dt.id]=1;setT(MAPS[dt.map],dt.x,dt.y,dt.base);
  puff(tx*TS+8,ty*TS+8,'#fb923c');puff(tx*TS+8,ty*TS+8,'#fde047');
  sfx('burn');msg('枯れ木が燃え尽きて奥への道が開けた!','#fb923c');
  return true;
}

// ================= 更新 =================
function tryMove(dx,dy){
  const m=MAPS[G.map],nx=P.x+dx,ny=P.y+dy;
  if(nx<0||ny<0||nx>=m.w||ny>=m.h)return;
  const npc=npcAt(nx,ny);
  if(npc){if(P.atkCd<=0)interactNPC(npc);return}
  // マッドドラゴンの首ヒット優先!
  const mh=madHeadAtTile(nx,ny);
  if(mh){if(P.atkCd<=0){playerAttackMadHead(mh.e,mh.h);P.atkCd=G.items.warrior_stone?145:240}return}
  const e=enemyAt(nx,ny);
  if(e){if(P.atkCd<=0){playerAttack(e);P.atkCd=G.items.warrior_stone?145:240}return}
  const t=getT(m,nx,ny);
  if(t===T.LOCKED_CHEST){if(P.atkCd<=0)openChest(nx,ny);return}
  if(t===T.SWITCH_OFF||t===T.SWITCH_ON){if(P.atkCd<=0)bumpSwitch(nx,ny);return}
  if(t===T.SPRING){
    if(P.atkCd<=0){
      P.atkCd=450;P.lastAct=now;
      G.hp=maxHP();G.mp=maxMP();
      sfx('inn');save(true);
      puff(nx*TS+8,ny*TS+8,'#67e8f9');
      msg('聖なる泉の力でLIFE・MPが全回復し、セーブした!','#67e8f9');
    }
    return;
  }
  if(t===T.FACE_ROCK){if(P.atkCd<=0)bumpFaceRock(nx,ny,dx,dy);return}
  if(t===T.BEE_TREE){if(P.atkCd<=0)bumpBeeTree(nx,ny);return}
  if(t===T.DEAD_TREE){if(P.atkCd<=0){P.atkCd=450;msg('乾いた枯れ木が道を塞いでいる…FIREかLIGHTNINGなら燃やせそうだ。','#fb923c')}return}
  if(t===T.TOWER_DOOR){
    if(P.atkCd<=0){
      P.atkCd=450;
      if(G.items.sky_key){
        G.flags.towerOpen=1;applyFlags();sfx('elevator');flashFx=280;
        msg('「天空の鍵」が輝き、天空の塔の古の封印が解かれた! さあ中へ入ろう!','#7dd3fc');
      }else{
        msg('天空の塔の扉は古の封印で閉ざされている…ローパーの森の『幻の表裏迷宮』に「天空の鍵」が眠るという。','#7dd3fc');
      }
    }
    return;
  }
  if(t===T.SIGN){
    if(P.atkCd<=0){P.atkCd=450;const sg=SIGNS.find(s=>s.map===G.map&&s.x===nx&&s.y===ny);msg(sg?sg.text:'古い立て札だ。','#e2e8f0')}
    return;
  }
  if(!isPassable(t))return;
  P.fx=P.x;P.fy=P.y;P.x=nx;P.y=ny;P.t=0;P.moving=true;P.lastAct=now;P.anim^=1;
  const sx=Math.floor(nx/SW),sy=Math.floor(ny/SH);
  if(sx!==cur.sx||sy!==cur.sy){P.fx=nx;P.fy=ny;P.t=1;P.moving=false;enterScreen();onArrive()}
}

function onArrive(){
  const t=getT(MAPS[G.map],P.x,P.y);
  const hid=CHESTS.find(c=>c.map===G.map&&c.hidden&&!G.flags.chests[c.id]&&c.x===P.x&&c.y===P.y);
  if(t===T.CHEST||hid)openChest(P.x,P.y);
  // エレベーター (天空の塔 1F <-> 3F)
  if(t===T.ELEVATOR&&G.map==='tower'){
    if(!G.flags.elevatorOn){
      msg('天空の昇降機は停止している。3Fの起動スイッチを押せば 1F⇔3F が直通になるぞ!','#9ad0ff');
    }else if(P.x===3&&P.y===3){
      warp('tower',43,5,'down');sfx('elevator');
      msg('天空の昇降機で一気に 3F へ上昇した!','#67e8f9');return;
    }else if(P.x===43&&P.y===4){
      warp('tower',3,4,'down');sfx('elevator');
      msg('天空の昇降機で一気に 1F へ降りた!','#67e8f9');return;
    }
  }
  const portal=PORTALS.find(pt=>pt.from===G.map&&pt.x===P.x&&pt.y===P.y);
  if(portal){
    warp(portal.to,portal.tx,portal.ty,portal.dir);
    if(portal.msgDark&&!G.items.lamp)msg(portal.msg+' (暗くて見えない…廃教会でランプを取ろう!)','#9ad0ff');
    else msg(portal.msg,'#9ad0ff');
    return;
  }
  const pk=pickups.find(p=>p.x===P.x&&p.y===P.y);if(pk)collect(pk);
}

function vecToDir(dx,dy){
  if(Math.abs(dx)>=Math.abs(dy))return dx>=0?'right':'left';
  return dy>=0?'down':'up';
}

function tryEnemyMove(e,mx,my){
  const nx=e.x+mx,ny=e.y+my,s=e.size,bx=cur.sx*SW,by=cur.sy*SH,m=MAPS[G.map];
  e.dir=vecToDir(mx,my);
  if(mx)e.face=mx;
  if(e.type==='mad_dragon'){
    // マッドドラゴン本体は祭壇の上半分を威圧的に左右移動
    if(nx<26||nx>33||ny<2||ny>4)return false;
  }
  if(!e.burrowed&&P.x>=nx&&P.x<nx+s&&P.y>=ny&&P.y<ny+s){enemyHit(e);return true}
  for(let yy=ny;yy<ny+s;yy++)for(let xx=nx;xx<nx+s;xx++){
    if(xx<bx||yy<by||xx>=bx+SW||yy>=by+SH)return false;
    if(!enemyCan(e.d,getT(m,xx,yy)))return false;
    const o=enemyAt(xx,yy,true);if(o&&o!==e)return false;
    if(npcAt(xx,yy)||pickups.some(p=>p.x===xx&&p.y===yy))return false;
  }
  e.fx=e.x;e.fy=e.y;e.x=nx;e.y=ny;e.t=0;e.moving=true;
  const spd=e.enraged?e.d.spd*0.72:e.d.spd;
  e.mms=e.d.flee?Math.min(90,spd*0.78):Math.min(200,spd*0.48);e.anim^=1;
  return true;
}

function escapeEnemy(e){
  enemies=enemies.filter(x=>x!==e);
  const cx=(e.x+e.size/2)*TS,cy=(e.y+e.size/2)*TS;
  puff(cx,cy,'#e2e8f0');puff(cx,cy,'#67e8f9');
  floatText(cx,e.y*TS,'ESCAPE!','#e2e8f0');
  sfx('warp');
  msg(`${e.d.n}は素早く画面外へ逃げ去った!`,'#cbd5e1');
}

function enemyCastLightning(e){
  const m=MAPS[G.map],bx=cur.sx*VW,by=cur.sy*VH;
  const sx=(lerp(e.fx,e.x,e.t)+e.size/2)*TS,sy=(lerp(e.fy,e.y,e.t)+e.size/2)*TS;
  const[ppx,ppy]=playerPix(),px=ppx+8,py=ppy+8;
  const rx0=px-sx,ry0=py-sy;
  let dx=0,dy=0;
  if(Math.abs(rx0)<=18&&Math.abs(ry0)>6){dy=ry0>=0?1:-1}
  else if(Math.abs(ry0)<=18&&Math.abs(rx0)>6){dx=rx0>=0?1:-1}
  else if(Math.abs(rx0)>=Math.abs(ry0)){dx=rx0>=0?1:-1}
  else{dy=ry0>=0?1:-1}
  e.dir=vecToDir(dx,dy);if(dx)e.face=dx;
  let exEnd=sx,eyEnd=sy,hitWall=false;
  for(let dist=4;dist<=VW+VH;dist+=4){
    const cx=sx+dx*dist,cy=sy+dy*dist;
    if(cx<bx||cy<by||cx>bx+VW||cy>by+VH){
      exEnd=clamp(cx,bx,bx+VW);eyEnd=clamp(cy,by,by+VH);break;
    }
    const tx=Math.floor(cx/TS),ty=Math.floor(cy/TS),t=getT(m,tx,ty);
    if(t<0||isSolidBlock(t)){exEnd=cx-dx*2;eyEnd=cy-dy*2;hitWall=true;break}
    exEnd=cx;eyEnd=cy;
  }
  const len=Math.max(8,Math.hypot(exEnd-sx,eyEnd-sy));
  const segs=Math.max(3,Math.round(len/18));
  const pts=[[sx,sy]];
  for(let i=1;i<segs;i++){
    const t=i/segs,jit=(Math.random()*12-6);
    pts.push([lerp(sx,exEnd,t)+(dy?jit:0),lerp(sy,eyEnd,t)+(dx?jit:0)]);
  }
  pts.push([exEnd,eyEnd]);
  fx.push({k:'bolt',x:sx,y:sy,pts,life:280,max:280,enemy:1});
  if(hitWall)puff(exEnd,eyEnd,'#67e8f9');
  sfx('flash');shake=170;
  floatText(sx,sy-10,'ZAP!','#67e8f9');
  const rx=px-sx,ry=py-sy;
  const along=rx*dx+ry*dy,perp=Math.abs(rx*dy-ry*dx);
  if(along>4&&along<=len+10&&perp<=13){
    hurt(incoming(e.d.atk+19,'breath'),'lightning');
    puff(px,py,'#67e8f9');
  }
}

function enemyAct(e){
  if(e.stun>0||e.freeze>0||e.d.immobile)return;
  if(e.d.flee){
    if(e.fleeState==='pause')return;
    const m=MAPS[G.map],bx=cur.sx*SW,by=cur.sy*SH;
    if(e.escapeGrace<=0){
      const canExit=DIRS.some(([mx,my])=>{
        const nx=e.x+mx,ny=e.y+my;
        return (nx<bx||ny<by||nx>=bx+SW||ny>=by+SH)&&nx>=0&&ny>=0&&nx<m.w&&ny<m.h&&isPassable(getT(m,nx,ny));
      });
      if(canExit){escapeEnemy(e);return}
    }
    const cand=DIRS.filter(([mx,my])=>{
      const nx=e.x+mx,ny=e.y+my;
      if(nx===P.x&&ny===P.y)return false;
      if(nx<bx||ny<by||nx>=bx+SW||ny>=by+SH)return false;
      return enemyCan(e.d,getT(m,nx,ny))&&!enemyAt(nx,ny,true)&&!npcAt(nx,ny);
    }).map(([mx,my])=>{
      const nx=e.x+mx,ny=e.y+my;
      const pDist=Math.hypot(nx-P.x,ny-P.y);
      const edgeDist=Math.min(nx-bx,bx+SW-1-nx,ny-by,by+SH-1-ny);
      return{mx,my,score:pDist*1.4-edgeDist*0.55+(Math.random()*0.45)};
    }).sort((a,b)=>b.score-a.score);
    for(const c of cand){if(tryEnemyMove(e,c.mx,c.my))return}
    return;
  }
  if(e.disguised){
    if(Math.abs(P.x-e.x)+Math.abs(P.y-e.y)<=2){
      e.disguised=false;puff(e.x*TS+8,e.y*TS+8,'#4ade80');
      msg(e.type==='fairy_treant'?'古のトレントが目覚めた!':'木が突然動き出した! トレントだ!','#4ade80');
    }
    return;
  }
  const s=e.size,cx=e.x+(s-1)/2,cy=e.y+(s-1)/2,dx=P.x-cx,dy=P.y-cy,dist=Math.abs(dx)+Math.abs(dy);
  let dirs;
  if(e.type==='mad_dragon'){
    const mx=Math.sign(dx)||(Math.random()<0.5?-1:1);
    dirs=[[mx,0],[0,Math.random()<0.5?-1:1]];
  }else if(Math.random()<e.d.chase&&dist<12){
    const ax=Math.abs(dx)>=Math.abs(dy);
    const d1=ax?[Math.sign(dx),0]:[0,Math.sign(dy)],d2=ax?[0,Math.sign(dy)]:[Math.sign(dx),0];
    dirs=[d1,d2];
  }else{
    if(Math.random()<0.25)return;
    dirs=[DIRS[Math.random()*4|0]];
  }
  for(const[mx,my]of dirs){if(!mx&&!my)continue;if(tryEnemyMove(e,mx,my))return}
}

function teleport(e,minDist=4){
  const c=freeTiles(e.type,null,minDist);if(!c.length)return;
  let picked=null;
  if(e.size>1){
    const valid=c.filter(([x,y])=>x>=cur.sx*SW+2&&x<=cur.sx*SW+SW-4&&y>=cur.sy*SH+2&&y<=cur.sy*SH+SH-4&&enemyCan(e.d,getT(MAPS[G.map],x+1,y))&&enemyCan(e.d,getT(MAPS[G.map],x,y+1))&&enemyCan(e.d,getT(MAPS[G.map],x+1,y+1)));
    if(valid.length)picked=valid[Math.random()*valid.length|0];
  }else picked=c[Math.random()*c.length|0];
  if(!picked)return;
  puff((e.x+e.size/2)*TS,(e.y+e.size/2)*TS,'#c084fc');
  e.x=e.fx=picked[0];e.y=e.fy=picked[1];e.t=1;e.moving=false;
  puff((e.x+e.size/2)*TS,(e.y+e.size/2)*TS,'#c084fc');sfx('warp');
}

function shoot(e,speed,dmg,col,spreadAngles,src){
  const ex=(lerp(e.fx,e.x,e.t)+e.size/2)*TS,ey=(lerp(e.fy,e.y,e.t)+e.size/2)*TS;
  const[px,py]=playerPix();
  e.dir=vecToDir(px+8-ex,py+8-ey);
  const a=Math.atan2(py+8-ey,px+8-ex);
  const angs=spreadAngles?spreadAngles.map(off=>a+off):[a];
  for(const an of angs)projs.push({team:'enemy',src,x:ex,y:ey,vx:Math.cos(an)*speed,vy:Math.sin(an)*speed,dmg,col,life:4200,r:e.size>1?4:3});
  sfx('shoot');
}

// 三つ首マッドドラゴン AI (3本の伸びる首＋ブレス!)
function updateMadDragon(e,dt){
  const bx=(lerp(e.fx,e.x,e.t)+1)*TS,by=lerp(e.fy,e.y,e.t)*TS+10;
  const[ppx,ppy]=playerPix(),px=ppx+8,py=ppy+8;
  const alive=e.heads.filter(h=>h.hp>0).length;
  const tempo=alive===1?0.58:alive===2?0.78:1.0;

  for(const h of e.heads){
    if(h.hp<=0)continue;
    if(h.flash>0)h.flash-=dt;
    const ax=bx+h.ox,ay=by+h.oy;
    const idleX=ax+h.ox*0.55+Math.sin(now/420+h.phase)*8;
    const idleY=ay+20+Math.cos(now/330+h.phase)*5;

    if(h.state==='idle'){
      h.hx=lerp(h.hx,idleX,Math.min(1,dt/140));
      h.hy=lerp(h.hy,idleY,Math.min(1,dt/140));
      h.timer-=dt;
      if(h.timer<=0){
        h.state='lunge';h.t=0;h.fired=false;
        const ang=Math.atan2(py-ay,px-ax);
        const reach=Math.min(62,Math.max(36,Math.hypot(px-ax,py-ay)+6));
        h.lx=ax+Math.cos(ang)*reach;
        h.ly=ay+Math.sin(ang)*reach;
      }
    }else if(h.state==='lunge'){
      h.t+=dt/(430*tempo);
      const k=Math.min(1,h.t);
      const ease=1-(1-k)*(1-k);
      h.hx=lerp(idleX,h.lx,ease);
      h.hy=lerp(idleY,h.ly,ease);
      if(k>=0.85&&!h.fired){
        h.fired=true;
        const a=Math.atan2(py-h.hy,px-h.hx);
        const spreads=alive===1?[-0.24,0,0.24]:[0];
        for(const off of spreads){
          projs.push({team:'enemy',src:'breath',x:h.hx,y:h.hy,vx:Math.cos(a+off)*0.095,vy:Math.sin(a+off)*0.095,dmg:24,col:'#4ade80',life:3600,r:3.5});
        }
        sfx('shoot');
      }
      if(h.t>=1){h.state='retract';h.t=0}
    }else if(h.state==='retract'){
      h.t+=dt/(520*tempo);
      const k=Math.min(1,h.t);
      h.hx=lerp(h.lx,idleX,k);
      h.hy=lerp(h.ly,idleY,k);
      if(h.t>=1){
        h.state='idle';
        h.timer=(1100+Math.random()*900)*tempo;
      }
    }
    // 伸びた頭がプレイヤーに接触したら咬みつきダメージ!
    if(Math.hypot(h.hx-px,h.hy-py)<11){
      hurt(incoming(e.d.atk));
    }
  }
}

function specialAI(e,dt){
  if(e.stun>0||e.freeze>0)return;
  if(e.heads){updateMadDragon(e,dt);return}
  if(e.d.flee){
    if(e.escapeGrace>0)e.escapeGrace-=dt;
    if(e.fleeState==='pause'){
      e.pauseT-=dt;
      const[ppx,ppy]=playerPix();
      e.dir=vecToDir(ppx-e.x*TS,ppy-e.y*TS);
      if(e.pauseT<=0){
        enemyCastLightning(e);
        e.fleeState='run';
        e.pauseCd=1400+Math.random()*1100;
        e.timer=95;
      }
      return;
    }else{
      e.pauseCd-=dt;
      if(e.pauseCd<=0&&!e.moving){
        e.fleeState='pause';
        e.pauseT=550;
        puff((e.x+.5)*TS,(e.y+.5)*TS,'#67e8f9');
        return;
      }
    }
  }
  if(e.d.burrow){
    e.burrowCd-=dt;
    if(e.burrowCd<=0){
      e.burrowed=!e.burrowed;
      e.burrowCd=e.burrowed?1800+Math.random()*900:2600+Math.random()*1200;
      puff((e.x+.5)*TS,(e.y+.5)*TS,'#a16207');
    }
  }
  if(e.d.blink){
    e.blinkCd-=dt;
    if(e.blinkCd<=0){e.closed=!e.closed;e.blinkCd=e.closed?1500+Math.random()*700:2200+Math.random()*900}
  }
  if(e.d.shooter==='leaf'){
    e.cd-=dt;
    if(e.cd<=0&&Math.abs(P.x-e.x)+Math.abs(P.y-e.y)<=8){e.cd=2100+Math.random()*600;shoot(e,0.085,e.d.atk,'#4ade80')}
  }
  if(e.d.shooter==='fire'){
    e.cd-=dt;
    if(e.cd<=0&&Math.abs(P.x-e.x)+Math.abs(P.y-e.y)<=10){e.cd=1900+Math.random()*650;shoot(e,0.092,e.d.atk,'#fb923c',null,'fire_enemy')}
  }
  if(!e.d.boss)return;
  e.cd-=dt;if(e.cd>0)return;

  if(e.type==='wizard'){
    e.cd=1350+Math.random()*750;
    if(Math.random()<0.28)teleport(e);
    else shoot(e,0.095,18,'#c084fc',null,'wizard_spell');
  }else if(e.type==='vampire'){
    e.cd=2400;
    if(Math.random()<0.38)teleport(e);
  }else if(e.type==='dragon'){
    const dist=Math.hypot(P.x-(e.x+0.5),P.y-(e.y+0.5));
    if(e.enraged){
      e.cd=820+Math.random()*320;
      const r=Math.random();
      if(dist<3.2&&r<0.42){
        const ex=(e.x+1)*TS,ey=(e.y+1)*TS;
        for(let i=0;i<10;i++){
          const a=i*Math.PI/5+Math.random()*0.18;
          projs.push({team:'enemy',src:'breath',x:ex,y:ey,vx:Math.cos(a)*0.105,vy:Math.sin(a)*0.105,dmg:36,col:'#ff5252',life:3200,r:4});
        }
        sfx('roar');
      }else if(r<0.24){
        teleport(e,5);
        shoot(e,0.115,34,'#ff5252',[-0.32,0,0.32],'breath');
      }else{
        shoot(e,0.118,34,'#ff5252',[-0.6,-0.4,-0.2,0,0.2,0.4,0.6],'breath');
      }
    }else{
      e.cd=1050+Math.random()*350;
      const r=Math.random();
      if(r<0.22){
        teleport(e,5);
      }else{
        shoot(e,0.108,29,'#ff7a1a',[-0.44,-0.22,0,0.22,0.44],'breath');
      }
    }
  }else if(e.type==='kraken'){
    if(e.enraged){
      e.cd=850+Math.random()*300;
      if(Math.random()<0.48){
        const ex=(e.x+1)*TS,ey=(e.y+1)*TS;
        for(let i=0;i<8;i++){
          const a=i*Math.PI/4+Math.random()*0.2;
          projs.push({team:'enemy',src:'breath',x:ex,y:ey,vx:Math.cos(a)*0.098,vy:Math.sin(a)*0.098,dmg:30,col:'#6366f1',life:3600,r:4});
        }
        sfx('shoot');
      }else{
        shoot(e,0.105,28,'#38bdf8',[-0.5,-0.25,0,0.25,0.5],'breath');
      }
    }else{
      e.cd=1150+Math.random()*350;
      shoot(e,0.095,26,'#38bdf8',[-0.45,-0.15,0.15,0.45],'breath');
    }
  }
}

function update(dt){
  G.time+=dt;P.inv-=dt;P.atkCd-=dt;P.shootCd-=dt;P.atkAnim-=dt;
  if(shake>0)shake-=dt;if(fade>0)fade-=dt/220;if(flashFx>0)flashFx-=dt;if(searchTimer>0)searchTimer-=dt;

  // プレイヤー
  if(P.moving){P.t+=dt/MOVE_MS;if(P.t>=1){P.t=1;P.moving=false;onArrive()}}
  if(!P.moving&&state==='play'){const d=dirStack[dirStack.length-1];if(d){P.dir=d;tryMove(...DIRV[d])}}

  // 魔竜の城・玉座の間: お供のダークナイトは倒されても別の方角から増援が来て常に2体前後を維持
  if(screenKey()==='castle:0,0'&&state==='play'&&enemies.some(e=>e.type==='dragon'&&e.hp>0)){
    const knights=enemies.filter(e=>e.type==='knight'&&e.hp>0).length;
    if(knights<2){
      knightSpawnCd-=dt;
      if(knightSpawnCd<=0){
        summonCastleKnight(false);
        knightSpawnCd=knights===0?2200:3800;
      }
    }else{
      knightSpawnCd=3400;
    }
  }

  // 敵
  for(const e of enemies.slice()){
    if(e.flash>0)e.flash-=dt;
    if(e.stun>0)e.stun-=dt;
    if(e.freeze>0)e.freeze-=dt;
    if(e.moving){e.t+=dt/e.mms;if(e.t>=1){e.t=1;e.moving=false}}
    specialAI(e,dt);
    e.timer-=dt;
    const spd=e.enraged?e.d.spd*0.68:e.d.spd;
    if(e.timer<=0&&!e.moving&&state==='play'){e.timer=e.d.flee?spd*(0.85+Math.random()*0.25):spd*(0.7+Math.random()*0.6);enemyAct(e)}
  }

  // 飛び道具 (GHOSTの動的追尾＋高速弾サブステップ判定)
  const m=MAPS[G.map],[ppx,ppy]=playerPix(),bx=cur.sx*VW,by=cur.sy*VH;
  const hasNonBoss=enemies.some(e=>e.hp>0&&!e.burrowed&&!e.d.boss);
  for(const p of projs){
    p.life-=dt;
    // GHOST魔法: その時点で幽霊から最も近い非ボス敵を常に再選定して自動追尾!
    if(p.kind==='ghost'&&p.life>0){
      let best=null,bd=1e9,bex=0,bey=0;
      for(const e of enemies){
        if(e.hp<=0||e.burrowed||e.d.boss)continue;
        const ex=(lerp(e.fx,e.x,e.t)+e.size/2)*TS,ey=(lerp(e.fy,e.y,e.t)+e.size/2)*TS;
        const d=Math.hypot(ex-p.x,ey-p.y);
        if(d<bd){bd=d;best=e;bex=ex;bey=ey}
      }
      if(best&&bd>1){
        const tx=(bex-p.x)/bd*p.spd,ty=(bey-p.y)/bd*p.spd;
        const turn=Math.min(1,dt/90);
        const nvx=lerp(p.vx,tx,turn),nvy=lerp(p.vy,ty,turn);
        const nm=Math.hypot(nvx,nvy)||p.spd;
        p.vx=nvx/nm*p.spd;p.vy=nvy/nm*p.spd;
      }
    }
    const steps=Math.max(1,Math.ceil(Math.hypot(p.vx*dt,p.vy*dt)/6));
    const sdt=dt/steps;
    for(let st=0;st<steps&&p.life>0;st++){
      p.x+=p.vx*sdt;p.y+=p.vy*sdt;
      const tx=Math.floor(p.x/TS),ty=Math.floor(p.y/TS),t=getT(m,tx,ty);
      if(p.x<bx||p.y<by||p.x>bx+VW||p.y>by+VH||t<0){p.life=0;break}
      if(p.team==='player'&&p.kind==='fire'&&t===T.DEAD_TREE){
        burnDeadTree(tx,ty);p.life=0;break;
      }
      const blocked=isSolidBlock(t);
      if(blocked&&!p.pierceWall){p.life=0;puff(p.x,p.y,p.col);break}

      if(p.team==='player'){
        let hitDone=false;
        for(const e of enemies.slice()){
          if(e.hp<=0||e.burrowed)continue;
          // GHOSTはボスに効かない (他に雑魚がいればボスを素通りして雑魚を追う!)
          if(p.kind==='ghost'&&e.d.boss&&hasNonBoss)continue;
          if(e.heads){
            for(const h of e.heads){
              if(h.hp<=0)continue;
              if(Math.hypot(p.x-h.hx,p.y-h.hy)<12){
                if(e.d.immuneFire&&(p.kind==='fire'||p.kind==='flame')){
                  floatText(h.hx,h.hy-8,'NO FIRE','#fb923c');sfx('tink');puff(p.x,p.y,'#fb923c');p.life=0;hitDone=true;break;
                }
                if(p.kind==='ghost'){
                  floatText(h.hx,h.hy-8,'IMMUNE','#94a3b8');sfx('tink');puff(p.x,p.y,p.col);p.life=0;hitDone=true;break;
                }
                const effDef=Math.round(e.d.def*0.75*(1-(p.armorPierce||0)));
                let dmg=Math.max(2,Math.round(p.dmg*(0.9+Math.random()*0.2)-effDef));
                if(p.kind==='ice')dmg=Math.round(dmg*1.2);
                damageMadHead(e,h,dmg,p.kind==='ice'?'#7dd3fc':p.col);
                sfx('hit');puff(p.x,p.y,p.col);p.life=0;hitDone=true;break;
              }
            }
            if(hitDone)break;
          }
          const ex=(lerp(e.fx,e.x,e.t)+e.size/2)*TS,ey=(lerp(e.fy,e.y,e.t)+e.size/2)*TS;
          if(Math.hypot(p.x-ex,p.y-ey)<(e.size*8+4)){
            const isMag=p.kind==='fire'||p.kind==='ice'||p.kind==='ghost';
            const effDef=Math.round(e.d.def*(1-(p.armorPierce||0)));
            const dmg=Math.max(1,Math.round(p.dmg*(0.9+Math.random()*0.2)-effDef));
            damageEnemy(e,dmg,p.col,isMag,true,p.kind);
            if(!e.d.immuneMagic&&!(e.d.immuneFire&&(p.kind==='fire'||p.kind==='flame'))&&!(p.kind==='ghost'&&e.d.boss))sfx('hit');
            puff(p.x,p.y,p.col);
            p.life=0;break;
          }
        }
      }else{
        if(Math.hypot(p.x-(ppx+8),p.y-(ppy+8))<9){hurt(incoming(p.dmg,p.src),p.src);p.life=0;break}
      }
    }
  }
  projs=projs.filter(p=>p.life>0);

  // LIFE 回復 (地上フィールド・雲の浮島・城の聖なる泉で静止時)
  const mh=maxHP();
  const isField=G.map==='world'||G.map==='sky'||screenKey()==='castle:1,1';
  if(isField&&!P.moving&&now-P.lastAct>700&&now-P.lastHurt>1000&&G.hp<mh){
    regenAcc+=dt;
    if(regenAcc>=220){regenAcc=0;G.hp=Math.min(mh,G.hp+Math.max(1,Math.round(mh/40)))}
  }else regenAcc=0;
  if(G.hp>mh)G.hp=mh;

  // MP 自然回復
  const mmp=maxMP();
  if(G.mp<mmp){
    mpAcc+=dt;
    const iv=(isField?750:1400)*(G.items.magic_ring?0.5:1);
    if(mpAcc>=iv){mpAcc=0;G.mp=Math.min(mmp,G.mp+1)}
  }else mpAcc=0;
  if(G.mp>mmp)G.mp=mmp;
}

// ================= 描画 =================
function drawSpr(img,x,y,flip){
  x=Math.round(x);y=Math.round(y);
  if(flip){ctx.save();ctx.translate(x+img.width,y);ctx.scale(-1,1);ctx.drawImage(img,0,0);ctx.restore()}
  else ctx.drawImage(img,x,y);
}
function drawFacingPip(cx,cy,dir,r){
  const[dx,dy]=DIRV[dir];
  const px=Math.round(cx+dx*(r+2)),py=Math.round(cy+dy*(r+1));
  ctx.fillStyle='rgba(255,240,160,0.65)';ctx.fillRect(px-1,py-1,2,2);
}

// 三つ首マッドドラゴン描画 (本体 + 3本のうねる鱗の首 + 独立アニメーション頭)
function drawMadDragon(e,ox,oy){
  const ex=(lerp(e.fx,e.x,e.t)-ox)*TS,ey=(lerp(e.fy,e.y,e.t)-oy)*TS;
  const im=IMG.mad_dragon,fi=Math.floor(now/340)%2;
  ctx.fillStyle='rgba(0,0,0,0.28)';ctx.beginPath();ctx.ellipse(ex+16,ey+30,15,4,0,0,7);ctx.fill();
  drawSpr(e.flash>0?im.w[fi]:im.f[fi],ex,ey,false);

  const bx=ex+16,by=ey+10;
  for(const h of e.heads){
    if(h.hp<=0)continue;
    const ax=bx+h.ox,ay=by+h.oy;
    const hx=h.hx-ox*TS,hy=h.hy-oy*TS;
    // うねる首節 (5セグメントの二次ベジェ曲線)
    const mx=(ax+hx)/2+Math.sin(now/260+h.phase)*5;
    const my=(ay+hy)/2-4;
    for(let s=1;s<=5;s++){
      const t=s/6;
      const sx=(1-t)*(1-t)*ax+2*(1-t)*t*mx+t*t*hx;
      const sy=(1-t)*(1-t)*ay+2*(1-t)*t*my+t*t*hy;
      ctx.fillStyle='#0a1f10';ctx.beginPath();ctx.arc(sx,sy,4.2,0,7);ctx.fill();
      ctx.fillStyle=h.flash>0?'#fff':(s%2?'#16a34a':'#15803d');ctx.beginPath();ctx.arc(sx,sy,3.1,0,7);ctx.fill();
      if(h.flash<=0){ctx.fillStyle='#fde047';ctx.fillRect(Math.round(sx-1),Math.round(sy+1),2,1)}
    }
    const hfi=h.state==='lunge'?1:0;
    const him=h.flash>0?IMG.mad_head.w[hfi]:IMG.mad_head.f[hfi];
    drawSpr(him,hx-8,hy-8,false);
    // 各首のミニHPバー (ダメージ時)
    if(h.hp<h.maxHp){
      ctx.fillStyle='#000';ctx.fillRect(Math.round(hx-7),Math.round(hy-11),14,3);
      ctx.fillStyle='#4ade80';ctx.fillRect(Math.round(hx-6),Math.round(hy-10),Math.round(12*h.hp/h.maxHp),1);
    }
  }
}

function render(){
  ctx.fillStyle='#000';ctx.fillRect(0,0,VW,VH);
  if(!G){drawTitleBg();return}
  if(state==='win'){drawEnding();return}
  const m=MAPS[G.map],ox=cur.sx*SW,oy=cur.sy*SH,frame=Math.floor(now/500)%2;
  ctx.save();
  if(shake>0)ctx.translate((Math.random()*4-2)|0,(Math.random()*4-2)|0);

  for(let ly=0;ly<SH;ly++)for(let lx=0;lx<SW;lx++){
    const x=ox+lx,y=oy+ly,t=getT(m,x,y);
    if(t===T.CHEST||t===T.LOCKED_CHEST){
      const c=CHESTS.find(c=>c.map===G.map&&c.x===x&&c.y===y)||DUMMY_CHESTS.find(d=>d.map===G.map&&d.x===x&&d.y===y);
      drawTile(ctx,m,x,y,lx*TS,ly*TS,frame,c?c.base:T.GRASS);
      ctx.drawImage(t===T.LOCKED_CHEST?IMG.lchest:IMG.chest,lx*TS,ly*TS);
    }else if(t===T.BEE_TREE){
      const wob=(Math.floor(now/240+x+y)%9===0)?1:0;
      drawTile(ctx,m,x,y,lx*TS,ly*TS,frame,T.GRASS);
      ctx.drawImage(tileImg(T.BEE_TREE,frame,x,y),lx*TS+wob,ly*TS);
    }else{
      drawTile(ctx,m,x,y,lx*TS,ly*TS,frame);
    }
  }

  // 隠し宝箱きらめき & SEARCH ハイライト (本物宝箱/偽宝箱/人面岩対応!)
  for(const c of CHESTS){
    if(c.map!==G.map||G.flags.chests[c.id]||!inCurrentScreen(c.x,c.y))continue;
    if(c.hidden&&!G.flags.revealed[c.id]){
      const sx=(c.x-ox)*TS+8,sy=(c.y-oy)*TS+8;
      if(searchTimer>0||Math.floor(now/350)%6===0){
        ctx.fillStyle=searchTimer>0?'#fde047':'rgba(253,224,71,0.55)';
        ctx.fillRect(sx-1,sy-2,2,5);ctx.fillRect(sx-2,sy-1,5,2);
      }
    }
    if(c.realOf7&&searchTimer>0){
      const pulse=0.55+0.45*Math.sin(now/90);
      ctx.strokeStyle=`rgba(253,224,71,${pulse})`;ctx.lineWidth=1.5;
      ctx.strokeRect((c.x-ox)*TS+1,(c.y-oy)*TS+1,14,14);
      ctx.fillStyle='#fef08a';ctx.fillRect((c.x-ox)*TS+7,(c.y-oy)*TS-2,2,3);
    }
  }
  if(searchTimer>0){
    const pulse=0.45+0.4*Math.sin(now/100);
    ctx.strokeStyle=`rgba(253,224,71,${pulse})`;ctx.lineWidth=1;
    for(const dt of DEAD_TREES)if(dt.map===G.map&&!G.flags.burned[dt.id]&&inCurrentScreen(dt.x,dt.y))ctx.strokeRect((dt.x-ox)*TS+1,(dt.y-oy)*TS+1,14,14);
    for(const bt of BEE_TREES)if(bt.map===G.map&&inCurrentScreen(bt.x,bt.y))ctx.strokeRect((bt.x-ox)*TS+1,(bt.y-oy)*TS+1,14,14);
    for(const fr of FACE_ROCKS)if(fr.map===G.map&&!G.flags.pushedRocks[fr.id]&&inCurrentScreen(fr.x,fr.y))ctx.strokeRect((fr.x-ox)*TS+1,(fr.y-oy)*TS+1,14,14);
    ctx.strokeStyle=`rgba(248,113,113,${pulse})`;
    for(const dc of DUMMY_CHESTS)if(dc.map===G.map&&!G.flags.dummyOpened[dc.id]&&inCurrentScreen(dc.x,dc.y))ctx.strokeRect((dc.x-ox)*TS+2,(dc.y-oy)*TS+2,12,12);
  }

  // 妖精
  for(const p of pickups){
    const bob=Math.sin(now/180+p.i)*2;
    ctx.fillStyle='rgba(255,154,213,0.25)';ctx.beginPath();ctx.arc((p.x-ox)*TS+8,(p.y-oy)*TS+8,8+Math.sin(now/120)*1.5,0,7);ctx.fill();
    drawSpr(IMG.fairy[Math.floor(now/220+p.i)%2],(p.x-ox)*TS,(p.y-oy)*TS-2+bob,0);
  }

  // NPCs
  for(const n of NPCS){
    if(n.map!==G.map||!inCurrentScreen(n.x,n.y))continue;
    const nx=(n.x-ox)*TS,ny=(n.y-oy)*TS;
    ctx.fillStyle='rgba(0,0,0,0.3)';ctx.beginPath();ctx.ellipse(nx+8,ny+14,5,2,0,0,7);ctx.fill();
    drawSpr(IMG.npc[n.spr],nx,ny+(Math.floor(now/500+n.x)%2?0:-1),false);
  }
  if(screenKey()==='world:2,2'){
    ctx.font='bold 7px monospace';ctx.textAlign='center';
    ctx.fillStyle='#ffe066';ctx.fillText('INN',(45-ox)*TS+8,(26-oy)*TS+10);
    ctx.fillText('SHOP',(54-ox)*TS+8,(26-oy)*TS+10);
  }

  // キャラ (y順)
  const list=enemies.map(e=>({y:lerp(e.fy,e.y,e.t)+e.size-1,e}));
  list.push({y:lerp(P.fy,P.y,P.t),p:1});
  list.sort((a,b)=>a.y-b.y);

  for(const it of list){
    if(it.p){drawPlayer(ox,oy);continue}
    const e=it.e;
    if(e.heads){drawMadDragon(e,ox,oy);continue}
    const ex=(lerp(e.fx,e.x,e.t)-ox)*TS,ey=(lerp(e.fy,e.y,e.t)-oy)*TS,im=IMG[e.type],w=e.size*TS;
    if(e.disguised){
      ctx.drawImage(tileImg(T.TREE,frame,e.x,e.y),Math.round(ex),Math.round(ey));
      if(e.type==='fairy_treant'&&Math.floor(now/300)%3===0){ctx.fillStyle='rgba(255,154,213,0.7)';ctx.fillRect(ex+7,ey+4,2,2)}
      if(searchTimer>0){ctx.strokeStyle='#fde047';ctx.strokeRect(ex+1,ey+1,14,14)}
      continue;
    }
    if(e.burrowed&&im.burrow){
      drawSpr(im.burrow,ex,ey,false);
      if(searchTimer>0){ctx.strokeStyle='#fde047';ctx.strokeRect(ex+2,ey+8,12,7)}
      continue;
    }
    let fi=im.f.length>1?(Math.floor(now/(e.enraged?180:320)+e.id)%2):0;
    if(e.d.blink)fi=e.closed?1:0;
    const bob=im.f.length>1?0:(Math.floor(now/300+e.id)%2);

    ctx.fillStyle='rgba(0,0,0,0.32)';ctx.beginPath();ctx.ellipse(ex+w/2,ey+w-2,w/2-2,2.5,0,0,7);ctx.fill();
    if(!e.d.immobile)drawFacingPip(ex+w/2,ey+w-2,e.dir,w/2-2);

    if((e.type==='dragon'&&!hasAllGems())||(e.type==='wizard'&&e.barrier>0)){
      ctx.strokeStyle='rgba(167,139,250,0.65)';ctx.lineWidth=1.5;
      ctx.beginPath();ctx.arc(ex+w/2,ey+w/2,w/2+2+Math.sin(now/140),0,7);ctx.stroke();
    }
    if(e.enraged){
      ctx.strokeStyle='rgba(255,82,82,0.55)';ctx.lineWidth=1.5;
      ctx.beginPath();ctx.arc(ex+w/2,ey+w/2,w/2+1+Math.sin(now/90)*2,0,7);ctx.stroke();
    }
    if(e.d.flee&&e.fleeState==='pause'){
      ctx.strokeStyle=Math.floor(now/70)%2?'#67e8f9':'#fde047';ctx.lineWidth=1.5;
      ctx.beginPath();ctx.arc(ex+w/2,ey+w/2,w/2+1.5+Math.sin(now/45)*1.5,0,7);ctx.stroke();
      ctx.fillStyle='#ffffff';
      const a=now/60;
      ctx.fillRect(Math.round(ex+w/2+Math.cos(a)*8)-1,Math.round(ey+w/2+Math.sin(a)*8)-1,2,2);
      ctx.fillRect(Math.round(ex+w/2-Math.cos(a)*8)-1,Math.round(ey+w/2-Math.sin(a)*8)-1,2,2);
    }

    if(e.d.blink&&e.closed)ctx.globalAlpha=0.55;
    else if(e.d.ghost)ctx.globalAlpha=0.84;
    drawSpr(e.flash>0?im.w[fi]:im.f[fi],ex,ey-bob,e.face<0);
    ctx.globalAlpha=1;

    if(e.stun>0){
      const sx=ex+w/2+Math.cos(now/120)*4,sy=ey-2;
      ctx.fillStyle='#67e8f9';ctx.fillRect(sx-1,sy-1,2,2);
      ctx.fillStyle='#fde047';ctx.fillRect(ex+w/2-Math.cos(now/120)*4-1,sy-1,2,2);
    }
    if(e.freeze>0){
      ctx.fillStyle='rgba(125,211,252,0.34)';ctx.fillRect(Math.round(ex)+1,Math.round(ey)+2,w-2,w-3);
      ctx.strokeStyle='#bae6fd';ctx.lineWidth=1;ctx.strokeRect(Math.round(ex)+1.5,Math.round(ey)+2.5,w-3,w-4);
      ctx.fillStyle='#ffffff';
      ctx.fillRect(Math.round(ex)+3,Math.round(ey)+4,2,2);
      ctx.fillRect(Math.round(ex)+w-5,Math.round(ey)+w-6,2,2);
    }
    if(e.hp<e.d.hp&&!e.d.boss){
      const bw=14;
      ctx.fillStyle='#000';ctx.fillRect(ex+(w-bw)/2-1,ey-4,bw+2,3);
      ctx.fillStyle='#e53935';ctx.fillRect(ex+(w-bw)/2,ey-3,bw*Math.max(0,e.hp)/e.d.hp,1);
    }
  }

  // エフェクト
  for(const f of fx){
    const k=f.life/f.max,x=f.x-ox*TS,y=f.y-oy*TS;
    if(f.k==='txt'){
      ctx.font='bold 9px monospace';ctx.textAlign='center';
      ctx.fillStyle='#000';ctx.fillText(f.text,x+1,y-(1-k)*12+1);
      ctx.fillStyle=f.col;ctx.fillText(f.text,x,y-(1-k)*12);
    }else if(f.k==='bolt'){
      ctx.save();
      ctx.globalAlpha=Math.min(1,k*1.3);
      const drawPath=(w,col)=>{
        ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();
        f.pts.forEach(([px,py],i)=>{
          const sx=px-ox*TS,sy=py-oy*TS;
          if(i===0)ctx.moveTo(sx,sy);else ctx.lineTo(sx,sy);
        });
        ctx.stroke();
      };
      drawPath(5,f.enemy?'rgba(192,132,252,0.65)':'rgba(56,189,248,0.55)');
      drawPath(3,f.enemy?'#67e8f9':'#fde047');
      drawPath(1.4,'#ffffff');
      ctx.restore();
    }else{
      ctx.strokeStyle=f.col;ctx.globalAlpha=k;ctx.lineWidth=2;
      ctx.beginPath();ctx.arc(x,y,4+(1-k)*10,0,7);ctx.stroke();ctx.globalAlpha=1;
    }
  }

  // 橋への矢印 (北の平原 [3,0])
  if(G.flags.bridge&&screenKey()==='world:3,0'&&Math.floor(now/400)%2){
    const ax=19*TS,ay=6*TS;ctx.fillStyle='#ffe066';
    ctx.beginPath();ctx.moveTo(ax+14,ay+8);ctx.lineTo(ax+4,ay+1);ctx.lineTo(ax+4,ay+15);ctx.closePath();ctx.fill();
  }

  // 闇
  if(isDarkMap()){const[px,py]=playerPix();drawDark(px-ox*TS+8,py-oy*TS+8)}

  // 弾
  for(const p of projs){
    const x=p.x-ox*TS,y=p.y-oy*TS;
    if(p.kind==='beam'){
      ctx.strokeStyle='rgba(125,211,252,0.55)';ctx.lineWidth=4;
      ctx.beginPath();ctx.moveTo(x-p.vx*22,y-p.vy*22);ctx.lineTo(x+p.vx*10,y+p.vy*10);ctx.stroke();
      ctx.strokeStyle='#fde047';ctx.lineWidth=2.2;
      ctx.beginPath();ctx.moveTo(x-p.vx*20,y-p.vy*20);ctx.lineTo(x+p.vx*10,y+p.vy*10);ctx.stroke();
      ctx.strokeStyle='#ffffff';ctx.lineWidth=1;
      ctx.beginPath();ctx.moveTo(x-p.vx*14,y-p.vy*14);ctx.lineTo(x+p.vx*10,y+p.vy*10);ctx.stroke();
    }else if(p.kind==='ghost'){
      const bob=Math.sin(now/160)*1.5;
      ctx.fillStyle='rgba(186,230,253,0.28)';ctx.beginPath();ctx.arc(x,y+bob,9,0,7);ctx.fill();
      ctx.globalAlpha=0.88;
      drawSpr(IMG.ghost.f[Math.floor(now/240)%2],x-8,y-8+bob,p.vx<0);
      ctx.globalAlpha=1;
    }else{
      ctx.fillStyle=p.col;ctx.globalAlpha=0.35;ctx.beginPath();ctx.arc(x,y,p.r+3,0,7);ctx.fill();
      ctx.globalAlpha=1;ctx.beginPath();ctx.arc(x,y,p.r,0,7);ctx.fill();
      ctx.fillStyle='#fff';ctx.fillRect(x-1,y-1,2,2);
    }
  }
  ctx.restore();

  // ボスHPバー (画面上部: マッドドラゴンは3連ゲージ!)
  const boss=enemies.find(e=>e.d.boss&&e.hp>0);
  if(boss){
    if(boss.heads){
      ctx.fillStyle='rgba(0,0,0,0.75)';ctx.fillRect(18,3,VW-36,18);
      ctx.strokeStyle='#4ade80';ctx.lineWidth=1;ctx.strokeRect(18.5,3.5,VW-37,17);
      ctx.font='bold 7px monospace';ctx.textAlign='left';ctx.fillStyle='#fde047';
      ctx.fillText('三つ首マッドドラゴン',22,10);
      const bw=84,gap=8;
      boss.heads.forEach((h,i)=>{
        const bx=22+i*(bw+gap);
        ctx.fillStyle='#14261a';ctx.fillRect(bx,12,bw,6);
        ctx.fillStyle=h.hp>0?'#15803d':'#334155';
        ctx.fillRect(bx,12,bw*Math.max(0,h.hp)/h.maxHp,6);
        const lbl=h.hp>0?`${h.name}:${Math.ceil(h.hp)}`:`${h.name}:撃破`;
        ctx.textAlign='center';
        ctx.fillStyle='#000';ctx.fillText(lbl,bx+bw/2+1,17.5);
        ctx.fillStyle='#fff';ctx.fillText(lbl,bx+bw/2,16.5);
      });
    }else{
      ctx.fillStyle='rgba(0,0,0,0.72)';ctx.fillRect(28,4,VW-56,14);
      ctx.strokeStyle=boss.enraged?'#ff5252':'#b08a2e';ctx.lineWidth=1;ctx.strokeRect(28.5,4.5,VW-57,13);
      ctx.fillStyle='#2a1215';ctx.fillRect(32,12,VW-64,4);
      ctx.fillStyle=boss.enraged?'#ff3b3b':'#e53935';
      ctx.fillRect(32,12,(VW-64)*Math.max(0,boss.hp)/boss.d.hp,4);
      ctx.font='bold 7px monospace';ctx.textAlign='left';ctx.fillStyle='#ffe066';
      const tag=boss.type==='dragon'?(boss.enraged?' [激怒!]':!hasAllGems()?' [結界中]':''):boss.type==='kraken'?(boss.enraged?' [大渦!]':''):(boss.type==='wizard'&&boss.barrier>0?` [障壁:${boss.barrier}]`:'');
      ctx.fillText(boss.d.n+tag,32,11);
      ctx.textAlign='right';ctx.fillStyle='#fff';ctx.fillText(`${Math.ceil(boss.hp)}/${boss.d.hp}`,VW-32,11);
    }
  }

  if(flashFx>0){ctx.fillStyle=`rgba(255,250,200,${Math.min(0.8,flashFx/360)})`;ctx.fillRect(0,0,VW,VH)}
  if(fade>0){ctx.fillStyle=`rgba(0,0,0,${Math.min(1,fade)})`;ctx.fillRect(0,0,VW,VH)}
  if(state==='over'){ctx.fillStyle='rgba(120,0,0,0.35)';ctx.fillRect(0,0,VW,VH)}
}

function drawPlayer(ox,oy){
  const[wx,wy]=playerPix();let px=wx-ox*TS,py=wy-oy*TS;
  if(P.atkAnim>0){const v=DIRV[P.dir];px+=v[0]*3;py+=v[1]*3}
  px=Math.round(px);py=Math.round(py);
  if(G.mode==='defend'){ctx.fillStyle='rgba(96,165,250,0.45)';ctx.beginPath();ctx.ellipse(px+8,py+14,8,3.5,0,0,7);ctx.fill()}
  else{ctx.fillStyle='rgba(0,0,0,0.3)';ctx.beginPath();ctx.ellipse(px+8,py+14,6,2.5,0,0,7);ctx.fill()}
  if(P.inv>0&&Math.floor(now/60)%2)return;
  const set=P.dir==='up'?'up':P.dir==='down'?'down':'side',flip=P.dir==='left',anim=P.moving?P.anim:0;
  const o=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(px+(flip?16-x-w:x),py+y,w,h)};
  const drawShield=()=>{
    const hi=G.items.shield;
    o(0,7,5,6,'#141824');o(1,13,3,1,'#141824');
    o(1,8,3,4,hi?'#2563eb':'#64748b');o(2,12,1,1,hi?'#2563eb':'#64748b');
    o(1,8,1,3,hi?'#93c5fd':'#cbd5e1');o(2,9,1,2,hi?'#facc15':'#e2e8f0');
  };
  const drawSword=()=>{
    const light=G.items.light_sword,steel=G.items.steel_sword;
    o(13,0,2,9,'#141824');
    o(14,1,1,7,light?'#7dd3fc':steel?'#93c5fd':'#cbd5e1');
    o(13,1,1,7,light?'#fef08a':'#ffffff');
    o(11,8,5,2,'#141824');o(12,8,3,1,'#facc15');
    o(13,9,2,3,'#78350f');o(13,11,2,1,'#facc15');
  };
  if((G.items.shield||G.items.iron_shield)&&P.dir!=='up')drawShield();
  drawSpr(IMG.player[set][anim],px,py,flip);
  if(G.items.sword||G.items.steel_sword||G.items.light_sword)drawSword();
  if((G.items.shield||G.items.iron_shield)&&P.dir==='up')drawShield();
}

function drawDark(px,py){
  const r=G.items.lamp?82:24;
  dctx.globalCompositeOperation='source-over';dctx.clearRect(0,0,VW,VH);dctx.fillStyle='rgba(0,0,0,0.96)';dctx.fillRect(0,0,VW,VH);
  dctx.globalCompositeOperation='destination-out';
  const g=dctx.createRadialGradient(px,py,r*0.35,px,py,r);g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(1,'rgba(0,0,0,0)');
  dctx.fillStyle=g;dctx.beginPath();dctx.arc(px,py,r,0,7);dctx.fill();
  ctx.drawImage(dark,0,0);
}

// ================= タイトル背景演出 =================
let titleStars=null,titleSkyCache=null;
function buildTitleStatic(){
  const c=mkCanvas(VW,VH),g=c.getContext('2d');
  const bands=[
    [0,  '#070a1c'],[22,'#0d1433'],[44,'#19204d'],[66,'#2d2158'],
    [84, '#4c2659'],[99,'#7d3450'],[111,'#b55442'],[118,'#de8247']
  ];
  for(let y=0;y<124;y++){
    let bi=0;
    while(bi+1<bands.length&&y>=bands[bi+1][0])bi++;
    const colA=bands[bi][1];
    const colB=bi+1<bands.length?bands[bi+1][1]:colA;
    const y0=bands[bi][0],y1=bi+1<bands.length?bands[bi+1][0]:124;
    const t=(y-y0)/Math.max(1,y1-y0);
    g.fillStyle=colA;g.fillRect(0,y,VW,1);
    if(t>0.62&&colB!==colA){
      g.fillStyle=colB;
      const step=t>0.82?2:4,off=(y&1)*(step>>1);
      for(let x=off;x<VW;x+=step)g.fillRect(x,y,1,1);
    }
  }
  const mx=286,my=32;
  g.fillStyle='rgba(254,243,199,0.08)';g.beginPath();g.arc(mx,my,26,0,7);g.fill();
  g.fillStyle='rgba(254,243,199,0.16)';g.beginPath();g.arc(mx,my,17,0,7);g.fill();
  g.fillStyle='#fef3c7';g.beginPath();g.arc(mx,my,11,0,7);g.fill();
  g.fillStyle='#ffffff';g.fillRect(mx-5,my-6,5,3);g.fillRect(mx-7,my-3,3,4);
  g.fillStyle='#e5cf93';g.fillRect(mx+2,my-2,4,3);g.fillRect(mx-1,my+4,5,3);g.fillRect(mx+4,my+2,2,3);

  const mtn1=(x)=>116-Math.round(Math.sin(x*0.025)*14+Math.sin(x*0.067+1)*9+Math.cos(x*0.013)*8);
  g.fillStyle='#1f1a3d';
  for(let x=0;x<VW;x++){const y=mtn1(x);g.fillRect(x,y,1,124-y)}
  const mtn2=(x)=>120-Math.round(Math.sin(x*0.038+2.2)*10+Math.cos(x*0.085)*6);
  g.fillStyle='#14132b';
  for(let x=0;x<VW;x++){const y=mtn2(x);g.fillRect(x,y,1,124-y)}

  const rect=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
  rect(198,116,98,8,'#0e0e1f');rect(206,110,82,8,'#131229');rect(214,104,66,8,'#191733');
  rect(218,104,20,2,'#3c2d52');rect(256,108,18,2,'#3c2d52');
  rect(222,82,50,24,'#0d0e1e');rect(225,84,44,20,'#17162e');
  rect(214,72,12,34,'#0d0e1e');rect(216,74,8,30,'#1c1a36');
  rect(268,72,12,34,'#0d0e1e');rect(270,74,8,30,'#1c1a36');
  rect(238,60,18,46,'#0c0d1c');rect(240,62,14,42,'#1e1c3a');
  const spire=(cx,topY,halfW,h,col)=>{g.fillStyle=col;for(let i=0;i<h;i++){const w=Math.max(1,Math.round(halfW*2*i/h));g.fillRect(cx-(w>>1),topY+i,w,1)}};
  spire(220,58,7,14,'#14122a');spire(274,58,7,14,'#14122a');spire(247,42,10,18,'#121026');
  for(let x=222;x<=268;x+=6)rect(x,79,3,3,'#0d0e1e');
  for(const [wx,wy] of [[219,80],[219,90],[273,80],[273,90],[245,69],[248,69],[245,78],[248,78],[232,89],[260,89]]){
    rect(wx,wy,2,4,'#f59e0b');rect(wx,wy,1,2,'#fef08a');
  }
  rect(244,96,6,8,'#7f1d1d');rect(245,98,4,6,'#ef4444');rect(246,100,2,4,'#fde047');

  for(let y=124;y<VH;y++){
    const t=(y-124)/(VH-124);
    g.fillStyle=t<0.22?'#2c1f47':t<0.5?'#171c40':t<0.78?'#0e1533':'#090d22';
    g.fillRect(0,y,VW,1);
  }
  g.fillStyle='rgba(8,10,24,0.55)';
  g.fillRect(216,124,62,16);g.fillRect(236,140,22,12);

  for(let y=120;y<VH;y++){
    const edge=Math.round(92+(y-120)*0.32+Math.sin(y*0.18)*4);
    g.fillStyle='#0c1120';g.fillRect(0,y,edge,1);
    g.fillStyle='#192238';g.fillRect(Math.max(0,edge-10),y,7,1);
  }
  for(let x=0;x<92;x++){
    const gy=118+Math.round(Math.sin(x*0.09)*2);
    g.fillStyle='#143022';g.fillRect(x,gy,1,5);
    g.fillStyle='#245735';g.fillRect(x,gy,1,2);
  }
  spire(16,84,12,24,'#0c1a1c');spire(16,96,15,24,'#0a1518');rect(14,116,4,6,'#080e12');
  spire(34,94,8,16,'#0e1f22');spire(34,104,10,16,'#0b181b');rect(33,117,3,5,'#080e12');

  titleSkyCache=c;
  const R=mulberry32(7777);
  titleStars=[];
  for(let i=0;i<36;i++)titleStars.push({x:R()*VW|0,y:4+(R()*74|0),p:R()*6.28,big:R()<0.25});
}

function drawTitleBg(){
  if(!titleSkyCache)buildTitleStatic();
  ctx.drawImage(titleSkyCache,0,0);
  for(const s of titleStars){
    const b=0.35+0.65*Math.sin(now/420+s.p);
    ctx.fillStyle=`rgba(255,250,220,${b.toFixed(2)})`;
    ctx.fillRect(s.x,s.y,1,1);
    if(s.big&&b>0.75){
      ctx.fillStyle=`rgba(186,230,253,${(b*0.5).toFixed(2)})`;
      ctx.fillRect(s.x-1,s.y,3,1);ctx.fillRect(s.x,s.y-1,1,3);
    }
  }
  ctx.fillStyle='rgba(196,181,253,0.13)';
  for(let i=0;i<4;i++){
    const cx=((now*(0.008+i*0.002)+i*95)%(VW+80))-40;
    const cy=24+i*16;
    ctx.fillRect(Math.round(cx),cy,34+i*6,3);
    ctx.fillRect(Math.round(cx)+6,cy-2,20+i*4,2);
  }
  for(let i=0;i<14;i++){
    const y=126+i*4;
    const sway=Math.round(Math.sin(now/340+i*0.9)*3);
    const mw=Math.max(4,18-i);
    ctx.fillStyle=i%2?'rgba(254,243,199,0.28)':'rgba(253,224,71,0.18)';
    ctx.fillRect(286-(mw>>1)+sway,y,mw,1);
    if(i<8){ctx.fillStyle='rgba(248,113,113,0.25)';ctx.fillRect(243+sway,y,8,1)}
    const wx=((i*47+Math.floor(now/180)*3)%210)+105;
    ctx.fillStyle='rgba(147,197,253,0.18)';ctx.fillRect(wx,y+1,10,1);
  }
  const dImg=IMG.dragon.f[Math.floor(now/420)%2];
  const dx=246+Math.round(Math.sin(now/1100)*6),dy=48+Math.round(Math.cos(now/650)*3);
  ctx.save();ctx.globalAlpha=0.94;ctx.drawImage(dImg,dx,dy);ctx.restore();

  const hx=56,hy=104;
  ctx.fillStyle='rgba(0,0,0,0.45)';ctx.fillRect(hx+2,hy+15,12,2);
  drawSpr(IMG.player.side[0],hx,hy,false);
  ctx.fillStyle='#141824';ctx.fillRect(hx+13,hy+1,2,9);
  ctx.fillStyle='#ffffff';ctx.fillRect(hx+13,hy+2,1,7);
  ctx.fillStyle='#cbd5e1';ctx.fillRect(hx+14,hy+2,1,7);
  ctx.fillStyle='#facc15';ctx.fillRect(hx+11,hy+9,5,1);

  const fairyCols=['#ff9ad5','#67e8f9','#fde047'];
  const fi=Math.floor(now/200)%2;
  for(let i=0;i<3;i++){
    const ang=now/1350+i*(Math.PI*2/3);
    const fx=Math.round(142+Math.cos(ang)*32);
    const fy=Math.round(98+Math.sin(ang)*14);
    const col=fairyCols[i];
    for(let k=1;k<=3;k++){
      const pa=ang-k*0.18;
      ctx.fillStyle=col;ctx.globalAlpha=0.45-k*0.12;
      ctx.fillRect(Math.round(142+Math.cos(pa)*32)+7,Math.round(98+Math.sin(pa)*14)+7,2,2);
    }
    ctx.globalAlpha=0.22;ctx.fillStyle=col;ctx.beginPath();ctx.arc(fx+8,fy+8,9,0,7);ctx.fill();
    ctx.globalAlpha=1;drawSpr(IMG.fairy[fi],fx,fy,Math.sin(ang)>0);
  }
}

// ================= ドラマティック・エンディング演出 (王女リーナ復活!) =================
const END_BEATS=[
  {at:0,    spk:'',text:'三つの宝石の輝きとともに、魔竜ヴァルガは光の彼方へ滅び去った──'},
  {at:2600, spk:'',text:'暗雲が晴れ、フェアリーランドに希望の朝日が差し込む……'},
  {at:4800, spk:'三人の妖精',text:'「ありがとう、勇者よ！ 私たちの心をひとつに──」'},
  {at:7500, spk:'',text:'まばゆい星光の柱の中から、ついに王女リーナが姿を現した！'},
  {at:9800, spk:'王女リーナ',text:'「あなたが救ってくれたのね！ ヴァルハイドに平和が戻ったわ！」'},
];

function startEnding(){
  state='win';clearMsgPop();endT=0;endBeat=-1;endCardShown=false;dirStack=[];projs=[];enemies=[];
  shake=460;sfx('roar');setTimeout(()=>sfx('win'),700);
  setTrack('ending');
  const R=mulberry32(2026);
  endPetals=[];
  for(let i=0;i<32;i++){
    endPetals.push({x:R()*VW,y:R()*VH,vx:0.015+R()*0.025,vy:0.012+R()*0.018,p:R()*6.28,col:['#fbcfe8','#fef08a','#ffffff','#bae6fd'][i%4]});
  }
  updateEndingOverlay();
}

function calcClearRank(){
  let pts=0;
  if(G.flags.vampireDead)pts+=20;
  if(G.flags.wizardDead)pts+=20;
  if(G.flags.madDragonDead)pts+=30;
  if(G.flags.krakenDead)pts+=25;
  if(G.items.sky_armor)pts+=10;
  if(G.items.sun_amulet)pts+=10;
  if(G.items.dragon_ring)pts+=8;
  if(G.items.hero_crown)pts+=8;
  if(G.items.light_sword)pts+=5;
  if(G.items.tome_flash)pts+=5;
  const chestsGot=Object.keys(G.flags.chests).length;
  pts+=Math.min(15,Math.round(chestsGot*0.8));
  if(pts>=95)return{rank:'S',title:'伝説の光の勇者'};
  if(pts>=70)return{rank:'A',title:'王国の守護騎士'};
  if(pts>=45)return{rank:'B',title:'選ばれし冒険者'};
  return{rank:'C',title:'若き勇者'};
}

function updateEndingOverlay(){
  if(endT>=13200){
    if(endCardShown)return;
    endCardShown=true;
    const s=Math.floor(G.time/1000),t=`${Math.floor(s/60)}分${String(s%60).padStart(2,'0')}秒`;
    const rk=calcClearRank();
    const chestsGot=Object.keys(G.flags.chests).length;
    const bestKeys=Object.keys(ET),bestFound=bestKeys.filter(k=>(G.bestiary[k]||0)>0).length;
    const badges=[
      ['ヴァンパイア討伐',G.flags.vampireDead],
      ['ウィザード討伐',G.flags.wizardDead],
      ['三つ首マッドドラゴン討伐',G.flags.madDragonDead],
      ['海魔クラーケン討伐',G.flags.krakenDead],
      ['魔竜ヴァルガ討伐',1],
    ].map(([lb,ok])=>`<span class="end-badge ${ok?'ok':''}">${ok?'★':'・'}${lb}</span>`).join('');
    showOverlay(`
      <div class="end-top"><div class="end-banner">✦ CONGRATULATIONS ✦</div></div>
      <div class="end-card">
        <div class="end-head">
          <span style="color:#fde68a;font-weight:700;font-size:12px">王女リーナと勇者の帰還 ── THE END</span>
          <span class="end-rank">RANK ${rk.rank}・${rk.title}</span>
        </div>
        <div class="end-grid">
          <span>LV <b>${G.lv}</b></span>
          <span>討伐 <b>${G.kills}</b>体</span>
          <span>図鑑 <b>${bestFound}/${bestKeys.length}</b></span>
          <span>宝箱 <b>${chestsGot}/${CHESTS.length}</b></span>
          <span>時間 <b>${t}</b></span>
        </div>
        <div class="end-badges">${badges}</div>
        <div class="title-menu" style="margin-top:8px">
          <button id="oNew" class="tbtn"><span class="cur">▶</span>もう一度冒険する</button>
          <button id="oTitle" class="tbtn"><span class="cur">▶</span>タイトルへ</button>
        </div>
      </div>`,false);
    ov.classList.add('ending-mode');
    $('oNew').onclick=()=>{initAudio();startNew()};
    $('oTitle').onclick=()=>{G=null;showTitle()};
    return;
  }

  // カットシーン字幕 (ビート変更時のみDOM更新)
  let bi=0;
  for(let i=0;i<END_BEATS.length;i++)if(endT>=END_BEATS[i].at)bi=i;
  if(bi===endBeat)return;
  endBeat=bi;
  const b=END_BEATS[bi];
  showOverlay(`
    <div class="end-top">
      <span></span>
      <button id="oEndSkip" class="end-skip">スキップ ▶▶</button>
    </div>
    <div class="end-subbox">
      ${b.spk?`<div class="end-speaker">${b.spk}</div>`:''}
      <div class="end-line">${b.text}</div>
    </div>`,false);
  ov.classList.add('ending-mode');
  $('oEndSkip').onclick=()=>{endT=13200;updateEndingOverlay()};
}

function lerpRGB(c1,c2,t){
  const r=Math.round(lerp(c1[0],c2[0],t));
  const g=Math.round(lerp(c1[1],c2[1],t));
  const b=Math.round(lerp(c1[2],c2[2],t));
  return `rgb(${r},${g},${b})`;
}

function drawEnding(){
  // Act 1 (0..2.6s): 玉座の間で魔竜ヴァルガ崩壊＆光に包まれる
  if(endT<2600){
    const m=MAPS.castle;
    ctx.save();
    if(endT<1800)ctx.translate((Math.random()*6-3)|0,(Math.random()*6-3)|0);
    for(let ly=0;ly<SH;ly++)for(let lx=0;lx<SW;lx++)drawTile(ctx,m,lx,ly,lx*TS,ly*TS,0);
    drawPlayer(0,0);
    // 崩壊する魔竜シルエット + 連続爆発
    const dx=endDragonPos.x-16,dy=endDragonPos.y-16;
    if(endT<1900){
      ctx.globalAlpha=Math.max(0,1-endT/1900);
      ctx.drawImage(Math.floor(endT/90)%2?IMG.dragon.w[0]:IMG.dragon.f[1],dx,dy);
      ctx.globalAlpha=1;
    }
    for(let i=0;i<6;i++){
      const bt=(endT-i*240);
      if(bt>0&&bt<650){
        const k=bt/650;
        const bx=endDragonPos.x+Math.cos(i*1.7)*18,by=endDragonPos.y+Math.sin(i*2.3)*14;
        ctx.fillStyle=i%2?'#fde047':'#fb923c';ctx.globalAlpha=1-k;
        ctx.beginPath();ctx.arc(bx,by,3+k*18,0,7);ctx.fill();
        ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(bx,by,5+k*24,0,7);ctx.stroke();
        ctx.globalAlpha=1;
      }
    }
    ctx.restore();
    // ホワイトアウト
    if(endT>1400){
      const a=clamp((endT-1400)/1150,0,1);
      ctx.fillStyle=`rgba(255,252,235,${a.toFixed(2)})`;ctx.fillRect(0,0,VW,VH);
    }
    return;
  }

  // Act 2..4 (2.6s+): 夜明けのヴァルハイドの丘＆湖・王女リーナ復活＆再会!
  const t2=endT-2600;
  const dawn=clamp(t2/4400,0,1);

  // 1. 夜明け〜青空のグラデーション (y=0..108)
  const skyTop=lerpRGB([24,20,64],[56,142,226],dawn);
  const skyMid=lerpRGB([96,42,96],[125,211,252],dawn);
  const skyHor=lerpRGB([217,108,82],[254,240,168],dawn);
  for(let y=0;y<108;y++){
    const f=y/108;
    ctx.fillStyle=f<0.55?lerpRGB(dawn<0.5?[24,20,64]:[56,142,226],[125,211,252],clamp(f*1.4*dawn+(1-dawn)*0.15,0,1)):skyHor;
    // スムーズ3色補間
    const cTop=[lerp(24,42,dawn),lerp(20,122,dawn),lerp(64,218,dawn)];
    const cMid=[lerp(105,125,dawn),lerp(46,204,dawn),lerp(102,248,dawn)];
    const cBot=[lerp(224,254,dawn),lerp(116,243,dawn),lerp(88,199,dawn)];
    ctx.fillStyle=f<0.55?lerpRGB(cTop,cMid,f/0.55):lerpRGB(cMid,cBot,(f-0.55)/0.45);
    ctx.fillRect(0,y,VW,1);
  }
  void skyTop;void skyMid;

  // 2. 昇る朝日
  const sunX=252,sunY=lerp(108,38,dawn);
  ctx.fillStyle=`rgba(254,249,195,${(0.18+dawn*0.14).toFixed(2)})`;ctx.beginPath();ctx.arc(sunX,sunY,32,0,7);ctx.fill();
  ctx.fillStyle=`rgba(254,240,138,${(0.28+dawn*0.18).toFixed(2)})`;ctx.beginPath();ctx.arc(sunX,sunY,20,0,7);ctx.fill();
  ctx.fillStyle='#fffbeb';ctx.beginPath();ctx.arc(sunX,sunY,12,0,7);ctx.fill();

  // 3. 朝の白い雲
  ctx.fillStyle=`rgba(255,255,255,${(0.25+dawn*0.55).toFixed(2)})`;
  for(let i=0;i<4;i++){
    const cx=((now*0.008+i*92)%(VW+70))-35,cy=18+i*14;
    ctx.fillRect(Math.round(cx),cy,32+i*5,4);ctx.fillRect(Math.round(cx)+6,cy-3,18+i*4,3);
  }

  // 4. 遠景の山脈 (夜明けで緑が戻る!)
  ctx.fillStyle=lerpRGB([48,40,86],[74,132,126],dawn);
  for(let x=0;x<VW;x++){
    const y=100-Math.round(Math.sin(x*0.024)*12+Math.sin(x*0.06+1)*7);
    ctx.fillRect(x,y,1,108-y);
  }

  // 5. 浄化された白亜の城 (右遠景)
  const cWall=lerpRGB([30,28,54],[203,213,225],dawn);
  const cRoof=lerpRGB([20,18,42],[96,165,250],dawn);
  ctx.fillStyle=cWall;
  ctx.fillRect(228,78,42,24);ctx.fillRect(222,70,10,32);ctx.fillRect(266,70,10,32);ctx.fillRect(242,60,14,42);
  ctx.fillStyle=cRoof;
  const spire=(cx,ty,hw,h)=>{for(let i=0;i<h;i++){const w=Math.max(1,Math.round(hw*2*i/h));ctx.fillRect(cx-(w>>1),ty+i,w,1)}};
  spire(227,59,6,11);spire(271,59,6,11);spire(249,46,8,14);
  ctx.fillStyle='#fef08a';ctx.fillRect(247,94,4,8);

  // 6. 朝日に輝く湖 (y=104..136)
  for(let y=104;y<140;y++){
    const f=(y-104)/36;
    ctx.fillStyle=lerpRGB([56,88,164],[125,211,252],dawn*(1-f*0.4));
    ctx.fillRect(0,y,VW,1);
  }
  for(let i=0;i<8;i++){
    const y=107+i*4,sway=Math.round(Math.sin(now/320+i)*3),mw=Math.max(6,24-i*2);
    ctx.fillStyle='rgba(254,249,195,0.45)';ctx.fillRect(sunX-(mw>>1)+sway,y,mw,1);
  }

  // 7. 手前の花咲く草原の丘 (y=110..192)
  for(let x=0;x<VW;x++){
    const hy=112+Math.round(Math.sin(x*0.022+0.6)*6);
    ctx.fillStyle='#2b6e30';ctx.fillRect(x,hy,1,VH-hy);
    ctx.fillStyle='#4ade80';ctx.fillRect(x,hy,1,3);
    ctx.fillStyle='#1f5424';ctx.fillRect(x,hy+18,1,VH-hy-18);
  }
  // 草原の花々
  const flCols=['#f472b6','#fef08a','#ffffff','#60a5fa'];
  for(let i=0;i<22;i++){
    const fx=(i*37+19)%VW,fy=116+((i*13)%18);
    ctx.fillStyle=flCols[i%4];ctx.fillRect(fx,fy,2,2);
  }

  // 8. 勇者 (左から歩み寄り王女と再会!)
  let hx=104,hAnim=0;
  if(endT>=9000){
    const wt=clamp((endT-9000)/1800,0,1);
    hx=Math.round(lerp(104,158,wt));
    hAnim=wt<1?Math.floor(now/160)%2:0;
  }
  const hy=100;
  ctx.fillStyle='rgba(0,0,0,0.32)';ctx.beginPath();ctx.ellipse(hx+8,hy+15,6,2.5,0,0,7);ctx.fill();
  drawSpr(IMG.player.side[hAnim],hx,hy,false);
  // 勇者の剣 (鞘/構え)
  ctx.fillStyle='#141824';ctx.fillRect(hx+13,hy+2,2,8);
  ctx.fillStyle='#ffffff';ctx.fillRect(hx+13,hy+3,1,6);
  ctx.fillStyle='#facc15';ctx.fillRect(hx+11,hy+9,5,1);

  // 9. Act 2 (2.6s..7.4s): 三人の妖精が螺旋状に融合 → 光の柱!
  const px=186,py=100;
  if(endT<7500){
    const ft=clamp((endT-2600)/3900,0,1);
    const rad=lerp(42,0,ft*ft);
    const spin=now/280+ft*ft*10;
    const fCols=['#ff9ad5','#67e8f9','#fde047'];
    for(let i=0;i<3;i++){
      const a=spin+i*(Math.PI*2/3);
      const fx=Math.round(px+Math.cos(a)*rad),fy=Math.round(84+Math.sin(a)*rad*0.55);
      ctx.fillStyle=fCols[i];ctx.globalAlpha=0.35;ctx.beginPath();ctx.arc(fx+8,fy+8,9+ft*4,0,7);ctx.fill();
      ctx.globalAlpha=1;drawSpr(IMG.fairy[Math.floor(now/160)%2],fx,fy,Math.cos(a)<0);
    }
    if(endT>6100){
      const bt=clamp((endT-6100)/1300,0,1);
      const bw=4+bt*28;
      ctx.fillStyle=`rgba(255,245,210,${(0.35+bt*0.55).toFixed(2)})`;ctx.fillRect(px+8-bw/2,0,bw,120);
      ctx.fillStyle=`rgba(255,154,213,${(0.4*bt).toFixed(2)})`;ctx.beginPath();ctx.arc(px+8,96,12+bt*26,0,7);ctx.fill();
    }
  }else{
    // 10. Act 3 & 4 (7.5s+): 王女リーナ降臨＆再会!
    const dt3=clamp((endT-7500)/1300,0,1);
    const ease=1-(1-dt3)*(1-dt3);
    const ry=Math.round(lerp(64,py,ease));
    // 消えていく光の柱
    if(endT<9400){
      const fa=1-clamp((endT-7500)/1900,0,1);
      ctx.fillStyle=`rgba(255,248,220,${(fa*0.7).toFixed(2)})`;ctx.fillRect(px+8-16*fa,0,32*fa,122);
    }
    // 3つの宝石が空へ昇る祝福エフェクト
    if(endT<11200){
      const gt=clamp((endT-7700)/3500,0,1);
      const gcols=['#38bdf8','#fde047','#f87171'];
      for(let i=0;i<3;i++){
        const ga=now/380+i*2.09;
        const gx=px+8+Math.cos(ga)*(14+gt*28),gy=ry+4-gt*74+Math.sin(ga)*5;
        ctx.fillStyle=gcols[i];ctx.globalAlpha=1-gt*0.85;
        ctx.fillRect(Math.round(gx)-2,Math.round(gy),4,2);ctx.fillRect(Math.round(gx)-1,Math.round(gy)-1,2,4);
        ctx.globalAlpha=1;
      }
    }
    // 王女リーナの足元影＆16x16ドット絵! (左向きで勇者を見つめて手を振る!)
    ctx.fillStyle='rgba(0,0,0,0.32)';ctx.beginPath();ctx.ellipse(px+8,py+15,6,2.5,0,0,7);ctx.fill();
    const pFrame=(endT>=10600&&Math.floor(now/420)%2)?1:0;
    drawSpr(IMG.princess[pFrame],px,ry,true);
    // 再会時のあたたかな光のハート＆星
    if(endT>=10800){
      const bob=Math.sin(now/260)*2;
      const cx=Math.round((hx+px)/2)+8,cy=88+Math.round(bob);
      ctx.fillStyle='#ff9ad5';
      ctx.fillRect(cx-3,cy,2,2);ctx.fillRect(cx+1,cy,2,2);
      ctx.fillRect(cx-4,cy+1,8,2);ctx.fillRect(cx-3,cy+3,6,2);
      ctx.fillRect(cx-2,cy+5,4,1);ctx.fillRect(cx-1,cy+6,2,1);
      ctx.fillStyle='#fff';ctx.fillRect(cx-3,cy+1,1,1);
    }
  }

  // 舞い散る祝福の花びら＆光の粒
  for(const pt of endPetals){
    const x=(pt.x+now*pt.vx)%VW;
    const y=(pt.y+now*pt.vy+Math.sin(now/400+pt.p)*6)%145;
    ctx.fillStyle=pt.col;ctx.globalAlpha=0.85;
    ctx.fillRect(Math.round(x),Math.round(y),2,2);
  }
  ctx.globalAlpha=1;

  // Act 1 -> Act 2 フェードイン
  if(t2<700){
    ctx.fillStyle=`rgba(255,252,235,${(1-t2/700).toFixed(2)})`;ctx.fillRect(0,0,VW,VH);
  }
}

// ================= HUD =================
const hudCache={};
function setTxt(id,v){if(hudCache[id]!==v){hudCache[id]=v;$(id).textContent=v}}
function setHTML(id,v){if(hudCache[id]!==v){hudCache[id]=v;$(id).innerHTML=v}}

function hud(){
  if(!G)return;
  const mh=maxHP(),hp=Math.max(0,Math.ceil(G.hp));
  $('hpbar').style.width=(100*hp/mh)+'%';$('hpbar').style.background=hp<mh*0.25?'#ff3b3b':'#e53935';
  setTxt('hptxt',`${hp}/${mh}`);
  const mmp=maxMP(),mp=Math.max(0,Math.floor(G.mp));
  $('mpbar').style.width=(100*mp/mmp)+'%';
  setTxt('mptxt',`${mp}/${mmp}`);
  const ne=needExp(G.lv);$('expbar').style.width=(G.lv>=MAXLV?100:100*G.exp/ne)+'%';
  setTxt('exptxt',G.lv>=MAXLV?'MAX':`${G.exp}/${ne}`);
  setTxt('lv',String(G.lv));setTxt('atk',String(pAtk()));setTxt('def',String(pDef()));
  setTxt('gold',`${G.gold}G`);
  const md=$('mode');setTxt('mode',G.mode==='attack'?'ATTACK':'DEFEND');md.style.background=G.mode==='attack'?'#b91c1c':'#1d4ed8';
  const sp=currentSpell(),sEl=$('spell');
  if(sp){setTxt('spell',`${sp.n}(${sp.mp})`);sEl.style.color=sp.col}else{setTxt('spell','魔法なし');sEl.style.color='#666'}
  let locTxt=G.map==='world'?LOCNAME[screenKey()]||'':MAP_TITLE[G.map]||'ダンジョン';
  if(G.map==='tower')locTxt=`天空の塔 ${cur.sx+1}F`;
  else if(G.map==='sky')locTxt=cur.sx===0?'雲の浮島・参道':'雲の浮島・天空の祭壇';
  else if(G.map==='labyrinth')locTxt=`幻の表裏迷宮 [${G.flags.labyrinthFlip?'裏':'表'}]`;
  else if(G.map==='castle'){
    const cn={'castle:0,1':'魔竜の城・入口の広間','castle:1,1':'魔竜の城・聖なる泉','castle:1,0':'魔竜の城・水門制御室','castle:0,0':'魔竜の城・玉座の間'};
    locTxt=cn[screenKey()]||'魔竜の城';
  }else if(screenKey()==='world:2,1'&&G.flags.drained)locTxt='妖精の湖(干上がった湖底)';
  setTxt('loc',locTxt);
  const swordK=G.items.light_sword?'light_sword':G.items.steel_sword?'steel_sword':'sword';
  const shK=G.items.shield?'shield':'iron_shield';
  const showKeys=[swordK,shK,'sky_armor','sun_amulet','dragon_ring','hero_crown','warrior_stone','lamp','cross','ruby','bracer','magic_ring','sky_key','tome_flash'];
  setHTML('items',
    showKeys.map(k=>`<span class="chip ${G.items[k]?'on':''}" title="${ITEMS[k].d}">${ITEMS[k].n}</span>`).join('')+
    `<span class="chip ${G.keys?'on':''}" title="${ITEMS.key.d}">鍵×${G.keys}</span>`+
    `<span class="chip ${G.med?'on':''}" title="${ITEMS.medicine.d}">薬×${G.med}</span>`
  );
  setHTML('fairies',G.fairies.map(f=>`<span style="color:${f?'#ff9ad5':'#444'}">✦</span>`).join(''));
  const gcols=[['gem_blue','#38bdf8'],['gem_yellow','#facc15'],['gem_red','#f87171']];
  setHTML('gems',gcols.map(([k,col])=>`<span style="color:${G.items[k]?col:'#444'}" title="${ITEMS[k].n}">◆</span>`).join(''));
}

function buildMinimap(){
  const m=MAPS[G.map],cols=m.w/SW,rows=m.h/SH,el=$('minimap');
  el.style.gridTemplateColumns=`repeat(${cols},12px)`;el.innerHTML='';
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
    const d=document.createElement('div'),k=`${G.map}:${x},${y}`;
    const isSafe=k==='world:2,2'||k==='castle:1,1';
    const isBoss=(G.flags.bridge&&k==='world:4,0')||(G.flags.drained&&k==='world:4,1');
    d.className='mm'+(x===cur.sx&&y===cur.sy?' c':G.visited[k]?' v':'')+(isSafe?' vlg':'')+(isBoss?' d':'');
    if(k==='world:2,2')d.title='始まりの村';
    if(k==='castle:1,1')d.title='聖なる泉 (安全地帯)';
    if(G.flags.bridge&&k==='world:4,0')d.title='魔竜の島';
    if(G.flags.drained&&k==='world:4,1')d.title='東の孤島 (クラーケン)';
    el.appendChild(d);
  }
}

// ================= オーバーレイ =================
const ov=$('overlay');
function hideOverlay(){ov.classList.remove('title-mode','ending-mode');ov.style.display='none';$('frame').focus({preventScroll:true})}
function showOverlay(html,isTitle=false){ov.classList.remove('ending-mode');ov.classList.toggle('title-mode',isTitle);ov.innerHTML=html;ov.style.display='flex'}
const btnCls='gbtn ov-btn';

const TITLE_LOGO_SVG=`
<svg class="title-logo" viewBox="0 0 420 96" xmlns="http://www.w3.org/2000/svg" aria-label="VALHYDE">
  <defs>
    <linearGradient id="vg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fffbeb"/>
      <stop offset="32%" stop-color="#fde047"/>
      <stop offset="68%" stop-color="#d97706"/>
      <stop offset="100%" stop-color="#7c2d12"/>
    </linearGradient>
    <linearGradient id="blade" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#475569"/>
      <stop offset="18%" stop-color="#e2e8f0"/>
      <stop offset="50%" stop-color="#ffffff"/>
      <stop offset="82%" stop-color="#94a3b8"/>
      <stop offset="100%" stop-color="#334155"/>
    </linearGradient>
  </defs>
  <polygon points="18,48 56,42 384,45 404,48 384,51 56,54" fill="url(#blade)" stroke="#0f172a" stroke-width="2"/>
  <rect x="64" y="34" width="7" height="28" rx="2" fill="#facc15" stroke="#451a03" stroke-width="2"/>
  <circle cx="67.5" cy="48" r="4.5" fill="#ef4444" stroke="#451a03" stroke-width="1.5"/>
  <path d="M160,16 L210,7 L260,16 L210,22 Z" fill="#1e1b4b" stroke="#facc15" stroke-width="1.5"/>
  <polygon points="190,14 195,9 200,14 195,19" fill="#38bdf8" stroke="#0c4a6e" stroke-width="1"/>
  <polygon points="205,13 210,7 215,13 210,19" fill="#fde047" stroke="#713f12" stroke-width="1"/>
  <polygon points="220,14 225,9 230,14 225,19" fill="#f87171" stroke="#7f1d1d" stroke-width="1"/>
  <text x="210" y="72" text-anchor="middle" font-family="Georgia,'Times New Roman',serif" font-size="56" font-weight="900" letter-spacing="8" fill="#1e0b05" stroke="#1e0b05" stroke-width="9" stroke-linejoin="round" transform="translate(0,3)">VALHYDE</text>
  <text x="210" y="72" text-anchor="middle" font-family="Georgia,'Times New Roman',serif" font-size="56" font-weight="900" letter-spacing="8" fill="url(#vg)" stroke="#451a03" stroke-width="2.5" stroke-linejoin="round">VALHYDE</text>
  <path d="M96,84 L198,84 L210,90 L222,84 L324,84" fill="none" stroke="#facc15" stroke-width="1.6" opacity="0.85"/>
  <circle cx="210" cy="84" r="2.5" fill="#fef08a"/>
</svg>`;

function showTitle(){
  state='title';clearMsgPop();
  const hasSave=Boolean(getSave());
  showOverlay(`
    <div class="title-top">
      ${TITLE_LOGO_SVG}
      <div class="title-sub">── ヴァルハイド　三人の妖精と三つの宝石 ──</div>
    </div>
    <div class="title-bottom">
      <div class="title-menu">
        <button id="oNew" class="tbtn"><span class="cur">▶</span>はじめから</button>
        <button id="oCont" class="tbtn" ${hasSave?'':'disabled'}><span class="cur">▶</span>つづきから</button>
      </div>
      <div class="title-foot">ACTIVE RPG  ・  ARROW / WASD: 移動  ・  SPACE: 攻守  ・  X: ビーム  ・  C/V: 魔法</div>
    </div>`,true);
  $('oNew').onclick=()=>{initAudio();startNew()};
  $('oCont').onclick=()=>{initAudio();load()};
}
function showGameOver(){
  clearMsgPop();
  showOverlay(`<div class="ov-over">GAME OVER</div>
    <div class="ov-hint" style="color:#ccc">勇者は力尽きた…</div>
    <div class="ov-btns"><button id="oLoad" class="${btnCls}" ${getSave()?'':'disabled style="opacity:.4"'}>ロード</button><button id="oNew" class="${btnCls}">はじめから</button></div>`);
  $('oNew').onclick=()=>startNew();$('oLoad').onclick=()=>load();
}

// ================= メインループ =================
let last=performance.now();
function loop(ts){
  const dt=Math.min(50,ts-last);last=ts;now=ts;
  if(G&&(state==='play'||state==='over'||state==='win')){
    if(state==='play')update(dt);
    if(state==='win'){endT+=dt;updateEndingOverlay()}
    for(const f of fx)f.life-=dt;fx=fx.filter(f=>f.life>0);
    if(fade>0&&state!=='play')fade-=dt/220;
  }
  if(popTimer>0){
    if(state!=='play')clearMsgPop();
    else{
      popTimer-=dt;
      const pop=$('msgPop');
      if(pop&&(popTimer<=0||heroOverlapsPop(pop))){
        popTimer=0;popLastAt=-9999;
        pop.classList.remove('show');
      }
    }
  }
  render();hud();
  requestAnimationFrame(loop);
}
buildImages();showTitle();requestAnimationFrame(loop);
