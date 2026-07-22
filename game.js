/* ==========================================================================
   INI'S QUEST — ENGINE
   Reads data from content.js (CHARACTERS, PERSONALITIES, ITEMS, COSMETICS,
   BADGES, SCIENCE, READING, WORLD, VALUES). Pure vanilla JS, no build step.
   ========================================================================== */

/* ---------------- tiny helpers ---------------- */
const $app = () => document.getElementById('app');
const $bar = () => document.getElementById('topbar');
const $modal = () => document.getElementById('modal');
function rnd(a,b){ return Math.floor(Math.random()*(b-a+1))+a; }
function pick(a){ return a[rnd(0,a.length-1)]; }
function shuffle(a){ for(let i=a.length-1;i>0;i--){ const j=rnd(0,i); [a[i],a[j]]=[a[j],a[i]]; } return a; }
function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function seq(f,t){ const a=[]; for(let i=f;i<=t;i++) a.push(i); return a; }

/* ---------------- save / load ---------------- */
const SAVE_KEY = 'ini_save_v3';
const OLD_KEYS = ['ini_save_v2'];
function defaultSave(){
  return { profile:null, gems:0, stars:0, journey:null,
    inventory:{torch:0, map:0, shield:0, boost:0},
    cosmetics:[], equipped:{hat:null, buddy:null}, badges:[], completed:[],
    settings:{ sound:true, music:false, read:false, reduce:false, difficulty:'easy', theme:'auto' },
    stats:{ best:0, answered:0, correct:0 } };
}
let S = defaultSave();
function load(){
  // read v3; fall back to the newest older save so nobody loses gems/badges
  try{ let raw=localStorage.getItem(SAVE_KEY);
       if(!raw){ for(const k of OLD_KEYS){ const o=localStorage.getItem(k); if(o){ raw=o; break; } } }
       if(raw){ S = Object.assign(defaultSave(), JSON.parse(raw));
        S.settings = Object.assign(defaultSave().settings, S.settings||{});
        S.inventory = Object.assign(defaultSave().inventory, S.inventory||{}); } }catch(e){ S=defaultSave(); }
  // migrate old personality -> avatar
  if(S.profile && !S.profile.avatar){
    const p = S.profile.personalityId && PERSONALITIES.find(x=>x.id===S.profile.personalityId);
    S.profile.avatar = { kind:'animal', animalId: p?p.id:'cat', perk: p?p.perk:'gems' };
  }
  // migrate old single equipped -> {hat,buddy}
  if(!S.equipped || typeof S.equipped!=='object' || Array.isArray(S.equipped)){
    const old = (typeof S.equipped==='string')?S.equipped:null;
    S.equipped = {hat:null, buddy:null};
    if(old){ const c=COSMETICS.find(x=>x.id===old); if(c&&c.slot) S.equipped[c.slot]=old; }
  } else { if(!('hat' in S.equipped)) S.equipped.hat=null; if(!('buddy' in S.equipped)) S.equipped.buddy=null; }
  // one-time carry-over from v1
  if(!localStorage.getItem('ini_migrated_v1')){
    const g = +(localStorage.getItem('ini_gems')||0), b = +(localStorage.getItem('ini_best')||0);
    if(g>0) S.gems += g; if(b>S.stats.best) S.stats.best=b;
    localStorage.setItem('ini_migrated_v1','1'); save();
  }
}
function save(){ try{ localStorage.setItem(SAVE_KEY, JSON.stringify(S)); }catch(e){} }
function addGems(n){ S.gems=Math.max(0,S.gems+n); save(); }
function addStars(n){ S.stars=Math.max(0,S.stars+n); save(); }

/* ---------------- theme / world accent ---------------- */
function applyTheme(){
  const t=S.settings.theme;
  if(t==='light'||t==='dark') document.documentElement.setAttribute('data-theme',t);
  else document.documentElement.removeAttribute('data-theme');
}
function applyAccent(hex){
  const a = hex || '#c07a2b';
  document.documentElement.style.setProperty('--accent', a);
  document.documentElement.style.setProperty('--accent-soft', `color-mix(in srgb, ${a} 22%, var(--card))`);
}

/* ---------------- audio + speech ---------------- */
let actx=null;
function ctx(){ if(!actx){ try{ actx=new (window.AudioContext||window.webkitAudioContext)(); }catch(e){} } return actx; }
function tone(f,d,type,v){ if(!ctx()) return; try{ const o=actx.createOscillator(),g=actx.createGain();
  o.type=type||'sine'; o.frequency.value=f; o.connect(g); g.connect(actx.destination);
  g.gain.setValueAtTime(v||.14,actx.currentTime); g.gain.exponentialRampToValueAtTime(.0008,actx.currentTime+d);
  o.start(); o.stop(actx.currentTime+d);}catch(e){} }
function fx(name){ if(!S.settings.sound) return;
  if(name==='good') [523,659,784,1047].forEach((f,i)=>setTimeout(()=>tone(f,.18,'triangle'),i*80));
  else if(name==='oops'){ tone(300,.18,'sine'); setTimeout(()=>tone(220,.22,'sine'),110); }
  else if(name==='win') [523,659,784,1047,1319].forEach((f,i)=>setTimeout(()=>tone(f,.2,'triangle'),i*100));
  else if(name==='tap') tone(640,.08,'triangle');
  else if(name==='coin'){ tone(988,.1,'square',.09); setTimeout(()=>tone(1319,.14,'square',.09),90); }
  else if(name==='star') [659,880,1175].forEach((f,i)=>setTimeout(()=>tone(f,.2,'sine',.12),i*90));
}
let musicTimer=null, mStep=0;
const MELODY=[523,659,784,659,587,698,880,0,784,659,587,523,659,0,523,0];
function startMusic(){ if(musicTimer) return; ctx(); musicTimer=setInterval(()=>{ const n=MELODY[mStep%MELODY.length]; mStep++; if(n) tone(n,.26,'sine',.045); },300); }
function stopMusic(){ if(musicTimer){ clearInterval(musicTimer); musicTimer=null; } }
function speak(text){ try{ if(!('speechSynthesis' in window)) return; const u=new SpeechSynthesisUtterance(text);
  u.rate=.95; u.pitch=1.1; window.speechSynthesis.cancel(); window.speechSynthesis.speak(u); }catch(e){} }

/* ---------------- confetti ---------------- */
const SPARK=['✨','⭐','🎉','🌟','💫','🎊'];
function burst(n){ if(S.settings.reduce) return; for(let i=0;i<n;i++){ const c=document.createElement('div');
  c.className='confetti'; c.textContent=pick(SPARK); c.style.left=Math.random()*100+'vw';
  c.style.fontSize=(16+Math.random()*16)+'px'; c.style.animationDuration=(1.1+Math.random()*1.2)+'s';
  document.body.appendChild(c); setTimeout(()=>c.remove(),2600);} }
