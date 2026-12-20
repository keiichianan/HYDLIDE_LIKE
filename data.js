// ================= 定数・ゲームデータ =================
const T={
  GRASS:0,TREE:1,WATER:2,ROCK:3,SAND:4,BRIDGE:5,WALL:6,FLOOR:7,
  CAVE:8,GRAVE:9,FLOWER:10,CHEST:11,DOOR:12,STAIRS:13,HOUSE:14,CACTUS:15,
  DEAD_TREE:16,BEE_TREE:17
};
const PASS=new Set([T.GRASS,T.SAND,T.BRIDGE,T.FLOOR,T.CAVE,T.FLOWER,T.CHEST,T.DOOR,T.STAIRS]);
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
  sword:{n:'剣',d:'攻撃力+6'},
  flame_sword:{n:'炎の剣',d:'攻撃力+11・Xで炎弾発射'},
  bow:{n:'狩人の弓',d:'Xキーで矢を放つ'},
  shield:{n:'盾',d:'防御力+4'},
  lamp:{n:'ランプ',d:'地下迷宮を照らす'},
  cross:{n:'十字架',d:'不死の魔物に効く'},
  ruby:{n:'ルビー',d:'最大LIFE+20'},
  bracer:{n:'力の腕輪',d:'攻撃力+3'},
  magic_ring:{n:'魔力の指輪',d:'最大MP+16・MP回復2倍'},
  medicine:{n:'メディスン',d:'倒れた時に1度復活'},
};

const SPELLS=[
  {id:'turn',  n:'TURN',  lv:2, mp:6,  col:'#67e8f9', d:'周囲の敵を反転・短時間ひるませ背後を取りやすくする'},
  {id:'fire',  n:'FIRE',  lv:3, mp:8,  col:'#fb923c', d:'前方へ火球。敵に高ダメージ＆枯れ木を燃やす'},
  {id:'search',n:'SEARCH',lv:4, mp:6,  col:'#fde047', d:'6秒間、隠し宝箱・枯れ木・蜂の木・潜伏敵を光らせる'},
  {id:'ice',   n:'ICE',   lv:5, mp:10, col:'#7dd3fc', d:'壁貫通の氷弾。防御が硬い敵にもダメージが通る'},
  {id:'flash', n:'FLASH', lv:8, mp:18, col:'#fef08a', d:'画面内の全敵に雷光ダメージ（ボスは軽減）'},
];

