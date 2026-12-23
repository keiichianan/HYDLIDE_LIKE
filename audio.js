// ================= サウンド・BGM (Phase 4: ボス専用BGM & 水抜き轟音追加) =================
let AC=null,soundOn=true,bgmTrack=null,bgmStep=0,bgmNext=0;
const midi=n=>440*Math.pow(2,(n-69)/12);

function initAudio(){
  if(AC)return;
  try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){AC=null}
}
function tone(freq,dur,type='square',vol=0.05,slide=0,delay=0){
  if(!soundOn||!AC)return;
  const t=AC.currentTime+delay,o=AC.createOscillator(),g=AC.createGain();
  o.type=type;o.frequency.setValueAtTime(freq,t);
  if(slide)o.frequency.linearRampToValueAtTime(Math.max(30,freq+slide),t+dur);
  g.gain.setValueAtTime(vol,t);
  g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  o.connect(g);g.connect(AC.destination);
  o.start(t);o.stop(t+dur+0.02);
}
function arp(notes,step,type='square',vol=0.05){
  notes.forEach((n,i)=>tone(midi(n),step*1.2,type,vol,0,i*step));
}
function sfx(k){
  switch(k){
    case 'hit':tone(330,0.06,'square',0.05,-160);break;
    case 'backstab':tone(660,0.05,'square',0.06,220);tone(990,0.08,'triangle',0.06,-180,0.04);break;
    case 'side':tone(480,0.06,'square',0.05,120);break;
    case 'tink':tone(1300,0.05,'square',0.03);break;
    case 'hurt':tone(170,0.16,'sawtooth',0.06,-90);break;
    case 'kill':tone(520,0.06,'square',0.05,200);tone(260,0.14,'square',0.05,-180,0.06);break;
    case 'head':tone(300,0.12,'sawtooth',0.07,-120);arp([72,76,79,84],0.06,'triangle',0.06);break;
    case 'item':arp([72,76,79,84],0.07);break;
    case 'gem':arp([74,78,81,86,93],0.07,'triangle',0.07);break;
    case 'buy':arp([76,83],0.06,'triangle',0.06);break;
    case 'inn':arp([64,67,72,76,79],0.09,'triangle',0.06);break;
    case 'unlock':arp([69,73,76],0.06,'square',0.05);break;
    case 'switch':arp([71,78,83],0.045,'triangle',0.06);break;
    case 'push':tone(140,0.16,'sawtooth',0.05,-40);tone(110,0.14,'triangle',0.06,-20,0.05);break;
    case 'rumble':tone(95,0.55,'sawtooth',0.08,-45);tone(70,0.65,'triangle',0.09,-25,0.12);tone(120,0.45,'sawtooth',0.06,-60,0.28);break;
    case 'elevator':arp([60,67,72,79,84,91],0.05,'triangle',0.06);break;
    case 'level':arp([60,64,67,72,76,79,84],0.06);break;
    case 'fairy':arp([84,88,91,96,91,96],0.08,'triangle',0.07);break;
    case 'win':arp([60,64,67,72,76,79,84,88,91,96],0.08,'triangle',0.07);break;
    case 'shoot':tone(620,0.14,'sawtooth',0.03,-420);break;
    case 'beam':tone(920,0.08,'triangle',0.05,240);tone(1320,0.07,'sine',0.03,-180,0.02);break;
    case 'fire':tone(340,0.18,'sawtooth',0.05,-200);tone(500,0.12,'square',0.03,-300,0.03);break;
    case 'ice':arp([86,91,98],0.04,'triangle',0.05);break;
    case 'freeze':arp([98,95,91,86],0.045,'triangle',0.05);break;
    case 'ghost':tone(580,0.22,'sine',0.05,-140);tone(440,0.25,'triangle',0.04,120,0.08);break;
    case 'turn':arp([74,71,67,74],0.04,'square',0.04);break;
    case 'search':arp([76,81,88,93],0.05,'triangle',0.05);break;
    case 'flash':tone(900,0.22,'sawtooth',0.06,-600);tone(1200,0.18,'square',0.04,-900,0.04);break;
    case 'burn':tone(260,0.24,'sawtooth',0.05,120);arp([64,67,71],0.06,'triangle',0.04);break;
    case 'roar':tone(140,0.35,'sawtooth',0.08,-70);tone(100,0.4,'square',0.06,-40,0.08);break;
    case 'mode':tone(880,0.04,'square',0.04);break;
    case 'save':arp([72,79],0.08);break;
    case 'warp':tone(200,0.25,'triangle',0.06,600);break;
    case 'buzz':tone(220,0.08,'sawtooth',0.04,40);tone(240,0.08,'sawtooth',0.04,-40,0.08);break;
  }
}

