/* ==========================================================================
   INI'S QUEST — QUEST RUNNER
   --------------------------------------------------------------------------
   Owns everything the platformer engine deliberately knows nothing about:
   segments, hearts, the pack, stations, questions and the revive flow.

   engine.js reports events -> this file decides what they mean.

   HEARTS: 3 per segment. A hit costs one and asks a question to get back up.
   Losing all three restarts THAT SEGMENT only — never the whole journey, and
   never the pack or the gems.
   ========================================================================== */

let J = null;   // live run

const HEARTS = 3;

/* ---------------- question dealer (no repeats) ---------------- */
function makeDealer(){
  const recent = [];
  return function deal(subjects){
    let q, guard = 0;
    do { q = makeQ(subjects); guard++; } while(guard < 14 && recent.includes(q.qhtml));
    recent.push(q.qhtml); if(recent.length > 18) recent.shift();
    return q;
  };
}

/* ---------------- start / resume ---------------- */
function startLevel(charId, resume){
  const c = charById(charId);
  S.profile.characterId = charId; save();
  applyAccent(c.accent);

  const lv = levelFor(c);
  J = { char:c, lv, si:0, pack:[], used:[], hearts:HEARTS, crashes:0,
        deal:makeDealer(), task:null, station:null, startedAt:Date.now() };

  if(resume && S.journey && S.journey.charId === charId){
    J.si   = S.journey.si   || 0;
    J.pack = S.journey.pack || [];
    J.used = S.journey.used || [];
    J.startedAt = Date.now() - (S.journey.elapsed || 0);
  } else {
    grantJourneyPerks();
  }
  mountWorld();
  beginSegment();
}

const PERK_CAP = 3;
const PERK_ITEM = { shield:'shield', map:'map', boost:'boost', hint:'torch' };
function grantJourneyPerks(){
  const item = PERK_ITEM[currentPerk()];
  if(item && S.inventory[item] < PERK_CAP){ S.inventory[item]++; save(); }
}

function saveJourney(){
  S.journey = { charId:J.char.id, si:J.si, pack:J.pack.slice(), used:J.used.slice(),
                elapsed: Date.now()-J.startedAt };
  save();
}
function clearJourney(){ S.journey = null; save(); }

function quitJourney(){
  ENG.stop();
  if(J && J.si < J.lv.segments.length) saveJourney(); else clearJourney();
  J = null; stopSpeaking();
  document.body.classList.remove('playing');
  screenHub();
}

/* ---------------- mount the play screen ---------------- */
function mountWorld(){
  setTopbar(quitJourney);
  render(`
    <div class="play">
      <div class="phud">
        <div class="hearts" id="hearts"></div>
        <div class="segname" id="segname"></div>
        <div class="pack" id="pack"></div>
      </div>
      <div class="objbar" id="objbar"></div>
      <div class="stage">
        <canvas id="cv" width="960" height="400" aria-label="Game world"></canvas>
        <div class="pad" id="pad">
          <div class="dpad">
            <button class="pbtn" data-k="left"  aria-label="Move left">◀</button>
            <button class="pbtn" data-k="right" aria-label="Move right">▶</button>
          </div>
          <div class="abtn">
            <button class="pbtn duck" data-k="duck" aria-label="Duck">⬇</button>
            <button class="pbtn jump" data-k="jump" aria-label="Jump">⬆</button>
          </div>
        </div>
      </div>
      <p class="keyhint">← → move · <b>Space</b> jump · <b>↓</b> duck · <b>E</b> use tool</p>
    </div>
    <div class="panel" id="panel" aria-live="polite"></div>`);
  document.body.classList.add('playing');

  ENG.mount(document.getElementById('cv'));
  ENG.on.hazard      = onHazard;
  ENG.on.station     = onStation;
  ENG.on.zoneBlocked = onZoneBlocked;
  ENG.on.zoneCleared = onZoneCleared;
  ENG.tryUseHeldTool = ()=>{ const t = J.pack.find(id=>!J.used.includes(id)); if(t) usePackTool(t); };
  bindPad();
  drawHUD();
}