function bigConfetti(){ if(S.settings.reduce) return; for(let i=0;i<48;i++){ setTimeout(()=>{ const c=document.createElement('div');
  c.className='confetti'; c.textContent=pick(SPARK); c.style.left=Math.random()*100+'vw';
  c.style.fontSize=(18+Math.random()*22)+'px'; c.style.animationDuration=(1.5+Math.random()*1.6)+'s';
  document.body.appendChild(c); setTimeout(()=>c.remove(),3300); }, i*35); } }

/* ---------------- question generators ---------------- */
const RANGES={
  easy:{addLo:1,addHi:10, mulLo:1,mulHi:5, divAns:[1,5],divB:[2,5], countLo:3,countHi:10},
  medium:{addLo:5,addHi:20, mulLo:2,mulHi:9, divAns:[2,9],divB:[2,6], countLo:6,countHi:14},
  hard:{addLo:10,addHi:50, mulLo:2,mulHi:12, divAns:[2,12],divB:[2,9], countLo:10,countHi:20},
};
function diff(){ return RANGES[S.settings.difficulty] || RANGES.easy; }
function numOptions(ans){ const set=new Set([String(ans)]); let g=0;
  while(set.size<4 && g<60){ g++; const sp=Math.max(2,Math.round(Math.abs(ans)*.4)+1); let d=ans+rnd(-sp,sp);
    if(d<0) d=Math.abs(d); if(d!==ans) set.add(String(d)); }
  let k=1; while(set.size<4){ set.add(String(ans+k)); k++; } return shuffle([...set]); }
function Q(qhtml, say, answer, options, explain){ return {qhtml, say, answer:String(answer), options, explain}; }

function genAdd(){ const r=diff(); const a=rnd(r.addLo,r.addHi), b=rnd(r.addLo,r.addHi), ans=a+b;
  const ex = b<=6 ? `Start at ${a} and count up ${b}: ${seq(a+1,a+b).join(', ')}. So ${a} + ${b} = ${ans}!`
                  : `Put ${a} and ${b} together to make ${ans}.`;
  return Q(`${a} + ${b} = ?`, `${a} plus ${b}?`, ans, numOptions(ans), ex); }
function genSub(){ const r=diff(); const a=rnd(Math.max(3,r.addLo),r.addHi), b=rnd(1,a-1), ans=a-b;
  const ex = b<=6 ? `Start at ${a} and count down ${b}: ${seq(a-b,a-1).reverse().join(', ')}. So ${a} − ${b} = ${ans}!`
                  : `Take ${b} away from ${a} to get ${ans}.`;
  return Q(`${a} − ${b} = ?`, `${a} minus ${b}?`, ans, numOptions(ans), ex); }
function genMul(){ const r=diff(); const a=rnd(r.mulLo,r.mulHi), b=rnd(r.mulLo,r.mulHi), ans=a*b;
  const ex = b<=6 ? `${a} × ${b} means ${b} groups of ${a}: ${Array(b).fill(a).join(' + ')} = ${ans}!`
                  : `${a} × ${b} means adding ${a} a total of ${b} times = ${ans}.`;
  return Q(`${a} × ${b} = ?`, `${a} times ${b}?`, ans, numOptions(ans), ex); }
function genDiv(){ const r=diff(); const ans=rnd(r.divAns[0],r.divAns[1]), b=rnd(r.divB[0],r.divB[1]), a=ans*b;
  return Q(`${a} ÷ ${b} = ?`, `${a} divided by ${b}?`, ans, numOptions(ans),
    `${a} ÷ ${b} means sharing ${a} into ${b} equal groups. Each gets ${ans}, because ${b} × ${ans} = ${a}.`); }
const COUNT_EMOJI=['🍎','⭐','🌸','🎈','🐱','🍓','🦋','🐟'];
function genCount(){ const r=diff(); const n=rnd(r.countLo,r.countHi), e=pick(COUNT_EMOJI);
  return Q(`<div class="countbox">${e.repeat(n)}</div><div class="qhint">How many ${e} do you see?</div>`,
    'How many do you see?', n, numOptions(n),
    `Point at each one and count: 1, 2, 3 ... up to ${n}. There are ${n}!`); }
const SHAPES=[{n:'Circle',e:'⭕',f:'it is round with no corners'},{n:'Triangle',e:'🔺',f:'it has 3 sides'},
  {n:'Square',e:'🟦',f:'it has 4 equal sides'},{n:'Star',e:'⭐',f:'it has 5 points'},
  {n:'Heart',e:'❤️',f:'it is a love shape'},{n:'Diamond',e:'🔷',f:'it has 4 sides with points top and bottom'}];
function genShapes(){ const s=pick(SHAPES);
  const opts=shuffle([s.n, ...shuffle(SHAPES.filter(x=>x.n!==s.n)).slice(0,3).map(x=>x.n)]);
  return Q(`<div class="shapebig">${s.e}</div><div class="qhint">What shape is this?</div>`,
    'What shape is this?', s.n, opts, `This is a ${s.n} — ${s.f}.`); }
function fromBank(bank){ const it=pick(bank);
  return Q(esc(it.q), it.q.replace(/[^\w\s?]/g,''), it.a, shuffle(it.o.slice()), it.ex); }

const SUBJECT_GEN = { add:genAdd, sub:genSub, mul:genMul, div:genDiv, count:genCount, shapes:genShapes,
  science:()=>fromBank(SCIENCE), reading:()=>fromBank(READING), world:()=>fromBank(WORLD) };
function makeQ(subjects){ return SUBJECT_GEN[pick(subjects)](); }

/* ---------------- lookups ---------------- */
function charById(id){ return CHARACTERS.find(c=>c.id===id); }
function personById(id){ return PERSONALITIES.find(p=>p.id===id); }
function cosmeticById(id){ return COSMETICS.find(c=>c.id===id); }
function powerById(id){ return POWERS.find(p=>p.id===id); }
function currentPerk(){ return (S.profile && S.profile.avatar) ? S.profile.avatar.perk : ''; }
function avatarEmoji(av){
  if(!av) return '🙂';
  if(av.kind==='animal'){ const p=personById(av.animalId); return p?p.icon:'🙂'; }
  const h=av.human||{}; const base=HUMAN_BASES.find(b=>b.id===h.base)||HUMAN_BASES[0];
  const skin=(SKIN_TONES.find(s=>s.id===h.skin)||SKIN_TONES[0]).mod;
  const hair=base.adult ? (HAIR_STYLES.find(x=>x.id===h.hair)||HAIR_STYLES[0]).piece : '';
  return base.icon + skin + hair;
}
function avatarHTML(av){
  const hat=(S.equipped&&S.equipped.hat)?cosmeticById(S.equipped.hat):null;
  const buddy=(S.equipped&&S.equipped.buddy)?cosmeticById(S.equipped.buddy):null;
  return `<span class="avatarwrap"><span class="av-base">${avatarEmoji(av)}</span>`
       + `${hat?`<span class="av-hat">${hat.icon}</span>`:''}`
       + `${buddy?`<span class="av-buddy">${buddy.icon}</span>`:''}</span>`;
}
function avatarIcon(){ return avatarEmoji(S.profile&&S.profile.avatar); }