const BGM={
  field:{tempo:0.15,mel:[69,0,73,76,81,0,80,78,76,0,73,0,74,76,78,0,76,0,74,73,71,0,73,74,76,0,0,73,69,0,0,0],bass:[45,0,57,0,45,0,57,0,42,0,54,0,50,0,52,0,49,0,61,0,47,0,59,0,52,0,64,0,45,0,57,0]},
  village:{tempo:0.19,mel:[72,0,76,79,84,0,79,0,77,76,74,0,72,0,74,76,79,0,76,72,74,0,71,0,72,0,0,0,76,74,72,0],bass:[48,0,55,0,48,0,55,0,53,0,57,0,48,0,55,0,55,0,59,0,50,0,55,0,48,0,55,0,48,0,52,0]},
  dungeon:{tempo:0.2,mel:[57,0,0,60,59,0,56,0,57,0,0,0,0,0,52,0,53,0,0,57,56,0,52,0,50,0,0,0,52,0,0,0],bass:[33,0,33,0,33,0,32,0,33,0,33,0,28,0,28,0,29,0,29,0,28,0,28,0,26,0,26,0,28,0,28,0]},
  sky:{tempo:0.155,mel:[76,0,79,83,88,0,86,83,84,0,81,0,79,81,83,0,81,0,79,76,74,0,76,79,83,0,86,84,83,0,0,0],bass:[52,0,59,0,52,0,59,0,48,0,55,0,50,0,57,0,45,0,52,0,47,0,54,0,52,0,59,0,55,0,59,0]},
  castle:{tempo:0.14,mel:[62,0,65,69,68,0,65,62,64,0,67,70,69,0,0,0,62,0,65,69,74,0,72,70,69,67,65,64,62,0,0,0],bass:[38,0,50,38,38,0,50,38,40,0,52,40,45,0,57,45,38,0,50,38,34,0,46,34,33,0,45,33,38,0,50,38]},
  boss:{tempo:0.105,mel:[64,64,67,71,70,69,67,64,67,0,71,74,76,0,74,71,69,69,72,76,75,74,72,69,71,72,74,76,79,0,76,0],bass:[40,40,52,40,40,40,52,40,43,43,55,43,40,40,52,40,45,45,57,45,45,45,57,45,47,47,59,47,47,47,59,47]},
  ending:{tempo:0.21,mel:[72,0,76,79,84,0,83,84,86,0,84,83,79,0,0,0,77,0,81,84,83,0,79,76,74,0,76,79,76,0,0,0,72,0,76,79,84,0,86,88,89,0,88,86,84,0,79,0,81,0,83,84,86,0,83,79,84,0,0,0,0,0,0,0],bass:[48,0,55,0,52,0,55,0,50,0,57,0,55,0,59,0,53,0,60,0,52,0,55,0,50,0,55,0,48,0,55,0,48,0,55,0,52,0,55,0,53,0,60,0,52,0,55,0,53,0,57,0,55,0,59,0,48,0,55,0,48,0,0,0]},
};
function note(n,t,dur,type,vol){
  if(!n)return;
  const o=AC.createOscillator(),g=AC.createGain();
  o.type=type;o.frequency.setValueAtTime(midi(n),t);
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+dur+0.02);
}
function setTrack(name){if(bgmTrack===name)return;bgmTrack=name;bgmStep=0;if(AC)bgmNext=AC.currentTime+0.05}
setInterval(()=>{
  if(!AC||!soundOn||!bgmTrack||typeof state==='undefined'||(state!=='play'&&state!=='shop'&&state!=='bestiary'&&state!=='win'))return;
  const tr=BGM[bgmTrack];if(!tr)return;
  if(bgmNext<AC.currentTime)bgmNext=AC.currentTime+0.02;
  while(bgmNext<AC.currentTime+0.25){
    const i=bgmStep%tr.mel.length;
    const isEnd=bgmTrack==='ending';
    note(tr.mel[i],bgmNext,tr.tempo*(isEnd?1.15:0.9),isEnd?'triangle':'square',isEnd?0.045:0.018);
    note(tr.bass[i],bgmNext,tr.tempo*0.95,'triangle',isEnd?0.04:0.05);
    bgmNext+=tr.tempo;bgmStep++;
  }
},50);