/* on-screen controls: press-and-hold */
function bindPad(){
  document.querySelectorAll('.pbtn').forEach(b=>{
    const k = b.dataset.k;
    const on  = (e)=>{ e.preventDefault(); ENG.input[k] = true;  b.classList.add('down'); };
    const off = (e)=>{ e.preventDefault(); ENG.input[k] = false; b.classList.remove('down'); };
    b.addEventListener('pointerdown', on);
    b.addEventListener('pointerup', off);
    b.addEventListener('pointercancel', off);
    b.addEventListener('pointerleave', off);
  });
}

/* ---------------- HUD ---------------- */
function drawHUD(){
  const h = document.getElementById('hearts');
  if(h) h.innerHTML = Array.from({length:HEARTS},(_,i)=>
    `<span class="hrt ${i < J.hearts ? '' : 'gone'}">${i < J.hearts ? '❤️' : '🤍'}</span>`).join('');
  const n = document.getElementById('segname');
  if(n) n.textContent = `${J.si+1}/${J.lv.segments.length} · ${J.lv.segments[J.si].name}`;
  drawObjective();
  drawPack();
}

/* Always-visible "what am I doing and what do I get" strip. Ini could not tell
   what each stage was for, so this never leaves the screen during play. */
function drawObjective(){
  const el = document.getElementById('objbar'); if(!el) return;
  const seg = J.lv.segments[J.si], st = seg.station || {};
  /* blocked by a zone? the bar becomes a standing instruction until it's solved,
     because a toast can be missed and then she is stuck with no prompt */
  if(J.blocked){
    el.className = 'objbar urgent';
    el.innerHTML = `<span class="obj">⚠️ ${esc(J.blocked)}</span>`;
    return;
  }
  el.className = 'objbar';
  const prize =
      st.type === 'finale' ? `${J.lv.rewardIcon} ${J.lv.rewardName}`
    : st.award             ? `${TOOLS[st.award].icon} ${TOOLS[st.award].name}`
    : st.type === 'values' ? '🌟 an Honor Star'
    : '⭐ gems';
  el.innerHTML = `<span class="obj">🎯 ${esc(seg.objective || seg.name)}</span>
                  <span class="prize">🎁 Wins ${esc(prize)}</span>`;
}
function allTools(){
  return J.lv.segments.map(s=>s.station && s.station.award).filter(Boolean);
}
function drawPack(selectable){
  const el = document.getElementById('pack'); if(!el) return;
  el.innerHTML = allTools().map(id=>{
    const have = J.pack.includes(id), spent = J.used.includes(id), t = TOOLS[id];
    if(spent) return `<span class="ptool spent" title="${esc(t.name)} (used)">${t.icon}</span>`;
    if(!have) return `<span class="ptool empty">?</span>`;
    return `<button type="button" class="ptool have ${selectable?'pick':''}" data-tool="${id}"
              title="${esc(t.name)}">${t.icon}</button>`;
  }).join('');
  el.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>usePackTool(b.dataset.tool));
}

/* ---------------- segment flow ---------------- */
/* Restarting a segment resets its zones to uncleared — so a tool spent INSIDE
   this segment has to come back with them. Without this the fog returns but
   the Tide Map stays greyed out as "used", and the segment cannot be finished
   at all: no way forward, no tool to clear it. Same on resume, which also
   replays the segment from the top. */
function refreshSegmentTools(seg){
  (seg.zones || []).forEach(z=>{
    if(z.tool) J.used = J.used.filter(u => u !== z.tool);
  });
}