/* ---------------- top bar ---------------- */
function setTopbar(back){
  const music = S.settings.music?'🎵':'🔇m';
  $bar().innerHTML = `
    ${back ? `<button class="backbtn" id="tb-back">⬅ Back</button>` : `<div class="brand"><span class="dot">📖</span> Ini's Quest</div>`}
    <div class="iconrow">
      <button class="iconbtn" id="tb-sound" title="Sound">${S.settings.sound?'🔊':'🔈'}</button>
      <button class="iconbtn" id="tb-music" title="Music">${S.settings.music?'🎵':'🎶'}</button>
      <button class="iconbtn" id="tb-gear" title="Settings">⚙️</button>
    </div>`;
  if(back) document.getElementById('tb-back').onclick=()=>{ fx('tap'); back(); };
  document.getElementById('tb-sound').onclick=()=>{ S.settings.sound=!S.settings.sound; save(); fx('tap'); setTopbar(back); };
  document.getElementById('tb-music').onclick=()=>{ S.settings.music=!S.settings.music; save();
    if(S.settings.music) startMusic(); else stopMusic(); setTopbar(back); };
  document.getElementById('tb-gear').onclick=()=>{ fx('tap'); screenSettings(); };
}

/* ---------------- render helper ---------------- */
/* every screen change drops quest layout mode; mountMap re-adds it */
function render(html){ document.body.classList.remove('inquest'); $app().innerHTML = html; }
function hubTarget(){ return S.profile ? screenHub : screenWelcome; }

/* ==========================================================================
   SCREENS
   ========================================================================== */
function screenWelcome(){
  applyAccent(); setTopbar(null);
  const returning = !!S.profile;
  render(`<div class="page center">
    <div style="font-size:64px">📖</div>
    <p class="kicker">Learning Adventure</p>
    <h1>Ini's Quest</h1>
    <p class="lead">${returning ? `Welcome back, <b>${esc(S.profile.name)}</b>!` : `Choose who you are. Go on a great quest. Learn amazing things.`}</p>
    <div class="card">
      ${returning ? `<button class="btn lg block" id="cont">Continue ${avatarIcon()}</button>
                     <button class="btn ghost block" id="fresh">Start a New Adventurer</button>`
                  : `<button class="btn lg block" id="begin">Begin ✨</button>`}
    </div>
    <p class="footnote">A learning game made with love for Ini 💛</p>
  </div>`);
  if(returning){
    document.getElementById('cont').onclick=()=>{ fx('tap'); screenHub(); };
    document.getElementById('fresh').onclick=()=>{ fx('tap'); onboard={}; screenCharacters(true); };
  } else {
    document.getElementById('begin').onclick=()=>{ fx('tap'); onboard={}; screenCharacters(true); };
  }
}

let onboard = {}; // {charId, avatar} during setup
function screenCharacters(isOnboard){
  applyAccent(); setTopbar(isOnboard ? screenWelcome : screenHub);
  const tiles = CHARACTERS.map(c=>`
    <button class="tile" data-id="${c.id}">
      <span class="em">${c.icon}</span>
      <div class="t">${esc(c.title)}</div>
      <div class="s">Win ${esc(c.quest.rewardName)} ${c.quest.rewardIcon}</div>
    </button>`).join('');
  render(`<div class="page center">
    <p class="kicker">${isOnboard?'Step 1 of 3':'New Quest'}</p>
    <h2>Who will you be?</h2>
    <p class="lead">Pick a character and enter their world.</p>
    <div class="card"><div class="grid two">${tiles}</div></div>
  </div>`);
  document.querySelectorAll('.tile').forEach(b=>b.onclick=()=>{ fx('tap');
    const id=b.dataset.id;
    if(isOnboard){ onboard.charId=id; screenAvatar(true,'animals'); }
    else { runStart(id); }   // switching: go straight to the quest intro
  });
}

let hb = null; // human-builder working state {base,skin,hair,perk}
function screenAvatar(isOnboard, tab){
  tab = tab || 'animals';
  setTopbar(isOnboard ? ()=>screenCharacters(true) : screenHub);
  const proceed = (av)=>{ if(isOnboard){ onboard.avatar=av; screenName(); }
                          else { S.profile.avatar=av; save(); fx('good'); screenHub(); } };
  const toggle = `<div class="grid two" style="margin:0 0 10px">
     <button class="btn ${tab==='animals'?'':'ghost'}" id="tab-a">🐾 Animals</button>
     <button class="btn ${tab==='humans'?'':'ghost'}" id="tab-h">🧑 Humans</button></div>`;
  let body='';
  if(tab==='animals'){
    body = `<div class="card"><div class="grid two">`+
      PERSONALITIES.map(p=>`<button class="tile" data-id="${p.id}"><span class="em">${p.icon}</span>
        <div class="t">${esc(p.name)}</div><div class="s"><b>${esc(p.trait)}</b><br>${esc(p.perkText)}</div></button>`).join('')
      +`</div></div>`;
  } else {
    if(!hb) hb={base:'girl', skin:'', hair:'', perk:'hint'};
    const curBase=HUMAN_BASES.find(b=>b.id===hb.base)||HUMAN_BASES[0];
    const curSkin=(SKIN_TONES.find(s=>s.id===hb.skin)||SKIN_TONES[0]).mod;
    const baseRow=HUMAN_BASES.map(b=>`<button class="swatch ${hb.base===b.id?'sel':''}" data-base="${b.id}">${b.icon}</button>`).join('');
    const skinRow=SKIN_TONES.map(s=>`<button class="swatch ${hb.skin===s.id?'sel':''}" data-skin="${s.id}">${curBase.icon}${s.mod}</button>`).join('');
    const hairRow= curBase.adult
      ? HAIR_STYLES.map(h=>`<button class="swatch ${hb.hair===h.id?'sel':''}" data-hair="${h.id}">${curBase.icon}${curSkin}${h.piece}</button>`).join('')
      : `<div class="s" style="color:var(--ink-soft);padding:6px">Hair styles are available for grown-up avatars 🙂</div>`;
    const powerRow=POWERS.map(p=>`<button class="tile ${hb.perk===p.id?'sel':''}" data-perk="${p.id}" style="padding:10px">
        <span class="em" style="font-size:26px;margin-bottom:2px">${p.icon}</span><div class="t" style="font-size:13px">${esc(p.name)}</div></button>`).join('');
    const previewAv={kind:'human', human:{base:hb.base,skin:hb.skin,hair:hb.hair}, perk:hb.perk};
    body=`<div class="card center">
        <div style="font-size:72px">${avatarHTML(previewAv)}</div>
        <label class="small">Who are you?</label><div class="swatchrow">${baseRow}</div>
        <label class="small">Skin tone</label><div class="swatchrow">${skinRow}</div>
        <label class="small">Hair</label><div class="swatchrow">${hairRow}</div>
        <label class="small">Your special power</label><div class="grid three">${powerRow}</div>
        <button class="btn lg block" id="use" style="margin-top:12px">Use this Avatar ✨</button>
      </div>`;
  }
  render(`<div class="page center">
    <p class="kicker">${isOnboard?'Step 2 of 3':'Your Avatar'}</p>
    <h2>Choose your avatar</h2>
    <p class="lead">Be an animal, or build a person. Your power helps on quests.</p>
    ${toggle}${body}
  </div>`);
  document.getElementById('tab-a').onclick=()=>{ fx('tap'); screenAvatar(isOnboard,'animals'); };
  document.getElementById('tab-h').onclick=()=>{ fx('tap'); screenAvatar(isOnboard,'humans'); };
  if(tab==='animals'){
    document.querySelectorAll('.tile[data-id]').forEach(b=>b.onclick=()=>{ fx('tap');
      const p=personById(b.dataset.id); proceed({kind:'animal', animalId:p.id, perk:p.perk}); });
  } else {
    document.querySelectorAll('[data-base]').forEach(b=>b.onclick=()=>{ fx('tap'); hb.base=b.dataset.base; screenAvatar(isOnboard,'humans'); });
    document.querySelectorAll('[data-skin]').forEach(b=>b.onclick=()=>{ fx('tap'); hb.skin=b.dataset.skin; screenAvatar(isOnboard,'humans'); });
    document.querySelectorAll('[data-hair]').forEach(b=>b.onclick=()=>{ fx('tap'); hb.hair=b.dataset.hair; screenAvatar(isOnboard,'humans'); });
    document.querySelectorAll('[data-perk]').forEach(b=>b.onclick=()=>{ fx('tap'); hb.perk=b.dataset.perk; screenAvatar(isOnboard,'humans'); });
    document.getElementById('use').onclick=()=>{ proceed({kind:'human', human:{base:hb.base,skin:hb.skin,hair:hb.hair}, perk:hb.perk}); };
  }
}

function screenName(){
  setTopbar(()=>screenAvatar(true,'animals'));
  const c=charById(onboard.charId), av=onboard.avatar, pw=powerById(av.perk);
  render(`<div class="page center">
    <p class="kicker">Step 3 of 3</p>
    <div style="font-size:56px">${avatarHTML(av)} ${c.icon}</div>
    <h2>What is your name?</h2>
    <div class="card">
      <label class="small">Your hero name</label>
      <input id="nm" type="text" maxlength="14" value="${esc(S.profile?S.profile.name:'Ini')}" autocomplete="off">
      <p class="lead" style="margin-top:14px" id="preview"></p>
      <button class="btn lg block" id="go">Enter the World ✨</button>
    </div>
  </div>`);
  const inp=document.getElementById('nm'), pv=document.getElementById('preview');
  const upd=()=>{ const nm=(inp.value.trim()||'Ini'); pv.innerHTML=`You are <b>${esc(nm)}</b>, a ${pw?esc(pw.name)+' ':''}hero ready to become ${/^[aeiou]/i.test(c.title)?'an':'a'} <b>${esc(c.title)}</b>!`; };
  inp.oninput=upd; upd();
  document.getElementById('go').onclick=()=>{
    S.profile={ name:(inp.value.trim()||'Ini'), characterId:onboard.charId, avatar:onboard.avatar };
    save(); fx('good'); runStart(onboard.charId);
  };
}

/* ---------------- hub ---------------- */
function screenHub(){
  applyAccent(); setTopbar(null); stopSpeaking();
  const c=charById(S.profile.characterId), pw=powerById(currentPerk());
  render(`<div class="page">
    <div class="card">
      <div class="profile">
        <div class="av">${avatarHTML(S.profile.avatar)}</div>
        <div>
          <div class="who">${esc(S.profile.name)}</div>
          <div class="sub">${pw?esc(pw.name)+' ':''}Hero · ${esc(c.title)}</div>
        </div>
      </div>
      <div class="hud" style="margin-top:14px">
        <span class="chip gem">💎 ${S.gems}</span>
        <span class="chip star">🌟 ${S.stars}</span>
        <span class="chip">🏅 ${S.badges.length}</span>
      </div>
    </div>
    ${(S.journey && S.journey.charId)?`<button class="btn lg block" id="resume">▶ Continue your Journey ${(charById(S.journey.charId)||c).icon}</button>
      <button class="btn ghost block" id="quest">Start a New Journey ${c.quest.rewardIcon}</button>`
     :`<button class="btn lg block" id="quest">Go on a Journey ${c.quest.rewardIcon}</button>`}
    <div class="grid two" style="margin-top:4px">
      <button class="btn soft" id="shop">⭐ Shop</button>
      <button class="btn soft" id="trophy">🏆 Trophy Room</button>
      <button class="btn ghost" id="switch">🔄 Switch Character</button>
      <button class="btn ghost" id="avatar">🧑 Change Avatar</button>
      <button class="btn ghost" id="two">👭 Two Players</button>
      <button class="btn ghost" id="gear2">⚙️ Settings</button>
    </div>
  </div>`);
  document.getElementById('quest').onclick=()=>{ fx('tap'); S.journey=null; save(); runStart(S.profile.characterId); };
  const rz=document.getElementById('resume');
  if(rz) rz.onclick=()=>{ fx('good'); startLevel(S.journey.charId, true); };
  document.getElementById('shop').onclick=()=>{ fx('tap'); screenShop(); };
  document.getElementById('trophy').onclick=()=>{ fx('tap'); screenTrophy(); };
  document.getElementById('two').onclick=()=>{ fx('tap'); screenTwoSetup(); };
  document.getElementById('switch').onclick=()=>{ fx('tap'); screenCharacters(false); };
  document.getElementById('avatar').onclick=()=>{ fx('tap'); screenAvatar(false,'animals'); };
  document.getElementById('gear2').onclick=()=>{ fx('tap'); screenSettings(); };
}

/* ==========================================================================
   QUEST RUN
   ========================================================================== */
let run = null;
function personalityPerk(){ return currentPerk(); }

function runStart(charId){
  const c=charById(charId); S.profile.characterId=charId; save();
  applyAccent(c.accent);
  // quest intro screen with difficulty picker
  setTopbar(screenHub);
  const lv=levelFor(c), stages=lv.segments;
  const preview=stages.map((s,i)=>`<div class="node ${i===0?'current':''}">${s.icon}</div>${i<stages.length-1?'<div class="link"></div>':''}`).join('');
  const dl=[['easy','🌸 Easy'],['medium','🦄 Medium'],['hard','👑 Hard']]
    .map(([k,l])=>`<button class="tile ${S.settings.difficulty===k?'sel':''}" data-l="${k}" style="padding:12px">${l}</button>`).join('');
  render(`<div class="page center">
    <p class="kicker">${esc(c.title)} Quest</p>
    <div style="font-size:56px">${c.icon}</div>
    <h2>${esc(c.quest.title)}</h2>
    <div class="card">
      <p class="lead" style="margin-top:0">${esc(c.quest.goal)}</p>
      <div class="goalbar"><div class="g">🎯 Your reward: ${esc(c.quest.rewardName)} ${c.quest.rewardIcon}</div></div>
      <div class="path">${preview}</div>
      <label class="small">Choose your challenge</label>
      <div class="grid three" id="dl">${dl}</div>
      <button class="btn lg block" style="margin-top:14px" id="begin">Begin the Quest 🚀</button>
    </div>
  </div>`);
  document.querySelectorAll('#dl .tile').forEach(b=>b.onclick=()=>{ fx('tap'); S.settings.difficulty=b.dataset.l; save();
    document.querySelectorAll('#dl .tile').forEach(x=>x.classList.remove('sel')); b.classList.add('sel'); });
  document.getElementById('begin').onclick=()=>{ fx('good'); startLevel(charId, false); };
}
function grantStartPerks(){
  const perk=personalityPerk();
  if(perk==='shield') S.inventory.shield++;
  else if(perk==='map') S.inventory.map++;
  else if(perk==='boost') S.inventory.boost++;
  save();
}
function quitQuest(){ run=null; stopSpeaking(); screenHub(); }
function stopSpeaking(){ try{ window.speechSynthesis && window.speechSynthesis.cancel(); }catch(e){} }

function pathHTML(){
  const st=run.quest.stages; let h='';
  st.forEach((s,i)=>{ if(i>0) h+=`<div class="link ${i<=run.stageIndex?'done':''}"></div>`;
    const cls=i<run.stageIndex?'done':(i===run.stageIndex?'current':'');
    h+=`<div class="node ${cls}">${s.icon}</div>`; });
  return h;
}
function chromeHTML(stage){
  return `<div class="center" style="font-size:30px;margin-bottom:2px">${avatarHTML(S.profile.avatar)}</div>
    <div class="hud"><span class="chip gem">💎 ${S.gems}</span><span class="chip star">🌟 ${S.stars}</span><span class="chip">🔥 ${run.streak}</span></div>
    <div class="goalbar"><div class="g">🎯 ${esc(run.quest.title)}</div><div class="r">Win ${esc(run.quest.rewardName)} ${run.quest.rewardIcon}</div></div>
    <div class="path">${pathHTML()}</div>
    <div class="chapter"><div class="no">Chapter ${run.stageIndex+1} of ${run.quest.stages.length}</div><div class="nm">${stage.icon} ${esc(stage.name)}</div></div>
    <div class="purpose">${esc(stage.purpose)}</div>`;
}

function playStage(){
  const stage=run.quest.stages[run.stageIndex];
  run.stage=stage; run.done=0; run.boost=false; run.shieldArmed=false;
  setTopbar(quitQuest);
  if(personalityPerk()==='hint' && stage.type==='skill'){ S.inventory.torch++; save(); }
  if(stage.type==='skill') skillQuestion();
  else if(stage.type==='values') valuesEncounter();
  else finale();
}

/* ---------------- skill stage ---------------- */
function toolbarHTML(){
  const t=(k)=>`<button class="tool" id="tool-${k}" data-n="${S.inventory[k]}"><span>${ITEMS[k].icon}</span><span class="cnt">${S.inventory[k]}</span></button>`;
  return `<div class="toolbar">${t('torch')}${t('map')}${t('shield')}${t('boost')}</div>`;
}
function wireToolbar(){
  document.getElementById('tool-torch').onclick=useTorch;
  document.getElementById('tool-map').onclick=useMap;
  document.getElementById('tool-shield').onclick=useShield;
  document.getElementById('tool-boost').onclick=useBoost;
}
function skillQuestion(){
  const stage=run.stage; run.locked=false; run.q=makeQ(stage.subjects); run.torched=false;
  const built = stage.build.repeat(run.done) + '◻️'.repeat(stage.count-run.done);
  render(`<div class="page">
    ${chromeHTML(stage)}
    <div class="buildrow">${built}</div>
    <div class="progressdots">${run.done} / ${stage.count} collected</div>
    <div class="card">
      <div class="qwrap"><div class="question">${run.q.qhtml}</div></div>
      <div class="center"><button class="readbtn" id="read">🔊 Read to me</button></div>
      <div class="answers" id="answers">
        ${run.q.options.map(o=>`<button class="ans" data-v="${esc(o)}">${esc(o)}</button>`).join('')}
      </div>
      <div class="feedback" id="fb" aria-live="polite" aria-atomic="true"></div>
      <div class="explain" id="ex" aria-live="polite" aria-atomic="true"></div>
      ${toolbarHTML()}
    </div>
  </div>`);
  document.querySelectorAll('.ans').forEach(b=>b.onclick=()=>answerSkill(b));
  document.getElementById('read').onclick=()=>{ fx('tap'); speak(run.q.say); };
  wireToolbar();
  if(S.settings.read) speak(run.q.say);
  if(run.shieldArmed) markShield();
}
function markShield(){ const t=document.getElementById('tool-shield'); if(t) t.classList.add('active'); }
function answerSkill(btn){
  if(run.locked) return; run.locked=true;
  const fb=document.getElementById('fb');
  const ok = btn.dataset.v===run.q.answer;
  S.stats.answered++;
  if(ok){
    btn.classList.add('correct'); fx('good'); burst(5);
    S.stats.correct++; run.streak++; if(run.streak>S.stats.best) S.stats.best=run.streak;
    let g = run.boost?2:1, bonus=0;
    addGems(g);
    if((personalityPerk()==='gems') && run.streak%3===0){ addGems(1); bonus=1; }
    run.done++;
    fb.textContent = `${pick(['Great job','Well done','Yes','Brilliant','Superb'])}, ${S.profile.name}! +${g+bonus} 💎`;
    save();
    if(run.done>=run.stage.count) setTimeout(stageClear, 850);
    else setTimeout(skillQuestion, 950);
  } else {
    if(run.shieldArmed){ // shield protects streak
      run.shieldArmed=false;
      btn.classList.add('wrong');
      revealCorrect(); fb.textContent=`🛡️ Your Shield saved your streak!`;
      showExplain(); setTimeout(skillQuestion, 2600); save(); return;
    }
    if(personalityPerk()==='streak' && !run.usedStreakSaver){ run.usedStreakSaver=true; }
    else run.streak=0;
    btn.classList.add('wrong'); fx('oops'); revealCorrect();
    fb.textContent=`Not quite — here's how 👇`;
    showExplain();
    setTimeout(skillQuestion, 3400); save();
  }
}
function revealCorrect(){ document.querySelectorAll('.ans').forEach(b=>{ if(b.dataset.v===run.q.answer) b.classList.add('correct'); }); }
function showExplain(){ const ex=document.getElementById('ex'); ex.innerHTML=`💡 <b>How to get it:</b> ${esc(run.q.explain)}`; ex.classList.add('show'); }
function stageClear(){
  const stage=run.stage; fx('star');
  if(stage.reward){ if(stage.reward.gems) addGems(stage.reward.gems); if(stage.reward.stars) addStars(stage.reward.stars); }
  run.stageIndex++;
  const nx=run.quest.stages[run.stageIndex];
  const fb=document.getElementById('fb');
  if(fb){ fb.textContent = `⭐ Chapter complete! ${stage.reward&&stage.reward.gems?`+${stage.reward.gems} 💎`:''}`; }
  setTimeout(playStage, 900);
}

