// ================= 状態・メインロジック =================
const $=id=>document.getElementById(id);
const cv=$('cv'),ctx=cv.getContext('2d');ctx.imageSmoothingEnabled=false;
const dark=mkCanvas(VW,VH),dctx=dark.getContext('2d');
let G=null,P=null,MAPS={},cur={sx:0,sy:0},enemies=[],projs=[],pickups=[],fx=[],now=0,state='title';
let fade=0,shake=0,flashFx=0,searchTimer=0,regenAcc=0,mpAcc=0,eid=0,memSave=null,msgs=[];
const SAVE_KEY='valhyde_save_v2',OLD_SAVE_KEY='valhyde_save_v1';

const maxHP=()=>30+(G.lv-1)*12+(G.items.ruby?20:0);
const maxMP=()=>10+(G.lv-1)*4+(G.items.magic_ring?16:0);
const pAtk=()=>3+(G.lv-1)*2+(G.items.flame_sword?11:G.items.sword?6:0)+(G.items.bracer?3:0);
const pDef=()=>(G.lv-1)+(G.items.shield?4:0);
const needExp=lv=>Math.floor(6*Math.pow(lv,1.6));
const lerp=(a,b,t)=>a+(b-a)*t;
const unlockedSpells=()=>SPELLS.filter(s=>G.lv>=s.lv);
const currentSpell=()=>{const u=unlockedSpells();if(!u.length)return null;return u.find(s=>s.id===G.spell)||u[0]};

function newState(){
  return{
    ver:2,map:'world',x:30,y:30,dir:'down',lv:1,exp:0,hp:30,mp:10,gold:0,
    mode:'attack',spell:'turn',
    items:{sword:0,flame_sword:0,bow:0,shield:0,lamp:0,cross:0,ruby:0,bracer:0,magic_ring:0},
    med:0,fairies:[0,0,0],
    flags:{chests:{},burned:{},beeClaimed:{},revealed:{},fairy1Freed:0,wizardDead:0,vampireDead:0,bridge:0,toldExp:0,toldCross:0,toldBack:0},
    visited:{},time:0,kills:0
  };
}

function migrateState(s){
  const base=newState(),bi=base.items,bf=base.flags;
  const g=Object.assign(base,s);
  g.items=Object.assign({},bi,s.items||{});
  g.flags=Object.assign({},bf,s.flags||{});
  for(const k of ['chests','burned','beeClaimed','revealed'])if(!g.flags[k])g.flags[k]={};
  if(typeof g.mp!=='number')g.mp=10+(g.lv-1)*4;
  if(typeof g.gold!=='number')g.gold=0;
  if(!g.spell)g.spell='turn';
  g.ver=2;
  return g;
}

function buildMaps(){MAPS={world:buildWorld(),dungeon:buildDungeon(),castle:buildCastle()};applyFlags()}
function applyFlags(){
  for(const c of CHESTS){
    if(G.flags.chests[c.id])setT(MAPS[c.map],c.x,c.y,c.base);
    else if(c.hidden&&!G.flags.revealed[c.id])setT(MAPS[c.map],c.x,c.y,c.base);
    else setT(MAPS[c.map],c.x,c.y,T.CHEST);
  }
  for(const dt of DEAD_TREES)setT(MAPS[dt.map],dt.x,dt.y,G.flags.burned[dt.id]?dt.base:T.DEAD_TREE);
  if(G.flags.bridge)for(const [x,y] of BRIDGE_TILES)setT(MAPS.world,x,y,T.BRIDGE);
  if(G.flags.fairy1Freed)setT(MAPS.world,FAIRY_TREE.x,FAIRY_TREE.y,T.GRASS);
}

function resetPlayer(x,y,dir){
  P={x,y,fx:x,fy:y,t:1,moving:false,dir:dir||'down',anim:0,inv:0,atkCd:0,shootCd:0,atkAnim:0,lastAct:0,lastHurt:0};
}

function startNew(){
  G=newState();buildMaps();resetPlayer(G.x,G.y,'down');msgs=[];searchTimer=0;flashFx=0;
  state='play';hideOverlay();enterScreen();
  msg('魔竜ヴァルガの呪いで、王女リーナは三人の妖精に姿を変えられた…','#9ad0ff');
  msg('背後・側面からの体当たりで有利に戦える! LV上昇で魔法も習得 (Hでヒント)','#ffe066');
}

