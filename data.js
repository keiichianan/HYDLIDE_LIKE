// ================= 定数・ゲームデータ (Phase 4) =================
const T={
  GRASS:0,TREE:1,WATER:2,ROCK:3,SAND:4,BRIDGE:5,WALL:6,FLOOR:7,
  CAVE:8,GRAVE:9,FLOWER:10,CHEST:11,DOOR:12,STAIRS:13,HOUSE:14,CACTUS:15,
  DEAD_TREE:16,BEE_TREE:17,LOCKED_CHEST:18,SWAMP:19,CHURCH_DOOR:20,TOWER_DOOR:21,ROOF:22,SIGN:23,
  SWITCH_OFF:24,SWITCH_ON:25,MIRROR_A:26,MIRROR_B:27,FACE_ROCK:28,CLOUD:29,SKY_FLOOR:30,ELEVATOR:31,
  LAKEBED:32,SPRING:33
};
const PASS=new Set([T.GRASS,T.SAND,T.SWAMP,T.BRIDGE,T.FLOOR,T.CAVE,T.FLOWER,T.CHEST,T.DOOR,T.CHURCH_DOOR,T.STAIRS,T.SKY_FLOOR,T.ELEVATOR,T.LAKEBED]);
function isPassable(t){
  if(t===T.MIRROR_A)return Boolean(typeof G!=='undefined'&&G&&G.flags&&G.flags.labyrinthFlip);
  if(t===T.MIRROR_B)return !Boolean(typeof G!=='undefined'&&G&&G.flags&&G.flags.labyrinthFlip);
  return PASS.has(t);
}
const SW=20,SH=12,TS=16,MOVE_MS=130,MAXLV=15,VW=SW*TS,VH=SH*TS;
const DIRS=[[0,-1],[0,1],[-1,0],[1,0]];
const DIR_NAMES=['up','down','left','right'];
const DIRV={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
const OPP={up:'down',down:'up',left:'right',right:'left'};

function mulberry32(a){
  return function(){
    a|=0;a=a+0x6D2B79F5|0;
    let t=Math.imul(a^a>>>15,1|a);
    t=t+Math.imul(t^t>>>7,61|t)^t;
    return((t^t>>>14)>>>0)/4294967296;
  };
}

const ITEMS={
  sword:{n:'勇者の剣',d:'攻撃力+6'},
  steel_sword:{n:'鋼の剣',d:'攻撃力+9'},
  light_sword:{n:'光の剣',d:'攻撃力+11・Xで光のビーム発射 (全敵に有効)'},
  iron_shield:{n:'鉄の盾',d:'防御力+3'},
  shield:{n:'正義の盾',d:'防御力+6'},
  sun_amulet:{n:'太陽の護符',d:'防御力+2・敵の魔法/炎ダメージ20%軽減'},
  sky_armor:{n:'天空の鎧',d:'防御力+5・ブレスと魔法ダメージ35%軽減!'},
  dragon_ring:{n:'竜の護り石',d:'最大LIFE+35・攻撃力+3・全ダメージ15%軽減!'},
  hero_crown:{n:'王者の冠',d:'攻撃力+5・防御力+3・最大MP+10!'},
  warrior_stone:{n:'戦士の石',d:'攻撃・ビームの連射速度UP!'},
  lamp:{n:'永遠のランプ',d:'暗い洞窟や地下道を照らす'},
  cross:{n:'十字架',d:'ヴァンパイアに効く'},
  ruby:{n:'ルビー',d:'最大LIFE+25'},
  bracer:{n:'力の腕輪',d:'攻撃力+4'},
  magic_ring:{n:'魔力の指輪',d:'最大MP+16・MP回復2倍'},
  sky_key:{n:'天空の鍵',d:'天空の塔の古の封印を解く鍵'},
  tome_flash:{n:'雷光の書',d:'LV10以上で貫通魔法「LIGHTNING」を解放'},
  key:{n:'魔法の鍵',d:'施錠宝箱を開ける (消耗品)'},
  medicine:{n:'薬',d:'倒れた時に1度全回復で復活 (最大1個)'},
  gem_blue:{n:'青い宝石',d:'3つの宝石の1つ (魔竜の結界を破る)'},
  gem_yellow:{n:'黄色い宝石',d:'3つの宝石の1つ (魔竜の結界を破る)'},
  gem_red:{n:'赤い宝石',d:'3つの宝石の1つ (魔竜の結界を破る)'},
};

const SHOP_ITEMS=[
  {id:'sword',         price:90,  once:1, d:'攻撃力+6 (ウィスプの洞窟でも入手可)'},
  {id:'iron_shield',   price:120, once:1, d:'防御力+3 (序盤〜中盤の心強い盾)'},
  {id:'steel_sword',   price:340, once:1, d:'攻撃力+9 (村限定の名剣!)'},
  {id:'warrior_stone', price:420, once:1, d:'攻撃・ビームの連射速度が大幅アップ!'},
  {id:'key',           price:150, once:0, max:5, d:'施錠宝箱を開ける鍵 (墓地などで使用)'},
  {id:'medicine',      price:240, once:0, max:1, d:'倒れても1度全回復で復活 (最大1個)'},
];

const SPELLS=[
  {id:'fire',     n:'FIRE',     lv:3,  mp:8,  col:'#fb923c', d:'前方へ火球。枯れ木を燃やす (炎を吐く敵・ゴーレムには無効)'},
  {id:'search',   n:'SEARCH',   lv:4,  mp:6,  col:'#fde047', d:'6秒間、隠し宝箱・本物の宝箱・枯れ木・人面岩・潜伏敵を光らせる'},
  {id:'ice',      n:'ICE',      lv:5,  mp:10, col:'#7dd3fc', d:'氷弾。命中した敵を少し凍結させる (ゴーレムには凍結のみ)'},
  {id:'ghost',    n:'GHOST',    lv:7,  mp:12, col:'#e0f2fe', d:'最も近い敵を自動追尾する幽霊を放つ (壁通過・ボスには無効)'},
  {id:'turn',     n:'TURN',     lv:8,  mp:8,  col:'#67e8f9', d:'周囲の敵を反転・ひるませ背後を取りやすくする (大型ボスには無効)'},
  {id:'lightning',n:'LIGHTNING',lv:10, mp:12, req:'tome_flash', col:'#fef08a', d:'唱えた瞬間に届く敵貫通のイナズマ (枯れ木も焼く・壁で止まる・要:雷光の書・LV10)'},
];

const ET={
  slime:{n:'スライム',hp:6,atk:3,def:0,exp:3,gold:6,lv:1,spd:700,chase:.25,spr:'slime',pal:{o:'#0d3b18',d:'#1b8732',g:'#4ade80',l:'#bbf7d0',w:'#ffffff',e:'#09111a'}},
  bslime:{n:'ブルースライム',hp:12,atk:5,def:1,exp:6,gold:12,lv:2,spd:600,chase:.35,spr:'slime',pal:{o:'#0c234d',d:'#1d55b8',g:'#3b9eff',l:'#bae6fd',w:'#ffffff',e:'#09111a'}},
  bat:{n:'スタージ',hp:10,atk:6,def:0,exp:8,gold:12,lv:2,spd:460,chase:.55,spr:'bat',pal:{o:'#120c1c',p:'#6b21a8',P:'#3b0764',r:'#ef4444',k:'#09090b',w:'#ffffff'},ghost:1},
  wasp:{n:'ワスプ',hp:11,atk:7,def:0,exp:9,gold:14,lv:2,spd:240,chase:.75,spr:'wasp',pal:{o:'#1c1917',w:'#f0f9ff',c:'#bae6fd',r:'#dc2626',y:'#facc15',k:'#18181b'}},
  roper:{n:'ローパー',hp:20,atk:7,def:2,exp:11,gold:18,lv:3,spd:800,chase:.3,spr:'roper',pal:{o:'#381005',d:'#9a2c0a',r:'#ea580c',l:'#fdba74',y:'#fef08a',k:'#1c0904'}},
  hyper:{n:'ハイパー',hp:16,atk:8,def:1,exp:13,gold:20,lv:3,spd:300,chase:.45,spr:'hyper',pal:{o:'#1c1917',w:'#f0f9ff',c:'#7dd3fc',y:'#facc15',d:'#ca8a04',k:'#1e1b18',r:'#ef4444'}},
  mantrap:{n:'食人樹',hp:24,atk:9,def:2,exp:18,gold:24,lv:4,spd:1200,chase:0,spr:'mantrap',pal:{o:'#12210e',r:'#dc2626',l:'#f87171',w:'#fef9c3',k:'#290909',g:'#22c55e',d:'#15803d'},immobile:1,shooter:'leaf'},
  treant:{n:'トレント',hp:38,atk:12,def:3,exp:24,gold:32,lv:4,spd:820,chase:.55,spr:'treant',pal:{o:'#132210',l:'#4ade80',g:'#1f7a28',d:'#14501a',y:'#facc15',k:'#1c0904',b:'#7c4a21'},mimic:1},
  fairy_treant:{n:'古のトレント',hp:75,atk:16,def:5,exp:65,gold:80,lv:7,spd:660,chase:.65,spr:'treant',pal:{o:'#132210',l:'#fde047',g:'#1f7a28',d:'#14501a',y:'#ff9ad5',k:'#1c0904',b:'#7c4a21'},mimic:1},
  kobold:{n:'コボルド',hp:30,atk:11,def:3,exp:20,gold:28,lv:5,spd:480,chase:.6,spr:'kobold',pal:{o:'#24140a',b:'#b46b24',l:'#e09f52',d:'#6b3b10',r:'#dc2626',w:'#f8fafc',g:'#94a3b8'}},
  eel:{n:'イール',hp:26,atk:12,def:3,exp:24,gold:34,lv:5,spd:520,chase:.5,spr:'eel',pal:{o:'#082f36',e:'#14b8a6',l:'#5eead4',d:'#0f766e',y:'#fde047',f:'#fb7185',w:'#e0f2fe'},water:1},
  ghoul:{n:'グール',hp:34,atk:13,def:2,exp:28,gold:36,lv:5,spd:600,chase:.65,spr:'ghoul',pal:{o:'#14151c',l:'#d6d3d1',s:'#9ca3af',d:'#52525b',r:'#ef4444',k:'#09090b',b:'#57534e',B:'#3f3f46',m:'#785432'},burrow:1},
  zombie:{n:'ゾンビ',hp:42,atk:14,def:4,exp:30,gold:40,lv:6,spd:740,chase:.7,spr:'zombie',pal:{o:'#131711',g:'#84cc16',l:'#d9f99d',d:'#4d7c0f',p:'#7c56b3',P:'#472c70',r:'#ef4444',k:'#111111'}},
  wisp:{n:'ウィスプ',hp:38,atk:15,def:3,exp:36,gold:46,lv:6,spd:560,chase:.75,spr:'wisp',pal:{b:'#2563eb',c:'#67e8f9',w:'#ffffff',e:'#1e1b4b'},ghost:1},
  ghost:{n:'ゴースト',hp:44,atk:16,def:3,exp:44,gold:56,lv:7,spd:540,chase:.68,spr:'ghost',pal:{o:'#1e293b',w:'#f8fafc',l:'#e0f2fe',c:'#7dd3fc',k:'#0f172a'},ghost:1},
  gold_armor:{n:'ゴールドアーマー',hp:54,atk:17,def:6,exp:46,gold:75,lv:7,spd:560,chase:.65,spr:'gold_armor',pal:{o:'#1c1406',y:'#facc15',Y:'#ca8a04',w:'#fef9c3',k:'#18181b',r:'#ef4444',K:'#713f12'}},
  lady_armor:{n:'レディアーマー',hp:48,atk:16,def:5,exp:44,gold:70,lv:7,spd:460,chase:.7,spr:'lady_armor',pal:{o:'#18141f',h:'#e2e8f0',H:'#94a3b8',w:'#ffffff',r:'#e11d48',a:'#fda4af',s:'#f5c694',S:'#c98f5c',e:'#1e293b'}},
  darkeye:{n:'ダークアイ',hp:46,atk:17,def:5,exp:44,gold:55,lv:7,spd:560,chase:.6,spr:'darkeye',pal:{o:'#140a24',p:'#6d28d9',l:'#a78bfa',d:'#3b0764',w:'#f8fafc',r:'#ef4444',k:'#09090b'},blink:1},
  skeleton:{n:'スケルトン',hp:52,atk:17,def:6,exp:42,gold:52,lv:7,spd:450,chase:.7,spr:'skeleton',pal:{o:'#141418',w:'#f5f5f4',g:'#a8a29e',k:'#09090b',r:'#ef4444',s:'#e2e8f0',b:'#64748b',y:'#eab308'}},
  scorpion:{n:'スコーピオン',hp:56,atk:20,def:6,exp:58,gold:78,lv:8,spd:290,chase:.75,spr:'scorpion',pal:{o:'#240d06',r:'#b45309',y:'#facc15',k:'#111111'}},
  hslime:{n:'ヘビースライム',hp:8,atk:17,def:18,exp:105,gold:160,lv:8,spd:210,chase:0,spr:'hslime',pal:{o:'#18181b',l:'#f8fafc',s:'#94a3b8',d:'#475569',w:'#ffffff',e:'#dc2626'},heavy:1,immuneMagic:1,immuneTurn:1,flee:1},
  golem:{n:'ゴーレム',hp:74,atk:22,def:15,exp:76,gold:100,lv:9,spd:740,chase:.6,spr:'golem',pal:{o:'#18181b',l:'#a8a29e',s:'#78716c',d:'#44403c',y:'#facc15'},immuneFire:1,noIceDmg:1},
  other:{n:'アザー',hp:56,atk:20,def:6,exp:68,gold:90,lv:9,spd:1200,chase:0,spr:'other',pal:{o:'#1c0a0a',r:'#b91c1c',l:'#ef4444',d:'#7f1d1d',k:'#09090b',y:'#facc15',f:'#f97316',w:'#fef9c3'},immobile:1,shooter:'fire',immuneFire:1},
  knight:{n:'ダークナイト',hp:78,atk:22,def:10,exp:68,gold:95,lv:9,spd:500,chase:.72,spr:'knight',pal:{o:'#09090e',a:'#52525b',l:'#d4d4d8',d:'#27272a',r:'#ef4444',R:'#991b1b',y:'#facc15'}},
  sky_knight:{n:'スカイナイト',hp:94,atk:25,def:11,exp:95,gold:135,lv:11,spd:430,chase:.72,spr:'sky_knight',pal:{o:'#0f172a',w:'#f8fafc',c:'#bae6fd',b:'#38bdf8',B:'#0369a1',y:'#facc15',k:'#1e293b'}},
  vampire:{n:'ヴァンパイア',hp:150,atk:19,def:7,exp:140,gold:200,lv:7,spd:440,chase:.8,spr:'vampire',pal:{o:'#0b0912',k:'#27273b',d:'#141422',s:'#e5e7eb',S:'#9ca3af',r:'#dc2626',R:'#7f1d1d',w:'#ffffff',y:'#facc15'},boss:1},
  wizard:{n:'ウィザード',hp:180,atk:21,def:8,exp:190,gold:260,lv:9,spd:560,chase:.45,spr:'wizard',pal:{o:'#140a24',p:'#7c3aed',l:'#c4b5fd',d:'#4c1d95',y:'#fde047',c:'#38bdf8',w:'#ffffff',k:'#090514',b:'#92400e'},boss:1},
  mad_dragon:{n:'三つ首マッドドラゴン',hp:440,atk:28,def:10,exp:360,gold:500,lv:12,spd:780,chase:.4,spr:'mad_body',pal:{o:'#0a1f10',g:'#16a34a',l:'#4ade80',d:'#14532d',G:'#15803d',m:'#052e16',y:'#fde047',Y:'#ca8a04',w:'#fef9c3'},boss:1,size:2,multiHead:1,immuneTurn:1,immuneFire:1},
  kraken:{n:'海魔クラーケン',hp:560,atk:32,def:12,exp:420,gold:800,lv:13,spd:540,chase:.68,spr:'kraken',pal:{o:'#120a24',d:'#312e81',p:'#4f46e5',l:'#818cf8',c:'#38bdf8',y:'#facc15',r:'#ef4444',k:'#09090b',w:'#f8fafc'},boss:1,size:2,immuneTurn:1,weakLightning:1},
  dragon:{n:'魔竜ヴァルガ',hp:1050,atk:44,def:18,exp:0,gold:0,lv:14,spd:500,chase:.72,spr:'dragon',pal:{o:'#1a0606',r:'#dc2626',l:'#f87171',d:'#7f1d1d',m:'#450a0a',M:'#991b1b',y:'#facc15',Y:'#ca8a04',w:'#fef3c7',g:'#d6d3d1',f:'#fb923c'},boss:1,size:2,immuneTurn:1,immuneFire:1},
};

const ENEMY_NOTES={
  slime:'草原の魔物。LV5以上で倒すと怒ってローパーに変身することも',
  bslime:'少し硬い青いスライム。背後攻撃の練習に最適',
  bat:'廃教会や森を飛び回る吸血コウモリ。壁を越えて迫る',
  wasp:'揺れる蜂の木から飛び出す超高速の毒蜂',
  roper:'森の赤い触手魔物。全滅させると1人目の妖精が現れる',
  hyper:'素早く飛び回る甲虫。タイミングよく迎撃しよう',
  mantrap:'動かず葉弾を放つ食人樹。近づいて一気に叩こう',
  treant:'木に擬態する動く大木。近づくかSEARCHで正体が判明',
  fairy_treant:'砂漠の遺跡で2人目の妖精を匿う黄金の古木',
  kobold:'槍を持つ犬頭戦士。正面戦より側面・背後から突こう',
  eel:'湖や川に棲む水棲魔物。陸からは魔法で狙える',
  ghoul:'墓地や湿地で地中に潜伏と出現を繰り返す屍鬼',
  zombie:'鈍重だがタフな不死者。背後から1.5倍を狙おう',
  wisp:'洞窟の壁をすり抜ける蒼い鬼火。魔法が有効',
  ghost:'表裏迷宮や偽宝箱に潜む亡霊。壁をすり抜けて追う',
  gold_armor:'地下道の黄金騎士。3体連続撃破で青い宝石が出現!',
  lady_armor:'地下道の白銀女騎士。3体連続撃破で正義の盾が出現!',
  darkeye:'目を閉じている間は物理無効。開いた瞬間か魔法で叩け',
  skeleton:'高い機動力を持つ骸骨剣士。背後を取れば安全',
  scorpion:'砂漠の高速猛毒サソリ。DEFENDで受けつつ反撃せよ',
  hslime:'魔法・ビーム無効の超硬銀スライム。素早く逃げ回り画面外へ消える。止まったらライトニングに注意!',
  golem:'不燃・無生物の石巨人。FIRE無効、ICEは凍結のみ有効',
  other:'定位置から炎弾を放つ召喚師。炎攻撃は無効',
  knight:'魔竜に仕える黒騎士。玉座の間では増援が絶えない',
  sky_knight:'雲の浮島を守る蒼翼の聖騎士。素早く手強い',
  vampire:'【ボス】廃教会の主。十字架がないと一切ダメージが通らない',
  wizard:'【ボス】南の海岸の魔導士。呪文をDEFENDで3回受けると障壁崩壊',
  mad_dragon:'【ボス】雲の浮島の三つ首竜。伸びる3本の首を1本ずつ砕け!(炎無効)',
  kraken:'【ボス】東の孤島の海魔。水棲ゆえLIGHTNINGが1.6倍の特効!',
  dragon:'【ラスボス】魔竜ヴァルガ。3宝石で結界解除。炎無効・激怒後は苛烈!',
};

const SPAWN={
  'world:0,0':[['slime',2],['mantrap',2],['ghoul',1]],
  'world:1,0':[['kobold',2],['hslime',1]],
  'world:2,0':[['kobold',2],['hyper',2]],
  'world:3,0':[['kobold',2],['hyper',2],['treant',1]],
  'world:4,0':[['knight',3]],
  'world:0,1':[['roper',4],['treant',1]],
  'world:1,1':[['slime',3],['bslime',2]],
  'world:2,1':[['eel',3],['bslime',2]],
  'world:3,1':[['kobold',2],['mantrap',2]],
  'world:4,1':[['knight',1]],
  'world:0,2':[['zombie',2],['ghoul',2]],
  'world:1,2':[['slime',4]],
  'world:2,2':[],
  'world:3,2':[['slime',2],['bslime',3]],
  'world:4,2':[['bslime',2],['bat',2]],
  'world:0,3':[['scorpion',2],['hyper',2]],
  'world:1,3':[['hyper',2],['kobold',2]],
  'world:2,3':[['bslime',2],['kobold',2],['mantrap',1]],
  'world:3,3':[['kobold',2],['hyper',2]],
  'world:4,3':[['kobold',2],['knight',2]],
  'world:0,4':[['scorpion',3]],
  'world:1,4':[['scorpion',2],['hslime',1]],
  'world:2,4':[['eel',2],['skeleton',2]],
  'world:3,4':[['ghoul',2],['zombie',2],['wisp',1]],
  'world:4,4':[['knight',2],['scorpion',2]],
  'church:0,0':[['bat',4],['skeleton',1]],
  'church:1,0':[['bat',2]],
  'wisp_cave:0,0':[['wisp',2],['skeleton',2]],
  'wisp_cave:1,0':[['wisp',2],['darkeye',2]],
  'tunnel:0,0':[['gold_armor',2],['lady_armor',2]],
  'tunnel:1,0':[['gold_armor',2],['lady_armor',2]],
  'tunnel:0,1':[['gold_armor',2],['lady_armor',2]],
  'tunnel:1,1':[['gold_armor',2],['lady_armor',2]],
  'labyrinth:0,0':[['ghost',2]],
  'labyrinth:1,0':[['ghost',2],['golem',1]],
  'labyrinth:0,1':[['ghost',2],['golem',2]],
  'labyrinth:1,1':[['golem',2],['darkeye',2]],
  'tower:0,0':[['golem',2],['skeleton',2]],
  'tower:1,0':[['other',2],['darkeye',2]],
  'tower:2,0':[['golem',2],['knight',2]],
  'sky:0,0':[['sky_knight',3],['other',1]],
  'sky:1,0':[],
  'castle:0,0':[['knight',2]],
  'castle:0,1':[['knight',2],['other',1]],
  'castle:1,1':[],
  'castle:1,0':[['golem',2],['knight',1]],
};

const LOCNAME={
  'world:0,0':'暗い森','world:1,0':'北の岩山','world:2,0':'天空の塔前','world:3,0':'北の平原','world:4,0':'魔竜の島',
  'world:0,1':'ローパーの森','world:1,1':'北の草原','world:2,1':'妖精の湖','world:3,1':'東の川岸','world:4,1':'東の孤島',
  'world:0,2':'古い墓地','world:1,2':'始まりの草原','world:2,2':'始まりの村','world:3,2':'東の草原','world:4,2':'廃教会前',
  'world:0,3':'西の砂漠','world:1,3':'岩の丘(西)','world:2,3':'南の草原','world:3,3':'地下道入口','world:4,3':'南の山脈',
  'world:0,4':'砂漠の遺跡','world:1,4':'大砂漠','world:2,4':'南の海岸','world:3,4':'湿地帯','world:4,4':'隠し宝の崖',
};

const MAP_TITLE={
  church:'ヴァンパイアの廃教会',
  wisp_cave:'ウィスプの洞窟',
  tunnel:'砂漠への地下連絡道',
  labyrinth:'幻の表裏迷宮',
  tower:'天空の塔',
  sky:'雲の浮島',
  castle:'魔竜の城',
};