/* ---------------- perks ---------------- */
function useTorch(){ if(S.inventory.torch<=0||run.locked||run.torched) { fx('oops'); return; }
  const wrong=[...document.querySelectorAll('.ans')].filter(b=>b.dataset.v!==run.q.answer && !b.classList.contains('gone'));
  shuffle(wrong).slice(0,2).forEach(b=>b.classList.add('gone'));
  run.torched=true; S.inventory.torch--; save(); fx('tap'); refreshToolCount('torch'); }
function useMap(){ if(S.inventory.map<=0||run.locked){ fx('oops'); return; }
  S.inventory.map--; save(); fx('coin'); run.locked=true;
  const fb=document.getElementById('fb'); if(fb) fb.textContent='🗺️ Skipped this one — moving on!';
  run.done++; refreshToolCount('map');
  if(run.done>=run.stage.count) setTimeout(stageClear,700); else setTimeout(skillQuestion,800); }
function useShield(){ if(S.inventory.shield<=0||run.shieldArmed){ fx('oops'); return; }
  S.inventory.shield--; run.shieldArmed=true; save(); fx('tap'); refreshToolCount('shield'); markShield(); }
function useBoost(){ if(S.inventory.boost<=0||run.boost){ fx('oops'); return; }
  S.inventory.boost--; run.boost=true; save(); fx('coin'); refreshToolCount('boost');
  const t=document.getElementById('tool-boost'); if(t) t.classList.add('active'); }