// ================= メッセージ・エフェクト =================
function msg(t,col='#e8e8e8'){
  msgs.push({t,col});if(msgs.length>4)msgs.shift();
  const el=$('msg');el.innerHTML='';
  msgs.forEach((m,i)=>{const d=document.createElement('div');d.textContent=m.t;d.style.color=m.col;d.style.opacity=i===msgs.length-1?1:0.55;el.appendChild(d)});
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
      if(!PASS.has(getT(m,nx,ny)))continue;
      seen.add(k);q.push([nx,ny]);
    }
  }
  return seen;
}
function enemyCan(d,t){
  if(d.ghost)return t>=0;
  if(d.water)return t===T.WATER;
  return PASS.has(t)&&t!==T.CHEST&&t!==T.CAVE&&t!==T.DOOR&&t!==T.STAIRS&&t!==T.BRIDGE;
}
function enemyAt(x,y,includeBurrowed=false){
  for(const e of enemies){
    if(e.hp<=0)continue;
    if(!includeBurrowed&&e.burrowed)continue;
    if(x>=e.x&&x<e.x+e.size&&y>=e.y&&y<e.y+e.size)return e;
  }
  return null;
}
function addEnemy(type,x,y){
  const d=ET[type];
  const e={
    id:eid++,type,d,x,y,fx:x,fy:y,t:1,moving:false,mms:200,hp:d.hp,
    timer:400+Math.random()*600,flash:0,size:d.size||1,
    cd:1400+Math.random()*600,anim:0,face:1,
    dir:DIR_NAMES[Math.random()*4|0],
    stun:0,burrowed:false,burrowCd:2200+Math.random()*1200,
    disguised:Boolean(d.mimic),
    closed:false,blinkCd:1800+Math.random()*900
  };
  enemies.push(e);return e;
}
function freeTiles(type,reach,minDist){
  const d=ET[type],m=MAPS[G.map],out=[];
  for(let y=cur.sy*SH;y<cur.sy*SH+SH;y++)for(let x=cur.sx*SW;x<cur.sx*SW+SW;x++){
    const t=getT(m,x,y);
    const ok=d.water?t===T.WATER:d.ghost?(PASS.has(t)&&t!==T.CAVE&&t!==T.STAIRS):((!reach||reach.has(y*m.w+x))&&enemyCan(d,t));
    if(!ok)continue;
    if(Math.abs(x-P.x)+Math.abs(y-P.y)<minDist)continue;
    if(enemyAt(x,y,true)||pickups.some(p=>p.x===x&&p.y===y))continue;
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
  if(key==='world:0,2'&&!G.flags.vampireDead){addEnemy('vampire',10,30);msg('墓地に不気味な気配…ヴァンパイアが現れた!','#ff8a8a');if(!G.items.cross)msg('(十字架がなければ倒せそうにない)','#bbb')}
  if(key==='dungeon:1,1'&&!G.flags.wizardDead){addEnemy('wizard',34,18);msg('ウィザード「妖精は渡さぬぞ…!」','#c4a5ff')}
  if(key==='castle:0,0'){addEnemy('dragon',9,2);msg('魔竜ヴァルガ「愚かな人間め、焼き尽くしてくれる!」','#ff8a8a')}
  if(key==='world:0,1'&&G.flags.fairy1Freed&&!G.fairies[0])spawnFairy(0,FAIRY_TREE.x,FAIRY_TREE.y);
  if(key==='dungeon:1,1'&&G.flags.wizardDead&&!G.fairies[1])spawnFairy(1,34,18);
  if(key==='world:0,2'&&G.flags.vampireDead&&!G.fairies[2])spawnFairy(2,10,30);
  const reach=floodScreen(m,P.x,P.y,cur.sx,cur.sy);
  for(const [type,n] of (SPAWN[key]||[]))for(let i=0;i<n;i++)spawnRandom(type,reach);
  setTrack(G.map==='world'?'field':G.map);
  buildMinimap();
}
function warp(map,x,y,dir){G.map=map;resetPlayer(x,y,dir||P.dir);P.lastAct=now;sfx('warp');enterScreen()}

// ================= 入力 =================
let dirStack=[];
const KEYDIR={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',s:'down',a:'left',d:'right',W:'up',S:'down',A:'left',D:'right'};
function pressDir(d){if(!dirStack.includes(d))dirStack.push(d)}
function releaseDir(d){dirStack=dirStack.filter(x=>x!==d)}

window.addEventListener('keydown',e=>{
  const d=KEYDIR[e.key];
  if(d||e.key===' '){e.preventDefault()}
  if(state!=='play'){if((e.key==='Enter'||e.key===' ')&&state==='title'){initAudio();startNew()}return}
  if(d){pressDir(d);return}
  if(e.repeat)return;
  const k=e.key.toLowerCase();
  if(k===' '||k==='z')toggleMode();
  else if(k==='x')fireRanged();
  else if(k==='c')castSpell();
  else if(k==='v')cycleSpell();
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
$('bSave').onclick=()=>{if(state==='play')save()};
$('bLoad').onclick=()=>{initAudio();load()};
$('bSound').onclick=()=>toggleSound();
$('bHint').onclick=()=>{if(state==='play')hint()};
$('frame').addEventListener('pointerdown',()=>$('frame').focus({preventScroll:true}));

function toggleMode(){G.mode=G.mode==='attack'?'defend':'attack';sfx('mode');msg(G.mode==='attack'?'ATTACKモード: 攻撃重視':'DEFENDモード: 守り重視','#9ad0ff')}
function toggleSound(){soundOn=!soundOn;initAudio();if(soundOn&&AC){AC.resume&&AC.resume();bgmNext=AC.currentTime+0.05}if(state==='play')msg(soundOn?'サウンド ON':'サウンド OFF','#bbb')}

function hint(){
  let h;const f=G.fairies;
  if(!G.items.sword&&!G.items.flame_sword)h='北西の「暗い森」の奥に剣が眠っているらしい。';
  else if(!G.items.lamp)h='東の「森の祠」にランプがあるという。';
  else if(!G.items.bow)h='「東の川岸」(妖精の湖の東)に狩人の弓があるらしい。';
  else if(!G.items.cross)h='「岩の丘」の洞窟、地下迷宮の奥に十字架があるらしい。';
  else if(!f[1])h='地下迷宮の南東の広間で、ウィザードが妖精を捕らえている。';
  else if(!f[0])h='「ローパーの森」のローパーを一度に全て倒すと何かが起こるらしい。';
  else if(!f[2])h='「古い墓地」のヴァンパイアは十字架があれば倒せる。';
  else if(G.map==='world'&&!(cur.sx===3&&cur.sy===0))h='「北の平原」(一番上の段・右から2番目)の砂の道を東の端へ。光の橋を渡れば魔竜の島だ!';
  else h='魔竜の城の扉に入り、魔竜ヴァルガを倒せ!';
  if(G.lv>=3&&!G.items.flame_sword)h+=' (北の岩山の枯れ木は FIRE で燃やせるらしい)';
  else if(G.lv>=4&&!G.items.magic_ring)h+=' (妖精の湖のほとりで SEARCH を使うと…?)';
  else if(G.items.sword&&!G.items.shield&&G.lv>=5)h+=' (南東の山脈に盾があるとか…)';
  msg('ヒント: '+h,'#a7f3d0');
}

// ================= セーブ/ロード =================
function save(){
  const data=JSON.stringify({G,P:{x:P.x,y:P.y,dir:P.dir}});
  memSave=data;
  try{localStorage.setItem(SAVE_KEY,data)}catch(e){}
  sfx('save');msg('セーブしました。','#a7f3d0');
}
function getSave(){
  let d=null;
  try{d=localStorage.getItem(SAVE_KEY)||localStorage.getItem(OLD_SAVE_KEY)}catch(e){}
  return d||memSave;
}
function load(){
  const d=getSave();if(!d){msg('セーブデータがありません。','#bbb');return}
  try{
    const o=JSON.parse(d);
    G=migrateState(o.G);buildMaps();resetPlayer(o.P.x,o.P.y,o.P.dir);
    searchTimer=0;flashFx=0;state='play';hideOverlay();enterScreen();
    sfx('save');msg('ロードしました。','#a7f3d0');
  }catch(e){msg('ロードに失敗しました。','#ff8a8a')}
}

// ================= 魔法・飛び道具 =================
function cycleSpell(){
  const u=unlockedSpells();
  if(!u.length){msg('まだ魔法を覚えていない (LV2で「TURN」を習得)','#bbb');return}
  const idx=u.findIndex(s=>s.id===G.spell);
  const nxt=u[(idx+1)%u.length];
  G.spell=nxt.id;sfx('mode');
  msg(`魔法選択: ${nxt.n} (MP${nxt.mp}) — ${nxt.d}`,nxt.col);
}

function castSpell(){
  const sp=currentSpell();
  if(!sp){msg('まだ魔法を覚えていない (LV2で「TURN」を習得)','#bbb');return}
  if(G.mp<sp.mp){sfx('tink');msg(`MPが足りない! (${sp.n} には MP${sp.mp} 必要)`,'#ff8a8a');return}
  G.mp-=sp.mp;P.lastAct=now;
  const[ppx,ppy]=playerPix();
  const[dx,dy]=DIRV[P.dir];

  if(sp.id==='turn'){
    sfx('turn');puff(ppx+8,ppy+8,'#67e8f9');
    let hit=0;
    for(const e of enemies){
      if(e.hp<=0||e.burrowed)continue;
      const dist=Math.abs(e.x-P.x)+Math.abs(e.y-P.y);
      if(dist<=6){
        e.dir=P.dir;if(dx)e.face=dx;
        e.stun=1900;e.disguised=false;hit++;
        floatText((e.x+e.size/2)*TS,e.y*TS,'TURN!','#67e8f9');
      }
    }
    msg(hit?`TURN! ${hit}体の敵が背を向けた! 今が背後攻撃のチャンス!`:'TURNを唱えたが周囲に敵がいなかった。','#67e8f9');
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
    }
    for(const e of enemies){if(e.disguised||e.burrowed)found++}
    msg(found?'SEARCH! 隠された気配が光って浮かび上がった!':'SEARCHを唱えた。周囲の怪しい場所を探っている…','#fde047');
  }else if(sp.id==='ice'){
    sfx('ice');
    projs.push({team:'player',kind:'ice',x:ppx+8,y:ppy+8,vx:dx*0.2,vy:dy*0.2,dmg:11+G.lv*2,armorPierce:1.0,pierceWall:1,col:'#7dd3fc',life:2000,r:3.5});
  }else if(sp.id==='flash'){
    sfx('flash');flashFx=360;shake=160;
    const base=16+G.lv*2;
    let cnt=0;
    for(const e of enemies.slice()){
      if(e.hp<=0||e.burrowed)continue;
      const dmg=e.d.boss?Math.max(4,Math.round(base*0.45)):base;
      damageEnemy(e,dmg,'#fef08a',true);cnt++;
    }
    msg(cnt?`FLASH! 閃光が${cnt}体の敵を貫いた!`:'FLASHを唱えた!','#fef08a');
  }
}

function fireRanged(){
  if(!G.items.bow&&!G.items.flame_sword){
    msg('飛び道具を持っていない (東の川岸で「狩人の弓」を探そう)','#bbb');return;
  }
  if(P.shootCd>0)return;
  P.shootCd=360;P.lastAct=now;P.atkAnim=90;
  const[ppx,ppy]=playerPix(),[dx,dy]=DIRV[P.dir];
  if(G.items.flame_sword){
    sfx('fire');
    projs.push({team:'player',kind:'flame',x:ppx+8,y:ppy+8,vx:dx*0.21,vy:dy*0.21,dmg:Math.max(4,Math.round(pAtk()*0.85)),armorPierce:0.35,col:'#f97316',life:1500,r:3.5});
  }else{
    sfx('bow');
    projs.push({team:'player',kind:'arrow',x:ppx+8,y:ppy+8,vx:dx*0.24,vy:dy*0.24,dmg:Math.max(2,Math.round(pAtk()*0.65)),armorPierce:0,col:'#fef3c7',life:1400,r:2.5});
  }
}

function inCurrentScreen(x,y){
  return x>=cur.sx*SW&&x<cur.sx*SW+SW&&y>=cur.sy*SH&&y<cur.sy*SH+SH;
}

// ================= 戦闘 =================
function incoming(atk){
  let d=Math.max(1,Math.round(atk*(0.8+Math.random()*0.4)-pDef()));
  if(G.mode==='defend')d=Math.round(d*0.4);
  return d;
}
function playerPix(){return[lerp(P.fx,P.x,P.t)*TS,lerp(P.fy,P.y,P.t)*TS]}
function hurt(d){
  if(P.inv>0||state!=='play')return;
  const[px,py]=playerPix();
  if(d<=0){floatText(px+8,py,'GUARD','#9ad0ff');sfx('tink');P.inv=200;return}
  G.hp-=d;P.inv=260;P.lastHurt=now;shake=140;floatText(px+8,py,d,'#ff6b6b');sfx('hurt');
  if(G.hp<=0)die();
}
function die(){
  if(G.med>0){G.med--;G.hp=maxHP();G.mp=maxMP();P.inv=1500;msg('メディスンの力で復活した!','#ffe066');sfx('level');return}
  G.hp=0;state='over';setTimeout(showGameOver,600);
}

function damageEnemy(e,dmg,col='#ffffff',isMagic=false){
  const wx=(e.x+e.size/2)*TS,wy=e.y*TS;
  if(e.type==='vampire'&&!G.items.cross){
    floatText(wx,wy,'NO','#bbb');sfx('tink');
    if(!G.flags.toldCross){msg('攻撃が効かない! 十字架が必要だ…','#ff8a8a');G.flags.toldCross=1}
    return false;
  }
  if(!isMagic&&e.d.blink&&e.closed){
    floatText(wx,wy,'GUARD','#c4b5fd');sfx('tink');return false;
  }
  if(e.disguised){e.disguised=false;msg('木が突然動き出した! トレントだ!','#4ade80')}
  e.hp-=dmg;e.flash=120;floatText(wx,wy,dmg,col);
  if(e.hp<=0){killEnemy(e);return true}
  return false;
}

function playerAttack(e){
  P.lastAct=now;P.atkAnim=120;
  const wx=(e.x+e.size/2)*TS,wy=e.y*TS;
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
  if(e.disguised){e.disguised=false;msg('木が突然動き出した! トレントだ!','#4ade80')}

  const isBack=P.dir===e.dir;
  const isFront=P.dir===OPP[e.dir];
  const isSide=!isBack&&!isFront;
  const mult=isBack?1.5:isSide?1.2:1.0;
  let counterChance=e.stun>0?0:(isBack?0:isSide?0.15:0.45);
  const a=pAtk()*(G.mode==='attack'?1:0.5)*mult;
  let d=Math.max(1,Math.round(a*(0.85+Math.random()*0.3)-e.d.def));
  if(e.d.heavy&&d<3)d=isBack?2:1;

  e.hp-=d;e.flash=120;
  if(isBack){
    floatText(wx,wy,`${d} BACK!`,'#fde047');puff(wx,wy+8,'#fde047');sfx('backstab');
    if(!G.flags.toldBack){msg('背後攻撃! 反撃を受けずに大ダメージ!','#fde047');G.flags.toldBack=1}
  }else if(isSide){
    floatText(wx,wy,`${d} SIDE`,'#67e8f9');sfx('side');
  }else{
    floatText(wx,wy,d,'#ffffff');sfx('hit');
  }

  if(e.hp<=0){killEnemy(e);return}
  if(Math.random()<counterChance)hurt(incoming(e.d.atk));
}

function enemyHit(e){
  if(e.burrowed||e.stun>0)return;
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
      if(sp.lv===G.lv){
        G.spell=sp.id;
        msg(`新しい魔法「${sp.n}」を覚えた! (Cで発動 / Vで切替)`,sp.col);
      }
    }
  }
  if(G.lv>=MAXLV)G.exp=0;
}

function killEnemy(e){
  enemies=enemies.filter(x=>x!==e);G.kills++;
  if(e.d.gold)G.gold+=e.d.gold;
  const cx=(e.x+e.size/2)*TS,cy=(e.y+e.size/2)*TS;
  puff(cx,cy,'#fff');
  if(e.size>1){puff(cx-10,cy-6,'#ff7a1a');puff(cx+10,cy+6,'#ff7a1a')}
  sfx('kill');
  if(e.d.exp)gainExp(e.d.exp,e.d.lv);

  // 高レベル時のスライム逆襲イベント
  if(G.map==='world'&&e.type==='slime'&&G.lv>=5&&Math.random()<0.35&&enemies.length<7){
    const r=addEnemy('roper',e.x,e.y);r.flash=150;
    puff(cx,cy,'#ea580c');msg('スライムが怒ってローパーに変身した! (弱いものいじめに注意!)','#fb923c');
  }

  if(e.type==='wizard'){G.flags.wizardDead=1;spawnFairy(1,e.x,e.y);msg('ウィザードを倒した! 捕らわれていた妖精が現れた!','#ff9ad5')}
  else if(e.type==='vampire'){G.flags.vampireDead=1;spawnFairy(2,e.x,e.y);msg('ヴァンパイアは灰になった! 妖精が現れた!','#ff9ad5')}
  else if(e.type==='dragon'){state='win';setTimeout(showWin,1200);return}

  if(screenKey()==='world:0,1'&&!G.flags.fairy1Freed&&!enemies.some(x=>x.type==='roper')){
    G.flags.fairy1Freed=1;setT(MAPS.world,FAIRY_TREE.x,FAIRY_TREE.y,T.GRASS);
    spawnFairy(0,FAIRY_TREE.x,FAIRY_TREE.y);puff(FAIRY_TREE.x*TS+8,FAIRY_TREE.y*TS+8,'#ff9ad5');
    msg('森の大木が光り、妖精が姿を現した!','#ff9ad5');sfx('fairy');
  }
}

function collect(pk){
  pickups=pickups.filter(p=>p!==pk);G.fairies[pk.i]=1;sfx('fairy');
  const n=G.fairies.filter(Boolean).length;
  msg(`妖精を救い出した! (${n}/3)`,'#ff9ad5');
  if(n===1)msg('妖精「ありがとう…私たちは魔竜に姿を変えられた王女リーナの心のかけら。仲間を探して!」','#ffd1ec');
  else if(n===2)msg('妖精「あと一人…3人そろえば魔竜の島へ渡れるわ」','#ffd1ec');
  else{
    G.flags.bridge=1;applyFlags();buildMinimap();
    msg('妖精「3人そろったわ! 「北の平原」の東の端から、魔竜の島へ光の橋を架けたわ!」','#ffd1ec');
    msg('魔竜の島への橋が架かった! (北の平原の砂の道を東へ)','#ffe066');
  }
}

function openChest(x,y){
  const c=CHESTS.find(c=>c.map===G.map&&c.x===x&&c.y===y);
  if(!c||G.flags.chests[c.id])return;
  G.flags.chests[c.id]=1;G.flags.revealed[c.id]=1;setT(MAPS[G.map],x,y,c.base);
  if(c.item==='medicine')G.med++;else G.items[c.item]=1;
  if(c.item==='ruby')G.hp+=20;
  if(c.item==='magic_ring')G.mp=maxMP();
  puff(x*TS+8,y*TS+8,'#ffe066');sfx('item');
  const prefix=c.hidden?'隠し宝箱を発見! ':'宝箱を開けた! ';
  msg(`${prefix}「${ITEMS[c.item].n}」を手に入れた (${ITEMS[c.item].d})`,'#ffe066');
}

function bumpBeeTree(nx,ny){
  const bt=BEE_TREES.find(b=>b.map===G.map&&b.x===nx&&b.y===ny);
  if(!bt)return;
  P.atkCd=360;P.atkAnim=100;P.lastAct=now;
  puff(nx*TS+8,ny*TS+8,'#fde047');sfx('buzz');
  if(bt.reward==='medicine'&&!G.flags.beeClaimed[bt.id]){
    G.flags.beeClaimed[bt.id]=1;G.med++;sfx('item');
    msg('蜂の巣の奥から「メディスン」を見つけた! だがワスプが飛び出した!','#ffe066');
  }else{
    msg('木を揺らしたら蜂の巣からワスプが飛び出した!','#facc15');
  }
  const curWasps=enemies.filter(e=>e.type==='wasp').length;
  const toSpawn=Math.max(0,Math.min(2,4-curWasps));
  const reach=floodScreen(MAPS[G.map],P.x,P.y,cur.sx,cur.sy);
  for(let i=0;i<toSpawn;i++){
    const spot=DIRS.map(([dx,dy])=>[nx+dx,ny+dy]).find(([sx,sy])=>PASS.has(getT(MAPS[G.map],sx,sy))&&!(sx===P.x&&sy===P.y)&&!enemyAt(sx,sy,true));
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
  const e=enemyAt(nx,ny);
  if(e){if(P.atkCd<=0){playerAttack(e);P.atkCd=240}return}
  const t=getT(m,nx,ny);
  if(t===T.BEE_TREE){if(P.atkCd<=0)bumpBeeTree(nx,ny);return}
  if(t===T.DEAD_TREE){if(P.atkCd<=0){P.atkCd=450;msg('乾いた枯れ木が道を塞いでいる…炎の魔法(FIRE)なら燃やせそうだ。','#fb923c')}return}
  if(!PASS.has(t))return;
  P.fx=P.x;P.fy=P.y;P.x=nx;P.y=ny;P.t=0;P.moving=true;P.lastAct=now;P.anim^=1;
  const sx=Math.floor(nx/SW),sy=Math.floor(ny/SH);
  if(sx!==cur.sx||sy!==cur.sy){P.fx=nx;P.fy=ny;P.t=1;P.moving=false;enterScreen();onArrive()}
}

function onArrive(){
  const t=getT(MAPS[G.map],P.x,P.y);
  const hid=CHESTS.find(c=>c.map===G.map&&c.hidden&&!G.flags.chests[c.id]&&c.x===P.x&&c.y===P.y);
  if(t===T.CHEST||hid)openChest(P.x,P.y);
  else if(t===T.CAVE){warp('dungeon',3,2,'right');msg(G.items.lamp?'地下迷宮に入った。ランプが闇を照らす。':'地下迷宮に入った。暗くてほとんど見えない…ランプがあれば…','#9ad0ff');return}
  else if(t===T.DOOR){warp('castle',10,10,'up');msg('魔竜の城に乗り込んだ! 回復はできない、気をつけろ!','#ff8a8a');return}
  else if(t===T.STAIRS){if(G.map==='dungeon'){warp('world',30,41,'up');msg('地上に戻った。')}else if(G.map==='castle'){warp('world',70,9,'down');msg('城の外に出た。')}return}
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
  if(!e.burrowed&&P.x>=nx&&P.x<nx+s&&P.y>=ny&&P.y<ny+s){enemyHit(e);return true}
  for(let yy=ny;yy<ny+s;yy++)for(let xx=nx;xx<nx+s;xx++){
    if(xx<bx||yy<by||xx>=bx+SW||yy>=by+SH)return false;
    if(!enemyCan(e.d,getT(m,xx,yy)))return false;
    const o=enemyAt(xx,yy,true);if(o&&o!==e)return false;
    if(pickups.some(p=>p.x===xx&&p.y===yy))return false;
  }
  e.fx=e.x;e.fy=e.y;e.x=nx;e.y=ny;e.t=0;e.moving=true;e.mms=Math.min(220,e.d.spd*0.5);e.anim^=1;
  return true;
}

function enemyAct(e){
  if(e.stun>0||e.d.immobile)return;
  if(e.disguised){
    if(Math.abs(P.x-e.x)+Math.abs(P.y-e.y)<=2){
      e.disguised=false;puff(e.x*TS+8,e.y*TS+8,'#4ade80');
      msg('木が突然動き出した! トレントだ!','#4ade80');
    }
    return;
  }
  const s=e.size,cx=e.x+(s-1)/2,cy=e.y+(s-1)/2,dx=P.x-cx,dy=P.y-cy,dist=Math.abs(dx)+Math.abs(dy);
  let dirs;
  if(Math.random()<e.d.chase&&dist<10){
    const ax=Math.abs(dx)>=Math.abs(dy);
    const d1=ax?[Math.sign(dx),0]:[0,Math.sign(dy)],d2=ax?[0,Math.sign(dy)]:[Math.sign(dx),0];
    dirs=[d1,d2];
  }else{
    if(Math.random()<0.25)return;
    dirs=[DIRS[Math.random()*4|0]];
  }
  for(const[mx,my]of dirs){if(!mx&&!my)continue;if(tryEnemyMove(e,mx,my))return}
}

function teleport(e){
  const c=freeTiles(e.type,null,4);if(!c.length)return;
  puff((e.x+.5)*TS,(e.y+.5)*TS,'#c084fc');
  const[x,y]=c[Math.random()*c.length|0];
  e.x=e.fx=x;e.y=e.fy=y;e.t=1;e.moving=false;
  puff((x+.5)*TS,(y+.5)*TS,'#c084fc');sfx('warp');
}

function shoot(e,speed,dmg,col,spread){
  const ex=(lerp(e.fx,e.x,e.t)+e.size/2)*TS,ey=(lerp(e.fy,e.y,e.t)+e.size/2)*TS;
  const[px,py]=playerPix();
  e.dir=vecToDir(px+8-ex,py+8-ey);
  const a=Math.atan2(py+8-ey,px+8-ex);
  const angs=spread?[a-spread,a,a+spread]:[a];
  for(const an of angs)projs.push({team:'enemy',x:ex,y:ey,vx:Math.cos(an)*speed,vy:Math.sin(an)*speed,dmg,col,life:4000,r:e.size>1?4:3});
  sfx('shoot');
}

function specialAI(e,dt){
  if(e.stun>0)return;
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
    if(e.cd<=0&&Math.abs(P.x-e.x)+Math.abs(P.y-e.y)<=8){e.cd=2100+Math.random()*600;shoot(e,0.085,e.d.atk,'#4ade80',0)}
  }
  if(!e.d.boss)return;
  e.cd-=dt;if(e.cd>0)return;
  if(e.type==='wizard'){e.cd=1500+Math.random()*900;if(Math.random()<0.3)teleport(e);else shoot(e,0.09,15,'#c084fc',0)}
  else if(e.type==='dragon'){const angry=e.hp<e.d.hp/2;e.cd=angry?1100:1700;shoot(e,0.08,18,'#ff7a1a',angry?0.35:0)}
  else if(e.type==='vampire'){e.cd=2600;if(Math.random()<0.35)teleport(e)}
}

function update(dt){
  G.time+=dt;P.inv-=dt;P.atkCd-=dt;P.shootCd-=dt;P.atkAnim-=dt;
  if(shake>0)shake-=dt;if(fade>0)fade-=dt/220;if(flashFx>0)flashFx-=dt;if(searchTimer>0)searchTimer-=dt;

  // プレイヤー
  if(P.moving){P.t+=dt/MOVE_MS;if(P.t>=1){P.t=1;P.moving=false;onArrive()}}
  if(!P.moving&&state==='play'){const d=dirStack[dirStack.length-1];if(d){P.dir=d;tryMove(...DIRV[d])}}

  // 敵
  for(const e of enemies.slice()){
    if(e.flash>0)e.flash-=dt;
    if(e.stun>0)e.stun-=dt;
    if(e.moving){e.t+=dt/e.mms;if(e.t>=1){e.t=1;e.moving=false}}
    specialAI(e,dt);
    e.timer-=dt;
    if(e.timer<=0&&!e.moving&&state==='play'){e.timer=e.d.spd*(0.7+Math.random()*0.6);enemyAct(e)}
  }

  // 飛び道具 (敵＆プレイヤー)
  const m=MAPS[G.map],[ppx,ppy]=playerPix(),bx=cur.sx*VW,by=cur.sy*VH;
  for(const p of projs){
    p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;
    const tx=Math.floor(p.x/TS),ty=Math.floor(p.y/TS),t=getT(m,tx,ty);
    if(p.x<bx||p.y<by||p.x>bx+VW||p.y>by+VH||t<0){p.life=0;continue}
    if(p.team==='player'&&(p.kind==='fire'||p.kind==='flame')&&t===T.DEAD_TREE){
      burnDeadTree(tx,ty);p.life=0;continue;
    }
    const blocked=(t===T.WALL||t===T.TREE||t===T.BEE_TREE||t===T.DEAD_TREE||t===T.ROCK||t===T.HOUSE);
    if(blocked&&!p.pierceWall){p.life=0;puff(p.x,p.y,p.col);continue}

    if(p.team==='player'){
      for(const e of enemies.slice()){
        if(e.hp<=0||e.burrowed)continue;
        const ex=(lerp(e.fx,e.x,e.t)+e.size/2)*TS,ey=(lerp(e.fy,e.y,e.t)+e.size/2)*TS;
        if(Math.hypot(p.x-ex,p.y-ey)<(e.size*8+4)){
          const isMag=p.kind==='fire'||p.kind==='ice';
          const effDef=Math.round(e.d.def*(1-(p.armorPierce||0)));
          const dmg=Math.max(1,Math.round(p.dmg*(0.9+Math.random()*0.2)-effDef));
          damageEnemy(e,dmg,p.col,isMag);
          sfx(isMag?'hit':'hit');puff(p.x,p.y,p.col);
          p.life=0;break;
        }
      }
    }else{
      if(Math.hypot(p.x-(ppx+8),p.y-(ppy+8))<9){hurt(incoming(p.dmg));p.life=0}
    }
  }
  projs=projs.filter(p=>p.life>0);

  // LIFE 回復 (フィールドで静止時)
  const mh=maxHP();
  if(G.map==='world'&&!P.moving&&now-P.lastAct>700&&now-P.lastHurt>1000&&G.hp<mh){
    regenAcc+=dt;
    if(regenAcc>=220){regenAcc=0;G.hp=Math.min(mh,G.hp+Math.max(1,Math.round(mh/40)))}
  }else regenAcc=0;
  if(G.hp>mh)G.hp=mh;

  // MP 自然回復
  const mmp=maxMP();
  if(G.mp<mmp){
    mpAcc+=dt;
    const iv=(G.map==='world'?750:1400)*(G.items.magic_ring?0.5:1);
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
  ctx.fillStyle='rgba(255,240,160,0.65)';
  ctx.fillRect(px-1,py-1,2,2);
}

function render(){
  ctx.fillStyle='#000';ctx.fillRect(0,0,VW,VH);
  if(!G){drawTitleBg();return}
  const m=MAPS[G.map],ox=cur.sx*SW,oy=cur.sy*SH,frame=Math.floor(now/500)%2;
  ctx.save();
  if(shake>0)ctx.translate((Math.random()*4-2)|0,(Math.random()*4-2)|0);

  for(let ly=0;ly<SH;ly++)for(let lx=0;lx<SW;lx++){
    const x=ox+lx,y=oy+ly,t=getT(m,x,y);
    if(t===T.CHEST){
      const c=CHESTS.find(c=>c.map===G.map&&c.x===x&&c.y===y);
      ctx.drawImage(tileImg(c?c.base:T.GRASS,frame),lx*TS,ly*TS);
      ctx.drawImage(IMG.chest,lx*TS,ly*TS);
    }else if(t===T.BEE_TREE){
      const wob=(Math.floor(now/240+x+y)%9===0)?1:0;
      ctx.drawImage(tileImg(T.GRASS,frame),lx*TS,ly*TS);
      ctx.drawImage(tileImg(T.BEE_TREE,frame),lx*TS+wob,ly*TS);
    }else{
      ctx.drawImage(tileImg(t,frame),lx*TS,ly*TS);
    }
  }

  // さりげない隠し宝箱のきらめき & SEARCH ハイライト
  for(const c of CHESTS){
    if(c.map!==G.map||G.flags.chests[c.id]||!inCurrentScreen(c.x,c.y))continue;
    if(c.hidden&&!G.flags.revealed[c.id]){
      const sx=(c.x-ox)*TS+8,sy=(c.y-oy)*TS+8;
      if(searchTimer>0||Math.floor(now/350)%6===0){
        ctx.fillStyle=searchTimer>0?'#fde047':'rgba(253,224,71,0.55)';
        ctx.fillRect(sx-1,sy-2,2,5);ctx.fillRect(sx-2,sy-1,5,2);
      }
    }
  }
  if(searchTimer>0){
    const pulse=0.45+0.4*Math.sin(now/100);
    ctx.strokeStyle=`rgba(253,224,71,${pulse})`;ctx.lineWidth=1;
    for(const dt of DEAD_TREES)if(dt.map===G.map&&!G.flags.burned[dt.id]&&inCurrentScreen(dt.x,dt.y))ctx.strokeRect((dt.x-ox)*TS+1,(dt.y-oy)*TS+1,14,14);
    for(const bt of BEE_TREES)if(bt.map===G.map&&inCurrentScreen(bt.x,bt.y))ctx.strokeRect((bt.x-ox)*TS+1,(bt.y-oy)*TS+1,14,14);
  }

  // 妖精
  for(const p of pickups){
    const bob=Math.sin(now/180+p.i)*2;
    ctx.fillStyle='rgba(255,154,213,0.25)';ctx.beginPath();ctx.arc((p.x-ox)*TS+8,(p.y-oy)*TS+8,8+Math.sin(now/120)*1.5,0,7);ctx.fill();
    drawSpr(IMG.fairy[Math.floor(now/220+p.i)%2],(p.x-ox)*TS,(p.y-oy)*TS-2+bob,0);
  }

  // キャラ (y順)
  const list=enemies.map(e=>({y:lerp(e.fy,e.y,e.t)+e.size-1,e}));
  list.push({y:lerp(P.fy,P.y,P.t),p:1});
  list.sort((a,b)=>a.y-b.y);

  for(const it of list){
    if(it.p){drawPlayer(ox,oy);continue}
    const e=it.e,ex=(lerp(e.fx,e.x,e.t)-ox)*TS,ey=(lerp(e.fy,e.y,e.t)-oy)*TS,im=IMG[e.type],w=e.size*TS;
    if(e.disguised){
      ctx.drawImage(tileImg(T.TREE,frame),Math.round(ex),Math.round(ey));
      if(searchTimer>0){ctx.strokeStyle='#fde047';ctx.strokeRect(ex+1,ey+1,14,14)}
      continue;
    }
    if(e.burrowed&&im.burrow){
      drawSpr(im.burrow,ex,ey,false);
      if(searchTimer>0){ctx.strokeStyle='#fde047';ctx.strokeRect(ex+2,ey+8,12,7)}
      continue;
    }
    let fi=im.f.length>1?(Math.floor(now/320+e.id)%2):0;
    if(e.d.blink)fi=e.closed?1:0;
    const bob=im.f.length>1?0:(Math.floor(now/300+e.id)%2);

    ctx.fillStyle='rgba(0,0,0,0.32)';ctx.beginPath();ctx.ellipse(ex+w/2,ey+w-2,w/2-2,2.5,0,0,7);ctx.fill();
    if(!e.d.immobile)drawFacingPip(ex+w/2,ey+w-2,e.dir,w/2-2);

    if(e.d.blink&&e.closed)ctx.globalAlpha=0.55;
    else if(e.d.ghost)ctx.globalAlpha=0.82;
    drawSpr(e.flash>0?im.w[fi]:im.f[fi],ex,ey-bob,e.face<0);
    ctx.globalAlpha=1;

    if(e.stun>0){
      const sx=ex+w/2+Math.cos(now/120)*4,sy=ey-2;
      ctx.fillStyle='#67e8f9';ctx.fillRect(sx-1,sy-1,2,2);
      ctx.fillStyle='#fde047';ctx.fillRect(ex+w/2-Math.cos(now/120)*4-1,sy-1,2,2);
    }
    if(e.hp<e.d.hp){
      const bw=e.size>1?28:14;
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
    }else{
      ctx.strokeStyle=f.col;ctx.globalAlpha=k;ctx.lineWidth=2;
      ctx.beginPath();ctx.arc(x,y,4+(1-k)*10,0,7);ctx.stroke();ctx.globalAlpha=1;
    }
  }

  // 橋への矢印
  if(G.flags.bridge&&screenKey()==='world:2,0'&&Math.floor(now/400)%2){
    const ax=19*TS,ay=6*TS;ctx.fillStyle='#ffe066';
    ctx.beginPath();ctx.moveTo(ax+14,ay+8);ctx.lineTo(ax+4,ay+1);ctx.lineTo(ax+4,ay+15);ctx.closePath();ctx.fill();
  }

  // 闇
  if(G.map==='dungeon'){const[px,py]=playerPix();drawDark(px-ox*TS+8,py-oy*TS+8)}

  // 弾
  for(const p of projs){
    const x=p.x-ox*TS,y=p.y-oy*TS;
    if(p.kind==='arrow'){
      ctx.strokeStyle='#fef3c7';ctx.lineWidth=1.5;
      ctx.beginPath();ctx.moveTo(x-p.vx*16,y-p.vy*16);ctx.lineTo(x+p.vx*12,y+p.vy*12);ctx.stroke();
      ctx.fillStyle='#facc15';ctx.fillRect(x-1,y-1,2,2);
    }else{
      ctx.fillStyle=p.col;ctx.globalAlpha=0.35;ctx.beginPath();ctx.arc(x,y,p.r+3,0,7);ctx.fill();
      ctx.globalAlpha=1;ctx.beginPath();ctx.arc(x,y,p.r,0,7);ctx.fill();
      ctx.fillStyle='#fff';ctx.fillRect(x-1,y-1,2,2);
    }
  }
  ctx.restore();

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
  const drawShield=()=>{o(0,7,5,6,'#141824');o(1,13,3,1,'#141824');o(1,8,3,4,'#2563eb');o(2,12,1,1,'#2563eb');o(1,8,1,3,'#93c5fd');o(2,9,1,2,'#facc15')};
  const drawSword=()=>{
    const flame=G.items.flame_sword;
    o(13,0,2,9,'#141824');
    o(14,1,1,7,flame?'#f97316':'#cbd5e1');
    o(13,1,1,7,flame?'#fde047':'#ffffff');
    o(11,8,5,2,'#141824');o(12,8,3,1,'#facc15');
    o(13,9,2,3,'#78350f');o(13,11,2,1,'#facc15');
  };
  if(G.items.shield&&P.dir!=='up')drawShield();
  drawSpr(IMG.player[set][anim],px,py,flip);
  if(G.items.sword||G.items.flame_sword)drawSword();
  if(G.items.shield&&P.dir==='up')drawShield();
}

function drawDark(px,py){
  const r=G.items.lamp?80:24;
  dctx.globalCompositeOperation='source-over';dctx.clearRect(0,0,VW,VH);dctx.fillStyle='rgba(0,0,0,0.96)';dctx.fillRect(0,0,VW,VH);
  dctx.globalCompositeOperation='destination-out';
  const g=dctx.createRadialGradient(px,py,r*0.35,px,py,r);g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(1,'rgba(0,0,0,0)');
  dctx.fillStyle=g;dctx.beginPath();dctx.arc(px,py,r,0,7);dctx.fill();
  ctx.drawImage(dark,0,0);
}

let titleMap=null;
function drawTitleBg(){
  if(!titleMap){const sv=G;G=newState();titleMap=buildWorld();G=sv}
  const frame=Math.floor(now/500)%2,off=(now/120)%(SW*3),ox=Math.floor(off),sub=(off-ox)*TS;
  for(let ly=0;ly<SH;ly++)for(let lx=0;lx<=SW;lx++){
    const t=getT(titleMap,(20+ox+lx)%80,24+ly);
    ctx.drawImage(tileImg(t<0?T.GRASS:t,frame),lx*TS-sub,ly*TS);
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
  const md=$('mode');setTxt('mode',G.mode==='attack'?'ATTACK':'DEFEND');md.style.background=G.mode==='attack'?'#b91c1c':'#1d4ed8';
  const sp=currentSpell();
  const sEl=$('spell');
  if(sp){setTxt('spell',`${sp.n}(${sp.mp})`);sEl.style.color=sp.col}else{setTxt('spell','魔法なし');sEl.style.color='#666'}
  setTxt('loc',G.map==='world'?LOCNAME[screenKey()]||'':G.map==='dungeon'?'地下迷宮':'魔竜の城');
  const itemKeys=['sword','flame_sword','bow','shield','lamp','cross','ruby','bracer','magic_ring'];
  setHTML('items',itemKeys.map(k=>`<span class="chip ${G.items[k]?'on':''}" title="${ITEMS[k].d}">${ITEMS[k].n}</span>`).join('')+`<span class="chip ${G.med?'on':''}" title="${ITEMS.medicine.d}">メディスン×${G.med}</span>`);
  setHTML('fairies',G.fairies.map(f=>`<span style="color:${f?'#ff9ad5':'#444'}">✦</span>`).join(''));
}

function buildMinimap(){
  const m=MAPS[G.map],cols=m.w/SW,rows=m.h/SH,el=$('minimap');
  el.style.gridTemplateColumns=`repeat(${cols},14px)`;el.innerHTML='';
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
    const d=document.createElement('div'),k=`${G.map}:${x},${y}`;
    d.className='mm'+(x===cur.sx&&y===cur.sy?' c':G.visited[k]?' v':'')+(G.flags.bridge&&k==='world:3,0'?' d':'');
    if(G.flags.bridge&&k==='world:3,0')d.title='魔竜の島';
    el.appendChild(d);
  }
}

// ================= オーバーレイ =================
const ov=$('overlay');
function hideOverlay(){ov.style.display='none';$('frame').focus({preventScroll:true})}
function showOverlay(html){ov.innerHTML=html;ov.style.display='flex'}
const btnCls='gbtn ov-btn';

function showTitle(){
  state='title';
  showOverlay(`
    <div class="ov-title">VALHYDE</div>
    <div class="ov-sub">ヴァルハイド ～三人の妖精～</div>
    <p class="ov-story">魔竜ヴァルガの呪いにより、王女リーナは三人の妖精に姿を変えられ、地の果てに散らされた。<br>勇者よ、剣と魔法を手に妖精を探し出し、魔竜を討て!</p>
    <div class="ov-btns"><button id="oNew" class="${btnCls}">はじめから</button><button id="oCont" class="${btnCls}" ${getSave()?'':'disabled style="opacity:.4"'}>つづきから</button></div>
    <div class="ov-hint">移動: 矢印/WASD ・ 攻守: Space ・ 射撃: X ・ 魔法: C/V ・ ヒント: H</div>`);
  $('oNew').onclick=()=>{initAudio();startNew()};
  $('oCont').onclick=()=>{initAudio();load()};
}
function showGameOver(){
  showOverlay(`<div class="ov-over">GAME OVER</div>
    <div class="ov-hint" style="color:#ccc">勇者は力尽きた…</div>
    <div class="ov-btns"><button id="oLoad" class="${btnCls}" ${getSave()?'':'disabled style="opacity:.4"'}>ロード</button><button id="oNew" class="${btnCls}">はじめから</button></div>`);
  $('oNew').onclick=()=>startNew();$('oLoad').onclick=()=>load();
}
function showWin(){
  const s=Math.floor(G.time/1000),t=`${Math.floor(s/60)}分${String(s%60).padStart(2,'0')}秒`;
  showOverlay(`<div class="ov-win">CONGRATULATIONS</div>
    <p class="ov-text">魔竜ヴァルガは倒れた。<br>三人の妖精はひとつの光となり、王女リーナが姿を現した。<br>フェアリーランドに平和が戻った──</p>
    <div class="ov-stat">LV ${G.lv} ・ 倒した敵 ${G.kills} ・ プレイ時間 ${t}</div>
    <div class="ov-btns"><button id="oNew" class="${btnCls}">もう一度遊ぶ</button></div>`);
  $('oNew').onclick=()=>startNew();
}

// ================= メインループ =================
let last=performance.now();
function loop(ts){
  const dt=Math.min(50,ts-last);last=ts;now=ts;
  if(G&&(state==='play'||state==='over'||state==='win')){
    if(state==='play')update(dt);
    for(const f of fx)f.life-=dt;fx=fx.filter(f=>f.life>0);
    if(fade>0&&state!=='play')fade-=dt/220;
  }
  render();hud();
  requestAnimationFrame(loop);
}
buildImages();showTitle();requestAnimationFrame(loop);