function beginSegment(){
  const seg = J.lv.segments[J.si];
  seg.theme = J.lv.theme;
  J.hearts = HEARTS; J.crashes = 0; J.atStation = false; J.blocked = null;
  refreshSegmentTools(seg);
  saveJourney();
  ENG.loadSegment(seg);
  drawHUD();
  const st = seg.station || {};
  const prize =
      st.type === 'finale' ? `${J.lv.rewardIcon} ${J.lv.rewardName}`
    : st.award             ? `${TOOLS[st.award].icon} ${TOOLS[st.award].name}`
    : st.type === 'values' ? '🌟 an Honor Star'
    : '⭐ gems';
  const needs = (seg.zones||[]).find(z=>z.tool);
  openPanel(`
    <div class="pico">${seg.icon}</div>
    <p class="kicker">Part ${J.si+1} of ${J.lv.segments.length}</p>
    <h3>${esc(seg.name)}</h3>
    <p class="ptext">${esc(seg.intro)}</p>
    <div class="brief">
      <div class="brow"><span class="bk">🎯 Your goal</span><span class="bv">${esc(seg.objective || seg.name)}</span></div>
      ${needs?`<div class="brow"><span class="bk">🎒 You'll need</span><span class="bv">${TOOLS[needs.tool].icon} ${esc(TOOLS[needs.tool].name)}</span></div>`:''}
      <div class="brow"><span class="bk">🎁 You'll win</span><span class="bv">${esc(prize)}</span></div>
    </div>
    <button class="btn lg block" id="go">Go! ➜</button>`, 'story');
  if(S.settings.read) speak(seg.intro);
  document.getElementById('go').onclick = ()=>{
    fx('tap'); closePanel(); ENG.start(); ENG.resume();
  };
}
function nextSegment(){
  J.si++;
  if(J.si >= J.lv.segments.length) return finishLevel();
  closePanel(); beginSegment();
}

/* ---------------- crash + revive ---------------- */
/* one line per hazard so the crash names the mistake — "you forgot to duck"
   teaches, "ouch" does not. Anything missing falls back to a generic pair. */
const CRASH_LINES = {
  pit:    ['Whoops!',  'You slipped off the edge!'],
  /* blockers */
  crate:  ['Bonk!',    'You ran straight into a crate!'],
  rock:   ['Thud!',    'That rock was solid!'],
  gear:   ['Clang!',   'You clattered into a great iron gear!'],
  brick:  ['Thump!',   'You tripped over a stack of bricks!'],
  cactus: ['Yeow!',    'That cactus was prickly!'],
  books:  ['Whump!',   'You knocked over a tower of books!'],
  bin:    ['Clatter!', 'You ran straight into the bin!'],
  statue: ['Donk!',    'That statue did not move an inch!'],
  meteor: ['Crunch!',  'You bumped a floating space rock!'],
  /* walkers */
  crab:   ['Nip!',     'The crab got your toes!'],
  ant:    ['Eek!',     'The workshop ant ran right under your feet!'],
  snake:  ['Hiss!',    'The snake was faster than you!'],
  mouse:  ['Squeak!',  'The palace mouse tripped you up!'],
  germ:   ['Uh oh!',   'A germ got past you!'],
  rat:    ['Scritch!', 'The archive rat darted across your path!'],
  goose:  ['Honk!',    'The park goose chased you off!'],
  rover:  ['Beep!',    'You walked into a little rover!'],
  /* floaters */
  jelly:  ['Zap!',     'The jellyfish stung you!'],
  bee:    ['Buzz!',    'The bee bumped you — try running under it!'],
  bat:    ['Flap!',    'A bat swooped down at you!'],
  spark:  ['Fizz!',    'A hot spark caught you!'],
  fly:    ['Bzzt!',    'That fly flew straight into you!'],
  paper:  ['Flap!',    'A page blew right into your face!'],
  drone:  ['Whirr!',   'The drone clipped you — duck lower or jump past!'],
  /* bars — all of these are duck-unders */
  beam:   ['Ouch!',    'You forgot to duck under the beam!'],
  chain:  ['Clank!',   'You forgot to duck under the chain!'],
  vine:   ['Swish!',   'You forgot to duck under the hanging vines!'],
  banner: ['Whoosh!',  'You forgot to duck under the low banner!'],
};
function onHazard(kind){
  J.hearts--; J.crashes++;
  drawHUD();
  if(J.hearts <= 0) return segmentFailed(kind);
  const [bang, why] = CRASH_LINES[kind] || ['Ouch!','That hurt!'];
  const q = J.deal(['add','sub','count']);
  J.revQ = q;
  openPanel(`
    <div class="pico pop">💥</div>
    <h3>${bang}</h3>
    <p class="ptext">${esc(why)} Solve this to get back on your feet!</p>
    <div class="qwrap"><div class="question">${q.qhtml}</div></div>
    <div class="center"><button class="readbtn" id="read">🔊 Read to me</button></div>
    <div class="answers">${q.options.map(o=>`<button class="ans" data-v="${esc(o)}">${esc(o)}</button>`).join('')}</div>
    <div class="feedback" id="fb" aria-live="polite" aria-atomic="true"></div>
    <div class="explain" id="ex" aria-live="polite" aria-atomic="true"></div>`, 'crash');
  wireRevive();
  if(S.settings.read) speak(q.say);
}
function wireRevive(){
  document.getElementById('read').onclick=()=>{ fx('tap'); speak(J.revQ.say); };
  document.querySelectorAll('.ans').forEach(b=>b.onclick=()=>{
    if(J.revLock) return; J.revLock = true;
    const ok = b.dataset.v === J.revQ.answer;
    S.stats.answered++;
    if(ok){
      S.stats.correct++; b.classList.add('correct'); fx('good'); burst(6); save();
      document.getElementById('fb').textContent = 'Up you get! 💪';
      setTimeout(()=>{ J.revLock=false; closePanel(); ENG.revive(); }, 850);
    } else {
      b.classList.add('wrong'); fx('oops');
      document.querySelectorAll('.ans').forEach(x=>{ if(x.dataset.v===J.revQ.answer) x.classList.add('correct'); });
      document.getElementById('fb').textContent = "Not quite — here's how 👇";
      const ex = document.getElementById('ex');
      ex.innerHTML = `💡 <b>How to get it:</b> ${esc(J.revQ.explain)}`; ex.classList.add('show');
      save();
      // math is a rescue, never a second punishment: give another one
      setTimeout(()=>{ J.revLock=false; onHazardRetry(); }, 3200);
    }
  });
}
function onHazardRetry(){
  const q = J.deal(['add','sub','count']); J.revQ = q;
  const box = document.querySelector('.panel .pbox');
  box.querySelector('.question').innerHTML = q.qhtml;
  box.querySelector('.answers').innerHTML = q.options.map(o=>`<button class="ans" data-v="${esc(o)}">${esc(o)}</button>`).join('');
  box.querySelector('#fb').textContent = 'Try this one!';
  box.querySelector('#ex').className = 'explain';
  wireRevive();
}
function segmentFailed(kind){
  const [bang, why] = CRASH_LINES[kind] || ['Ouch!','That hurt!'];
  openPanel(`
    <div class="pico">🌊</div>
    <h3>${bang}</h3>
    <p class="ptext">${esc(why)} The sea pushed you back to the start of <b>${esc(J.lv.segments[J.si].name)}</b> — but you keep everything in your pack. Try again!</p>
    <button class="btn lg block" id="go">Try again 💪</button>`, 'story');
  document.getElementById('go').onclick = ()=>{
    fx('tap'); J.hearts = HEARTS; J.crashes = 0;
    J.blocked = null; refreshSegmentTools(J.lv.segments[J.si]);
    saveJourney(); drawHUD(); drawPack(false);
    closePanel(); ENG.restartSegment();
  };
}

/* ---------------- zones ---------------- */
function onZoneBlocked(z){
  if(!z || z.cleared) return;
  J.blocked = z.hint || 'Something is blocking the way — try a tool from your pack!';
  drawObjective();
  if(!z.nagged){ z.nagged = true; drawPack(true); toast(J.blocked); fx('oops'); }
}
function onZoneCleared(z){
  J.blocked = null;
  drawObjective();
  toast(z.cleared_text || 'The way is clear!');
  drawPack(false);
}
function usePackTool(id){
  if(!J || !ENG.seg) return;
  if(J.gateSt && tryGateStation(id)) return;   // standing at a gate station
  const r = ENG.useTool(id);
  if(r === 'ok'){
    J.used.push(id); saveJourney(); drawPack(false);
  } else if(r === 'wrong'){
    toast('That one does not help here. Try another!');
  } else {
    toast('Nothing to use that on right now.');
  }
}
function toast(msg){
  let t = document.getElementById('toast');
  if(!t){ t = document.createElement('div'); t.id='toast'; t.className='toast'; document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('show');
  clearTimeout(t._h); t._h = setTimeout(()=>t.classList.remove('show'), 3200);
}

/* ---------------- stations ---------------- */
function onStation(st){
  if(J.atStation) return;      // never open a station twice (would double-award)
  J.atStation = true;
  J.station = st;
  if(st.type === 'tool')        stationTask(st);
  else if(st.type === 'gate')   stationGate(st);
  else if(st.type === 'values') stationValues(st);
  else                          finishLevel();
}

function stationTask(st){
  J.task = { st, queue:[], correct:0, locked:false };
  for(let i=0;i<st.count;i++) J.task.queue.push(J.deal(st.subjects));
  serveQuestion();
}
function helperHTML(){
  const t=(k)=>`<button type="button" class="tool" id="tool-${k}" data-n="${S.inventory[k]}"
      title="${esc(ITEMS[k].name)} — ${esc(ITEMS[k].desc)}"><span>${ITEMS[k].icon}</span><span class="cnt">${S.inventory[k]}</span></button>`;
  return `<div class="helpers"><span class="hlabel">Helpers</span>${t('torch')}${t('map')}${t('shield')}${t('boost')}</div>`;
}
function serveQuestion(){
  const t = J.task, st = t.st;
  if(!t.queue.length) return finishStation();
  t.locked = false; t.torched = false;
  const q = t.queue[0];
  const prize = st.award ? TOOLS[st.award] : null;
  const pips = Array.from({length:st.count},(_,i)=> i < t.correct ? '🟢' : '⚪').join('');
  openPanel(`
    <div class="ptop"><span class="pnode">${st.icon} ${esc(st.name)}</span>
      ${prize?`<span class="pprize">wins ${prize.icon} ${esc(prize.name)}</span>`:''}</div>
    <p class="ppurpose">${esc(st.purpose)}</p>
    <div class="pips">${pips} <span class="pipn">${t.correct} / ${st.count}</span></div>
    <div class="qwrap"><div class="question">${q.qhtml}</div></div>
    <div class="center"><button class="readbtn" id="read">🔊 Read to me</button></div>
    <div class="answers">${q.options.map(o=>`<button class="ans" data-v="${esc(o)}">${esc(o)}</button>`).join('')}</div>
    <div class="feedback" id="fb" aria-live="polite" aria-atomic="true"></div>
    <div class="explain" id="ex" aria-live="polite" aria-atomic="true"></div>
    ${helperHTML()}`, 'task');
  document.querySelectorAll('.ans').forEach(b=>b.onclick=()=>answerTask(b));
  document.getElementById('read').onclick=()=>{ fx('tap'); speak(q.say); };
  ['torch','map','shield','boost'].forEach(k=>{
    const el = document.getElementById('tool-'+k);
    if(el) el.onclick = ()=>useHelper(k);
  });
  if(S.settings.read) speak(q.say);
}
function useHelper(k){
  const t = J.task;
  if(k==='torch'){
    if(S.inventory.torch<=0 || t.locked || t.torched){ fx('oops'); return; }
    const wrong=[...document.querySelectorAll('.ans')].filter(b=>b.dataset.v!==t.queue[0].answer && !b.classList.contains('gone'));
    shuffle(wrong).slice(0,2).forEach(b=>b.classList.add('gone'));
    t.torched=true; S.inventory.torch--; save(); fx('tap'); bump('torch');
  } else if(k==='map'){
    if(S.inventory.map<=0 || t.locked){ fx('oops'); return; }
    S.inventory.map--; save(); fx('coin'); t.locked=true;
    t.queue.shift(); t.correct++; bump('map'); setTimeout(serveQuestion, 700);
  } else { fx('oops'); }   // shield/boost are streak perks; no streak at stations
}
function bump(k){ const el=document.getElementById('tool-'+k); if(el){ el.dataset.n=S.inventory[k]; el.querySelector('.cnt').textContent=S.inventory[k]; } }

function answerTask(btn){
  const t = J.task; if(t.locked) return; t.locked = true;
  const q = t.queue[0], fb = document.getElementById('fb');
  const ok = btn.dataset.v === q.answer;
  S.stats.answered++;
  if(ok){
    btn.classList.add('correct'); fx('good'); burst(5);
    S.stats.correct++; addGems(1);
    t.queue.shift(); t.correct++;
    fb.textContent = `${pick(['Great job','Well done','Yes','Brilliant','Superb'])}, ${S.profile.name}! +1 💎`;
    save(); setTimeout(serveQuestion, 900);
  } else {
    btn.classList.add('wrong'); fx('oops');
    document.querySelectorAll('.ans').forEach(b=>{ if(b.dataset.v===q.answer) b.classList.add('correct'); });
    fb.textContent = `Not quite — here's how 👇 (you'll see this one again)`;
    const ex = document.getElementById('ex');
    ex.innerHTML = `💡 <b>How to get it:</b> ${esc(q.explain)}`; ex.classList.add('show');
    t.queue.push(t.queue.shift());        // missed questions come back later
    save(); setTimeout(serveQuestion, 3400);
  }
}
function finishStation(){
  const st = J.task.st;
  const perfect = J.crashes === 0;
  let bonus = 0;
  if(perfect){ bonus = 5; addGems(bonus); }
  addGems(3);
  if(st.award && !J.pack.includes(st.award)) J.pack.push(st.award);
  saveJourney(); drawHUD(); fx('star'); burst(10);
  const prize = st.award ? TOOLS[st.award] : null;
  openPanel(`
    ${prize?`<div class="pico pop">${prize.icon}</div><p class="kicker">You won a tool!</p><h3>${esc(prize.name)}</h3>`
            :`<div class="pico pop">⭐</div><h3>Part complete!</h3>`}
    ${perfect?`<p class="perfect">✨ PERFECT — no hearts lost! +${bonus} 💎 bonus</p>`:''}
    ${prize?`<p class="ptext"><b>${esc(prize.use)}</b><br>It is in your pack up top — tap it when you need it.</p>`
           :`<p class="ptext">Well done — keep going!</p>`}
    <button class="btn lg block" id="go">Onward ➜</button>`, 'won');
  document.getElementById('go').onclick = ()=>{ fx('tap'); nextSegment(); };
}

function stationGate(st){
  drawPack(true);
  openPanel(`
    <div class="pico">${st.icon}</div>
    <h3>${esc(st.name)}</h3>
    <p class="ptext">${esc(st.prompt)}</p>
    <p class="pask">Tap the right tool in your pack up top!</p>
    <div class="feedback" id="fb" aria-live="polite" aria-atomic="true"></div>`, 'gate');
  J.gateSt = st;
  if(S.settings.read) speak(st.prompt);
}
/* gate stations are resolved by tapping the pack, which routes here */
function tryGateStation(id){
  const st = J.gateSt; if(!st) return false;
  if(id !== st.needs){
    const fb = document.getElementById('fb');
    if(fb) fb.textContent = st.wrongHint || 'That one will not work here.';
    fx('oops'); return true;
  }
  J.used.push(id); J.gateSt = null; fx('win'); burst(12); saveJourney(); drawPack(false);
  openPanel(`
    <div class="pico pop">${TOOLS[id].icon}</div>
    <h3>It worked!</h3>
    <p class="ptext">${esc(st.success)}</p>
    <button class="btn lg block" id="go">Onward ➜</button>`, 'won');
  document.getElementById('go').onclick = ()=>{ fx('tap'); nextSegment(); };
  return true;
}

function stationValues(st){
  const card = pick(VALUES); J.vcard = card; J.vlock = false;
  openPanel(`
    <div class="pico">${st.icon||'💛'}</div>
    <p class="kicker">${esc(st.name || 'A kind choice')}</p>
    ${st.purpose?`<p class="ppurpose">${esc(st.purpose)}</p>`:''}
    <div class="qwrap"><div class="question vq">${esc(card.q)}</div></div>
    <div class="center"><button class="readbtn" id="read">🔊 Read to me</button></div>
    <div class="answers">${card.o.map(o=>`<button class="ans vans" data-v="${esc(o)}">${esc(o)}</button>`).join('')}</div>
    <div class="feedback" id="fb" aria-live="polite" aria-atomic="true"></div>
    <div class="explain" id="ex" aria-live="polite" aria-atomic="true"></div>`, 'values');
  document.getElementById('read').onclick=()=>{ fx('tap'); speak(card.q); };
  document.querySelectorAll('.ans').forEach(b=>b.onclick=()=>{
    if(J.vlock) return; J.vlock = true;
    const ok = b.dataset.v === card.a;
    document.querySelectorAll('.ans').forEach(x=>{ if(x.dataset.v===card.a) x.classList.add('correct'); });
    if(ok){ b.classList.add('correct'); fx('star'); burst(6); addStars(1);
            document.getElementById('fb').textContent='🌟 +1 Honor Star!'; }
    else  { b.classList.add('wrong'); fx('oops');
            document.getElementById('fb').textContent='The kind choice is highlighted 💛'; }
    const ex=document.getElementById('ex'); ex.innerHTML=`💛 ${esc(card.ex)}`; ex.classList.add('show');
    setTimeout(nextSegment, ok?2400:3400);
  });
}

/* ---------------- finale ---------------- */
function finishLevel(){
  const lv = J.lv, c = J.char, st = J.station || {};
  const mins = Math.max(1, Math.round((Date.now()-J.startedAt)/60000));
  const rw = st.reward || {gems:12, badge:null};
  if(rw.gems) addGems(rw.gems);
  let fresh = false;
  if(rw.badge && !S.badges.includes(rw.badge)){ S.badges.push(rw.badge); fresh = true; }
  if(!S.completed.includes(lv.id)) S.completed.push(lv.id);
  clearJourney(); save();
  ENG.stop(); document.body.classList.remove('playing');
  fx('win'); bigConfetti(); stopSpeaking(); setTopbar(null);
  const badge = BADGES[rw.badge];
  $modal().innerHTML = `<div class="box">
    <div style="font-size:72px">${c.icon}</div>
    <p class="kicker">World Complete</p>
    <h2>You won ${esc(lv.rewardName)}!</h2>
    <div style="font-size:58px;margin:6px 0">${lv.rewardIcon}</div>
    <p class="lead">Amazing, ${esc(S.profile.name)}! You crossed the whole world in about ${mins} minute${mins>1?'s':''} and earned <b>+${rw.gems||0} 💎</b>.</p>
    ${badge?`<p style="font-weight:800;color:var(--accent)">${fresh?'🏅 New badge unlocked:':'🏅 Badge:'} ${badge.icon} ${esc(badge.name)}</p>`:''}
    <div class="grid two" style="margin-top:12px">
      <button class="btn" id="m-again">▶ New World</button>
      <button class="btn soft" id="m-trophy">🏆 Trophies</button>
    </div>
    <button class="btn ghost block" id="m-home" style="margin-top:8px">🏠 Home</button>
  </div>`;
  $modal().classList.add('show');
  document.getElementById('m-again').onclick=()=>{ fx('tap'); closeModal(); J=null; screenCharacters(false); };
  document.getElementById('m-trophy').onclick=()=>{ fx('tap'); closeModal(); J=null; screenTrophy(); };
  document.getElementById('m-home').onclick=()=>{ fx('tap'); closeModal(); J=null; screenHub(); };
}

/* ---------------- panel ---------------- */
function openPanel(html, cls){
  ENG.pause();
  const p = document.getElementById('panel');
  p.className = 'panel show ' + (cls||'');
  p.innerHTML = `<div class="pbox">${html}</div>`;
  const st = document.querySelector('.stage'); if(st) st.classList.add('dim');
}
function closePanel(){
  const p = document.getElementById('panel'); if(!p) return;
  p.className = 'panel'; p.innerHTML = '';
  const st = document.querySelector('.stage'); if(st) st.classList.remove('dim');
}