function refreshToolCount(k){ const t=document.getElementById('tool-'+k); if(t){ t.dataset.n=S.inventory[k];
  t.querySelector('.cnt').textContent=S.inventory[k]; } }

/* ---------------- values encounter ---------------- */
function valuesEncounter(){
  const stage=run.stage; run.locked=false; const card=pick(VALUES); run.vcard=card;
  render(`<div class="page">
    ${chromeHTML(stage)}
    <div class="card">
      <div style="font-size:48px" class="center">${stage.icon}</div>
      <div class="qwrap"><div class="question" style="font-size:clamp(20px,5.2vw,28px)">${esc(card.q)}</div></div>
      <div class="center"><button class="readbtn" id="read">🔊 Read to me</button></div>
      <div class="answers" id="answers">
        ${card.o.map(o=>`<button class="ans" data-v="${esc(o)}" style="font-size:clamp(15px,4vw,19px)">${esc(o)}</button>`).join('')}
      </div>
      <div class="feedback" id="fb" aria-live="polite" aria-atomic="true"></div>
      <div class="explain" id="ex" aria-live="polite" aria-atomic="true"></div>
    </div>
  </div>`);
  document.querySelectorAll('.ans').forEach(b=>b.onclick=()=>answerValues(b));
  document.getElementById('read').onclick=()=>{ fx('tap'); speak(card.q); };
  if(S.settings.read) speak(card.q);
}
function answerValues(btn){
  if(run.locked) return; run.locked=true;
  const card=run.vcard, fb=document.getElementById('fb'), ex=document.getElementById('ex');
  const ok = btn.dataset.v===card.a;
  document.querySelectorAll('.ans').forEach(b=>{ if(b.dataset.v===card.a) b.classList.add('correct'); });
  if(ok){ btn.classList.add('correct'); fx('star'); burst(6);
    if(run.stage.reward&&run.stage.reward.stars) addStars(run.stage.reward.stars);
    fb.textContent=`🌟 +${(run.stage.reward&&run.stage.reward.stars)||1} Honor Star!`;
  } else { btn.classList.add('wrong'); fx('oops'); fb.textContent=`The kind choice is highlighted 💛`; }
  ex.innerHTML=`💛 ${esc(card.ex)}`; ex.classList.add('show');
  run.stageIndex++; setTimeout(playStage, ok?2200:3200);
}