const ET={
  slime:{n:'スライム',hp:6,atk:3,def:0,exp:3,gold:4,lv:1,spd:700,chase:.25,spr:'slime',pal:{o:'#0d3b18',d:'#1b8732',g:'#4ade80',l:'#bbf7d0',w:'#ffffff',e:'#09111a'}},
  bslime:{n:'ブルースライム',hp:12,atk:5,def:1,exp:6,gold:8,lv:2,spd:600,chase:.35,spr:'slime',pal:{o:'#0c234d',d:'#1d55b8',g:'#3b9eff',l:'#bae6fd',w:'#ffffff',e:'#09111a'}},
  wasp:{n:'ワスプ',hp:10,atk:7,def:0,exp:9,gold:10,lv:2,spd:240,chase:.75,spr:'wasp',pal:{o:'#1c1917',w:'#f0f9ff',c:'#bae6fd',r:'#dc2626',y:'#facc15',k:'#18181b'}},
  roper:{n:'ローパー',hp:20,atk:7,def:2,exp:11,gold:14,lv:3,spd:800,chase:.3,spr:'roper',pal:{o:'#381005',d:'#9a2c0a',r:'#ea580c',l:'#fdba74',y:'#fef08a',k:'#1c0904'}},
  hyper:{n:'ハイパー',hp:15,atk:8,def:1,exp:13,gold:15,lv:3,spd:300,chase:.45,spr:'hyper',pal:{o:'#1c1917',w:'#f0f9ff',c:'#7dd3fc',y:'#facc15',d:'#ca8a04',k:'#1e1b18',r:'#ef4444'}},
  mantrap:{n:'食人樹',hp:24,atk:9,def:2,exp:18,gold:18,lv:4,spd:1200,chase:0,spr:'mantrap',pal:{o:'#12210e',r:'#dc2626',l:'#f87171',w:'#fef9c3',k:'#290909',g:'#22c55e',d:'#15803d'},immobile:1,shooter:'leaf'},
  treant:{n:'トレント',hp:34,atk:11,def:3,exp:22,gold:24,lv:4,spd:850,chase:.55,spr:'treant',pal:{o:'#132210',l:'#4ade80',g:'#1f7a28',d:'#14501a',y:'#facc15',k:'#1c0904',b:'#7c4a21'},mimic:1},
  kobold:{n:'コボルド',hp:30,atk:11,def:3,exp:20,gold:22,lv:5,spd:480,chase:.6,spr:'kobold',pal:{o:'#24140a',b:'#b46b24',l:'#e09f52',d:'#6b3b10',r:'#dc2626',w:'#f8fafc',g:'#94a3b8'}},
  eel:{n:'イール',hp:26,atk:12,def:3,exp:24,gold:26,lv:5,spd:520,chase:.5,spr:'eel',pal:{o:'#082f36',e:'#14b8a6',l:'#5eead4',d:'#0f766e',y:'#fde047',f:'#fb7185',w:'#e0f2fe'},water:1},
  ghoul:{n:'グール',hp:32,atk:12,def:2,exp:26,gold:28,lv:5,spd:620,chase:.65,spr:'ghoul',pal:{o:'#14151c',l:'#d6d3d1',s:'#9ca3af',d:'#52525b',r:'#ef4444',k:'#09090b',b:'#57534e',B:'#3f3f46',m:'#785432'},burrow:1},
  zombie:{n:'ゾンビ',hp:40,atk:13,def:4,exp:28,gold:30,lv:6,spd:750,chase:.7,spr:'zombie',pal:{o:'#131711',g:'#84cc16',l:'#d9f99d',d:'#4d7c0f',p:'#7c56b3',P:'#472c70',r:'#ef4444',k:'#111111'}},
  wisp:{n:'ウィスプ',hp:36,atk:15,def:3,exp:36,gold:38,lv:6,spd:560,chase:.75,spr:'wisp',pal:{b:'#2563eb',c:'#67e8f9',w:'#ffffff',e:'#1e1b4b'},ghost:1},
  darkeye:{n:'ダークアイ',hp:44,atk:16,def:5,exp:42,gold:44,lv:7,spd:580,chase:.6,spr:'darkeye',pal:{o:'#140a24',p:'#6d28d9',l:'#a78bfa',d:'#3b0764',w:'#f8fafc',r:'#ef4444',k:'#09090b'},blink:1},
  skeleton:{n:'スケルトン',hp:50,atk:16,def:6,exp:38,gold:40,lv:7,spd:450,chase:.7,spr:'skeleton',pal:{o:'#141418',w:'#f5f5f4',g:'#a8a29e',k:'#09090b',r:'#ef4444',s:'#e2e8f0',b:'#64748b',y:'#eab308'}},
  hslime:{n:'ヘビースライム',hp:8,atk:16,def:18,exp:95,gold:120,lv:8,spd:520,chase:.2,spr:'hslime',pal:{o:'#18181b',l:'#f8fafc',s:'#94a3b8',d:'#475569',w:'#ffffff',e:'#dc2626'},heavy:1},
  knight:{n:'ダークナイト',hp:70,atk:19,def:9,exp:55,gold:65,lv:8,spd:520,chase:.7,spr:'knight',pal:{o:'#09090e',a:'#52525b',l:'#d4d4d8',d:'#27272a',r:'#ef4444',R:'#991b1b',y:'#facc15'}},
  wizard:{n:'ウィザード',hp:120,atk:17,def:7,exp:140,gold:160,lv:9,spd:600,chase:.4,spr:'wizard',pal:{o:'#140a24',p:'#7c3aed',l:'#c4b5fd',d:'#4c1d95',y:'#fde047',c:'#38bdf8',w:'#ffffff',k:'#090514',b:'#92400e'},boss:1},
  vampire:{n:'ヴァンパイア',hp:140,atk:21,def:8,exp:170,gold:200,lv:9,spd:420,chase:.8,spr:'vampire',pal:{o:'#0b0912',k:'#27273b',d:'#141422',s:'#e5e7eb',S:'#9ca3af',r:'#dc2626',R:'#7f1d1d',w:'#ffffff',y:'#facc15'},boss:1},
  dragon:{n:'魔竜ヴァルガ',hp:320,atk:26,def:10,exp:0,gold:0,lv:12,spd:900,chase:.5,spr:'dragon',pal:{o:'#1a0606',r:'#dc2626',l:'#f87171',d:'#7f1d1d',m:'#450a0a',M:'#991b1b',y:'#facc15',Y:'#ca8a04',w:'#fef3c7',g:'#d6d3d1',f:'#fb923c'},boss:1,size:2},
};

const SPAWN={
  'world:0,0':[['slime',2],['mantrap',2],['ghoul',1]],
  'world:1,0':[['kobold',2],['hslime',1]],
  'world:2,0':[['kobold',2],['hyper',2],['treant',1]],
  'world:3,0':[['knight',2]],
  'world:0,1':[['roper',4],['treant',1]],
  'world:1,1':[['slime',3],['bslime',2]],
  'world:2,1':[['eel',3],['bslime',2]],
  'world:3,1':[['kobold',2],['mantrap',2]],
  'world:0,2':[['zombie',2],['ghoul',2]],
  'world:1,2':[['slime',4]],
  'world:2,2':[['bslime',3],['slime',2]],
  'world:3,2':[['hyper',2],['bslime',2]],
  'world:0,3':[['hyper',4]],
  'world:1,3':[['kobold',2],['hyper',1]],
  'world:2,3':[['hyper',3],['hslime',1]],
  'world:3,3':[['kobold',4]],
  'dungeon:0,0':[['skeleton',2],['wisp',1]],
  'dungeon:1,0':[['skeleton',2],['darkeye',2]],
  'dungeon:0,1':[['skeleton',2],['wisp',2]],
  'dungeon:1,1':[['skeleton',2],['darkeye',1]],
  'castle:0,0':[['knight',2]],
};

const LOCNAME={
  'world:0,0':'暗い森','world:1,0':'北の岩山','world:2,0':'北の平原','world:3,0':'魔竜の島',
  'world:0,1':'ローパーの森','world:1,1':'草原','world:2,1':'妖精の湖','world:3,1':'東の川岸',
  'world:0,2':'古い墓地','world:1,2':'始まりの草原','world:2,2':'東の草原','world:3,2':'森の祠',
  'world:0,3':'西の砂漠','world:1,3':'岩の丘','world:2,3':'南の砂漠','world:3,3':'南の山脈'
};