/* ---------------- finale ---------------- */
function finale(){
  const stage=run.stage, c=run.char, q=run.quest;
  if(stage.reward&&stage.reward.gems) addGems(stage.reward.gems);
  let newBadge=false;
  if(stage.reward&&stage.reward.badge && !S.badges.includes(stage.reward.badge)){ S.badges.push(stage.reward.badge); newBadge=true; }
  if(!S.completed.includes(q.id)) S.completed.push(q.id);
  save(); fx('win'); bigConfetti(); stopSpeaking(); setTopbar(null);
  const badge=BADGES[stage.reward&&stage.reward.badge];
  $modal().innerHTML=`<div class="box">
    <div style="font-size:74px">${c.icon}</div>
    <p class="kicker">Quest Complete</p>
    <h2>You won ${esc(q.rewardName)}!</h2>
    <div style="font-size:60px;margin:6px 0">${q.rewardIcon}</div>
    <p class="lead">Amazing work, ${esc(S.profile.name)}! You earned <b>+${(stage.reward&&stage.reward.gems)||0} 💎</b>.</p>
    ${badge?`<p style="font-weight:800;color:var(--accent)">${newBadge?'🏅 New badge unlocked:':'🏅 Badge:'} ${badge.icon} ${esc(badge.name)}</p>`:''}
    <div class="grid two" style="margin-top:12px">
      <button class="btn" id="m-again">▶ New Quest</button>
      <button class="btn soft" id="m-trophy">🏆 Trophies</button>
    </div>
    <button class="btn ghost block" id="m-home" style="margin-top:8px">🏠 Home</button>
  </div>`;
  $modal().classList.add('show');
  document.getElementById('m-again').onclick=()=>{ fx('tap'); closeModal(); screenCharacters(false); };
  document.getElementById('m-trophy').onclick=()=>{ fx('tap'); closeModal(); screenTrophy(); };
  document.getElementById('m-home').onclick=()=>{ fx('tap'); closeModal(); run=null; screenHub(); };
}
function closeModal(){ $modal().classList.remove('show'); $modal().innerHTML=''; }

/* ==========================================================================
   SHOP / TROPHY / SETTINGS / TWO-PLAYER
   ========================================================================== */
function screenShop(){
  applyAccent(); setTopbar(screenHub);
  const perkItems = Object.keys(ITEMS).map(k=>{ const it=ITEMS[k];
    return `<button type="button" class="item" data-perk="${k}">
      <div class="em">${it.icon}</div><div class="nm">${esc(it.name)}</div>
      <div class="s" style="font-size:11px;color:var(--ink-soft)">${esc(it.desc)}</div>
      <div class="pr">${it.cost} 💎 · own ${S.inventory[k]}</div></button>`; }).join('');
  const cosBySlot = (slot)=> COSMETICS.filter(it=>it.slot===slot).map(it=>{
    const owned=S.cosmetics.includes(it.id), eq=S.equipped[it.slot]===it.id, cur=it.cur==='stars'?'🌟':'💎';
    return `<button type="button" class="item ${owned?'owned':''}" data-cos="${it.id}">
      ${eq?`<span class="tag eq">On</span>`:owned?`<span class="tag">Own</span>`:''}
      <div class="em">${it.icon}</div><div class="nm">${esc(it.name)}</div>
      <div class="pr ${it.cur==='stars'?'star':''}">${owned?(eq?'Tap: take off':'Tap: wear'):it.cost+' '+cur}</div></button>`; }).join('');
  render(`<div class="page">
    <h2 class="center">⭐ Shop</h2>
    ${S.profile?`<div class="center" style="font-size:60px;margin:2px 0">${avatarHTML(S.profile.avatar)}</div>`:''}
    <div class="hud"><span class="chip gem">💎 ${S.gems}</span><span class="chip star">🌟 ${S.stars}</span></div>
    <div class="card"><p class="kicker">Quest Perks — use these on adventures</p><div class="shelf">${perkItems}</div></div>
    <div class="card"><p class="kicker">Hats & Style — tap to wear on your head</p><div class="shelf">${cosBySlot('hat')}</div></div>
    <div class="card"><p class="kicker">Companions — tap to bring one along</p><div class="shelf">${cosBySlot('buddy')}</div></div>
  </div>`);
  document.querySelectorAll('[data-perk]').forEach(el=>el.onclick=()=>{ const k=el.dataset.perk, it=ITEMS[k];
    if(S.gems>=it.cost){ addGems(-it.cost); S.inventory[k]++; save(); fx('coin'); burst(6); screenShop(); }
    else { fx('oops'); el.querySelector('.pr').textContent=`Need ${it.cost-S.gems} more 💎`; } });
  document.querySelectorAll('[data-cos]').forEach(el=>el.onclick=()=>{ const it=cosmeticById(el.dataset.cos);
    if(S.cosmetics.includes(it.id)){ S.equipped[it.slot] = S.equipped[it.slot]===it.id?null:it.id; save(); fx('tap'); screenShop(); }
    else { const bal=it.cur==='stars'?S.stars:S.gems;
      if(bal>=it.cost){ if(it.cur==='stars') addStars(-it.cost); else addGems(-it.cost);
        S.cosmetics.push(it.id); S.equipped[it.slot]=it.id; save(); fx('coin'); burst(6); screenShop(); }
      else { fx('oops'); el.querySelector('.pr').textContent=`Need ${it.cost-bal} more ${it.cur==='stars'?'🌟':'💎'}`; } } });
}

function screenTrophy(){
  applyAccent(); setTopbar(screenHub);
  const badges = Object.keys(BADGES).map(id=>{ const b=BADGES[id], has=S.badges.includes(id);
    return `<div class="badge ${has?'lit':'dim'}"><div class="em">${has?b.icon:'🔒'}</div><div class="nm">${esc(b.name)}</div></div>`; }).join('');
  const done = S.completed.length, total = CHARACTERS.length;
  render(`<div class="page">
    <h2 class="center">🏆 Trophy Room</h2>
    <p class="lead center">Quests completed: <b>${done}</b> of ${total}</p>
    <div class="card"><p class="kicker">Badges</p><div class="trophy">${badges}</div></div>
    <div class="card center">
      <p class="kicker">Your journey</p>
      <div class="hud"><span class="chip gem">💎 ${S.gems}</span><span class="chip star">🌟 ${S.stars}</span>
        <span class="chip">✅ ${S.stats.correct} right</span><span class="chip">🔥 best ${S.stats.best}</span></div>
    </div>
  </div>`);
}

function screenSettings(){
  applyAccent(); setTopbar(hubTarget());
  const row=(id,label,on)=>`<button class="btn ${on?'':'ghost'} block" id="${id}" style="text-align:left">${on?'✅':'⬜'} ${label}</button>`;
  render(`<div class="page">
    <h2 class="center">⚙️ Settings</h2>
    <div class="card">
      ${row('s-sound','Sound effects',S.settings.sound)}
      ${row('s-music','Background music',S.settings.music)}
      ${row('s-read','Read questions aloud',S.settings.read)}
      ${row('s-reduce','Calm mode (less motion)',S.settings.reduce)}
      <label class="small">Theme</label>
      <div class="grid three">
        <button class="tile ${S.settings.theme==='auto'?'sel':''}" data-th="auto" style="padding:10px">Auto</button>
        <button class="tile ${S.settings.theme==='light'?'sel':''}" data-th="light" style="padding:10px">☀️ Light</button>
        <button class="tile ${S.settings.theme==='dark'?'sel':''}" data-th="dark" style="padding:10px">🌙 Dark</button>
      </div>
    </div>
    <div class="card">
      <button class="btn ghost block" id="s-hero">🔄 Change Hero</button>
      <button class="btn ghost block" id="s-reset">🗑️ Start Over (new player)</button>
    </div>
  </div>`);
  const T=(k,fnExtra)=>{ document.getElementById('s-'+k).onclick=()=>{ S.settings[k]=!S.settings[k]; save(); fx('tap');
    if(fnExtra) fnExtra(); screenSettings(); }; };
  T('sound'); T('read'); T('reduce');
  document.getElementById('s-music').onclick=()=>{ S.settings.music=!S.settings.music; save(); fx('tap');
    if(S.settings.music) startMusic(); else stopMusic(); screenSettings(); };
  document.querySelectorAll('[data-th]').forEach(b=>b.onclick=()=>{ S.settings.theme=b.dataset.th; save(); applyTheme(); fx('tap'); screenSettings(); });
  document.getElementById('s-hero').onclick=()=>{ fx('tap'); onboard={}; screenCharacters(true); };
  document.getElementById('s-reset').onclick=()=>{ if(confirm('Start over? This clears your hero, gems, and badges.')){
    S=defaultSave(); save(); applyTheme(); fx('tap'); screenWelcome(); } };
}

/* ---------------- two-player ---------------- */
let tp=null;
function screenTwoSetup(){
  applyAccent(); setTopbar(screenHub);
  const dl=[['easy','🌸 Easy'],['medium','🦄 Medium'],['hard','👑 Hard']]
    .map(([k,l])=>`<button class="tile ${((tp&&tp.level)||S.settings.difficulty)===k?'sel':''}" data-l="${k}" style="padding:10px">${l}</button>`).join('');
  render(`<div class="page">
    <h2 class="center">👭 Two-Player Race</h2>
    <p class="lead center">Take turns. First to 7 correct wins! 🏁</p>
    <div class="card">
      <label class="small">Player 1</label><input id="p1" type="text" maxlength="10" value="${tp?esc(tp.n1):esc(S.profile?S.profile.name:'Ini')}">
      <label class="small">Player 2</label><input id="p2" type="text" maxlength="10" value="${tp?esc(tp.n2):'Friend'}">
      <label class="small">Level</label><div class="grid three" id="dl">${dl}</div>
      <button class="btn lg block" style="margin-top:12px" id="go">🏁 Start Race</button>
    </div>
  </div>`);
  let lvl=(tp&&tp.level)||S.settings.difficulty;
  document.querySelectorAll('#dl .tile').forEach(b=>b.onclick=()=>{ fx('tap'); lvl=b.dataset.l;
    document.querySelectorAll('#dl .tile').forEach(x=>x.classList.remove('sel')); b.classList.add('sel'); });
  document.getElementById('go').onclick=()=>{ fx('good');
    tp={ n1:document.getElementById('p1').value.trim()||'Player 1', n2:document.getElementById('p2').value.trim()||'Player 2',
         level:lvl, s1:0, s2:0, turn:1, goal:7 }; twoPlay(); };
}
function twoPlay(){
  setTopbar(screenHub);
  const saveDiff=S.settings.difficulty; S.settings.difficulty=tp.level;
  const q=makeQ(['add','sub','mul','count','science','reading','world']); tp.q=q; tp.locked=false;
  S.settings.difficulty=saveDiff;
  const who=tp.turn===1?tp.n1:tp.n2;
  const pos=(s)=>`calc(${Math.min(100,(s/tp.goal)*100)}% - ${Math.min(100,(s/tp.goal)*100)*0.28}px)`;
  render(`<div class="page">
    <div style="font-weight:800">${esc(tp.n1)} — ${tp.s1}/${tp.goal}</div>
    <div class="race"><span class="runner" style="left:${pos(tp.s1)}">🏇</span><span class="goal">🏁</span></div>
    <div style="font-weight:800">${esc(tp.n2)} — ${tp.s2}/${tp.goal}</div>
    <div class="race"><span class="runner" style="left:${pos(tp.s2)}">🏇</span><span class="goal">🏁</span></div>
    <div class="turn">${esc(who)}'s turn!</div>
    <div class="card">
      <div class="qwrap"><div class="question">${q.qhtml}</div></div>
      <div class="answers" id="answers">${q.options.map(o=>`<button class="ans" data-v="${esc(o)}">${esc(o)}</button>`).join('')}</div>
      <div class="feedback" id="fb" aria-live="polite" aria-atomic="true"></div>
      <div class="explain" id="ex" aria-live="polite" aria-atomic="true"></div>
    </div>
  </div>`);
  document.querySelectorAll('.ans').forEach(b=>b.onclick=()=>twoAnswer(b));
}
function twoAnswer(btn){
  if(tp.locked) return; tp.locked=true; const fb=document.getElementById('fb');
  const ok=btn.dataset.v===tp.q.answer;
  if(ok){ btn.classList.add('correct'); fx('good'); burst(5); if(tp.turn===1) tp.s1++; else tp.s2++;
    fb.textContent='Correct! 🎉';
    const w=tp.s1>=tp.goal?tp.n1:(tp.s2>=tp.goal?tp.n2:null);
    if(w){ setTimeout(()=>twoWin(w),700); return; }
  } else { btn.classList.add('wrong'); fx('oops');
    document.querySelectorAll('.ans').forEach(b=>{ if(b.dataset.v===tp.q.answer) b.classList.add('correct'); });
    fb.textContent='Oops! The answer is shown 👇';
    const ex=document.getElementById('ex'); ex.innerHTML=`💡 ${esc(tp.q.explain)}`; ex.classList.add('show'); }
  tp.turn=tp.turn===1?2:1;
  setTimeout(twoPlay, ok?1000:2800);
}
function twoWin(name){
  fx('win'); bigConfetti(); setTopbar(null);
  $modal().innerHTML=`<div class="box"><div style="font-size:72px">🏆</div><h2>${esc(name)} wins!</h2>
    <p class="lead">Great racing! 🏁</p>
    <div class="grid two"><button class="btn" id="rematch">🔁 Rematch</button><button class="btn ghost" id="home">🏠 Home</button></div></div>`;
  $modal().classList.add('show');
  document.getElementById('rematch').onclick=()=>{ fx('tap'); closeModal(); tp.s1=0; tp.s2=0; tp.turn=1; twoPlay(); };
  document.getElementById('home').onclick=()=>{ fx('tap'); closeModal(); screenHub(); };
}

/* ---------------- boot ---------------- */
function init(){ load(); applyTheme(); if(S.settings.music) startMusic();
  if(S.profile) screenHub(); else screenWelcome(); }
if(document.readyState==='loading') window.addEventListener('DOMContentLoaded', init); else init();
