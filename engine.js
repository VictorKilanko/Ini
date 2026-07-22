/* ==========================================================================
   INI'S QUEST — PLATFORMER ENGINE
   --------------------------------------------------------------------------
   Canvas side-scroller. Fixed 1/60 timestep, AABB collision, camera follow.
   Everything is drawn with emoji + shapes, so there are no image assets and
   it still works offline.

   The engine knows NOTHING about questions, gems or the pack. It reports
   events (hit a hazard, reached the station, blocked by a zone) through
   ENG.on.* and lets world.js decide what happens.

   Feel constants are at the top and are meant to be tuned by playtest —
   an 8-year-old needs a forgiving jump.
   ========================================================================== */

const VIEW_W = 960, VIEW_H = 400;    // logical units; canvas scales to fit
const GROUND_Y = 300;                // y of the ground surface

const F = {                          // ---- feel knobs ----
  grav:      0.62,
  runSpeed:  3.2,
  airControl:1.0,    // full speed in the air. Throttling this shortens every jump
                     // (~20% of its distance) and makes gaps feel unfair.
  jumpV:    -12.4,
  jumpCut:  -5.2,    // releasing early CLAMPS rise to this (clamp, never multiply —
                     // a per-frame multiply compounds and collapses the jump)
  maxFall:   14,
  coyote:    6,      // frames of grace after leaving a ledge
  buffer:    7,      // frames a jump press stays "remembered"
  hitInset:  0.16,   // shrink hazard boxes this much — generous for kids
  invuln:    90,     // frames of blinking safety after a revive
  fogSlow:   0.58,   // movement multiplier inside uncleared fog
};

const PLAYER_W = 32, PLAYER_H = 46, DUCK_H = 26;

const ENG = {
  canvas:null, ctx:null, dpr:1,
  input:{left:false,right:false,jump:false,duck:false},
  p:null, cam:0, seg:null, t:0,
  running:false, paused:false, raf:0, acc:0, last:0,
  shake:0, particles:[],
  on:{ hazard:()=>{}, station:()=>{}, zoneBlocked:()=>{}, zoneCleared:()=>{} },
};

/* ---------------- setup ---------------- */
ENG.mount = function(canvas){
  ENG.canvas = canvas; ENG.ctx = canvas.getContext('2d');
  ENG.resize();
  window.addEventListener('resize', ENG.resize);
  bindKeys();
};
ENG.resize = function(){
  const c = ENG.canvas; if(!c) return;
  const rect = c.getBoundingClientRect();
  ENG.dpr = Math.min(2, window.devicePixelRatio || 1);
  c.width  = Math.round(rect.width  * ENG.dpr);
  c.height = Math.round(rect.height * ENG.dpr);
};

/* ---------------- input ---------------- */
let keyboardSeen = false;
function bindKeys(){
  const set = (e, down)=>{
    const k = e.key;
    let hit = true;
    if(k==='ArrowLeft'||k==='a'||k==='A')       ENG.input.left = down;
    else if(k==='ArrowRight'||k==='d'||k==='D') ENG.input.right = down;
    else if(k===' '||k==='ArrowUp'||k==='w'||k==='W'){ ENG.input.jump = down; }
    else if(k==='ArrowDown'||k==='s'||k==='S')  ENG.input.duck = down;
    else if((k==='e'||k==='E') && down)         ENG.tryUseHeldTool();
    else hit = false;
    if(hit){
      e.preventDefault();
      if(!keyboardSeen){ keyboardSeen = true; document.body.classList.add('has-kb'); }
    }
  };
  window.addEventListener('keydown', e=>{ if(ENG.running && !ENG.paused) set(e,true); });
  window.addEventListener('keyup',   e=>{ if(ENG.running) set(e,false); });
}
/* world.js supplies this so E can use the currently-relevant pack tool */
ENG.tryUseHeldTool = ()=>{};

/* ---------------- load a segment ---------------- */
ENG.loadSegment = function(seg){
  ENG.seg = seg;
  ENG.cam = 0; ENG.t = 0; ENG.shake = 0; ENG.particles = [];
  /* Runtime zone state must be RESET, not inherited. Putting the defaults first
     lets a stale cleared:true survive, and because this writes back onto the
     shared level data the fog would stay cleared on every replay. */
  seg.zones = (seg.zones||[]).map(z=>Object.assign({}, z,
    { cleared:false, fade:0, announced:false, nagged:false }));
  ENG.p = { x:60, y:GROUND_Y-PLAYER_H, vx:0, vy:0, w:PLAYER_W, h:PLAYER_H,
            onGround:false, ducking:false, face:1, coyote:0, buffered:0,
            invuln:0, frozen:false, spawnX:60 };
  ENG.checkpoint = 60;
};

/* ---------------- loop ---------------- */
ENG.start = function(){
  if(ENG.running) return;
  ENG.running = true; ENG.paused = false; ENG.last = performance.now(); ENG.acc = 0;
  ENG.raf = requestAnimationFrame(ENG.frame);
};
ENG.stop = function(){ ENG.running = false; cancelAnimationFrame(ENG.raf); };
ENG.pause = function(){ ENG.paused = true; clearInput(); };
ENG.resume = function(){ if(!ENG.running) return; ENG.paused = false; ENG.last = performance.now(); ENG.acc = 0; };
function clearInput(){ ENG.input.left=ENG.input.right=ENG.input.jump=ENG.input.duck=false; }

ENG.frame = function(now){
  if(!ENG.running) return;
  ENG.raf = requestAnimationFrame(ENG.frame);
  let dt = now - ENG.last; ENG.last = now;
  if(dt > 100) dt = 100;                   // tab was backgrounded — don't tunnel
  if(!ENG.paused){
    ENG.acc += dt;
    while(ENG.acc >= 16.667){ ENG.step(); ENG.acc -= 16.667; }
  }
  ENG.draw();
};

/* ---------------- one physics step ---------------- */
ENG.step = function(){
  const p = ENG.p, seg = ENG.seg; if(!p || !seg) return;
  ENG.t++;
  if(p.invuln > 0) p.invuln--;
  if(ENG.shake > 0) ENG.shake--;
  if(p.frozen) return;

  const zone = activeZone();
  const slow = (zone && zone.type==='fog' && !zone.cleared) ? F.fogSlow : 1;

  /* --- horizontal --- */
  const accel = p.onGround ? 1 : F.airControl;
  let want = 0;
  if(ENG.input.left)  want -= 1;
  if(ENG.input.right) want += 1;
  p.ducking = ENG.input.duck && p.onGround;
  if(p.ducking) want *= 0.35;              // shuffle while ducking
  if(want !== 0) p.face = want > 0 ? 1 : -1;
  p.vx = want * F.runSpeed * slow * accel;

  /* keep the FEET planted when height changes. Shrinking from the top lifts the
     player off the floor, which clears onGround, which cancels the duck — a
     flip-flop that makes ducking under a beam impossible. */
  const wasH = p.h;
  p.h = p.ducking ? DUCK_H : PLAYER_H;
  if(p.h !== wasH) p.y += (wasH - p.h);

  /* --- jump: coyote time + input buffering --- */
  if(ENG.input.jump) p.buffered = F.buffer; else if(p.buffered > 0) p.buffered--;
  if(p.onGround) p.coyote = F.coyote; else if(p.coyote > 0) p.coyote--;
  if(p.buffered > 0 && p.coyote > 0 && !p.ducking){
    p.vy = F.jumpV; p.onGround = false; p.coyote = 0; p.buffered = 0;
    puff(p.x + p.w/2, p.y + p.h, 5);
    if(typeof fx === 'function') fx('tap');
  }
  if(!ENG.input.jump && p.vy < F.jumpCut) p.vy = F.jumpCut;         // variable height

  /* --- gravity --- */
  p.vy = Math.min(F.maxFall, p.vy + F.grav);

  /* --- move + collide --- */
  p.x += p.vx;
  if(p.x < 0) p.x = 0;
  const wall = blockingWall();
  if(wall !== null && p.x + p.w > wall){ p.x = wall - p.w; ENG.on.zoneBlocked(activeZone()); }

  p.y += p.vy;
  p.onGround = false;
  const feet = p.y + p.h;

  // solid ground rects
  for(const g of seg.ground){
    if(p.x + p.w > g.x && p.x < g.x + g.w && p.vy >= 0 && feet >= GROUND_Y && p.y < GROUND_Y){
      p.y = GROUND_Y - p.h; p.vy = 0; p.onGround = true;
    }
  }
  // one-way platforms (land only from above)
  for(const pf of (seg.platforms||[])){
    if(p.vy >= 0 && p.x + p.w > pf.x && p.x < pf.x + pf.w){
      const prevFeet = feet - p.vy;
      if(prevFeet <= pf.y && feet >= pf.y){ p.y = pf.y - p.h; p.vy = 0; p.onGround = true; }
    }
  }

  /* --- fell in a pit --- */
  if(p.y > VIEW_H + 60){ hit('pit'); return; }

  /* --- hazards --- */
  for(const hz of (seg.hazards||[])){
    if(hz.dead) continue;
    stepHazard(hz);
    if(p.invuln > 0) continue;
    const def = HAZARDS[hz.type]; if(!def) continue;
    if(def.duck && p.ducking) continue;      // ducking clears every low bar
    if(overlaps(p, hazardBox(hz))) { hit(hz.type); return; }
  }

  /* --- zone entry / station --- */
  if(zone && !zone.cleared && !zone.announced){ zone.announced = true; ENG.on.zoneBlocked(zone); }
  if(p.x + p.w >= seg.length - 60){ ENG.pause(); ENG.on.station(seg.station); }

  /* --- checkpoint: last safe ground we stood on --- */
  if(p.onGround && p.x > ENG.checkpoint) ENG.checkpoint = p.x;

  stepParticles();
};

function overlaps(p, b){
  return p.x + p.w > b.x && p.x < b.x + b.w && p.y + p.h > b.y && p.y < b.y + b.h;
}
function hazardBox(hz){
  const raw = HAZARDS[hz.type];
  const inset = raw.w * F.hitInset, insetY = raw.h * F.hitInset;
  return { x: hz.x + inset, y: (raw.y!=null?raw.y:GROUND_Y - raw.h) + insetY,
           w: raw.w - inset*2, h: raw.h - insetY*2 };
}
function stepHazard(hz){
  if(hz.patrol){
    hz.dir = hz.dir || 1;
    hz.x += 0.7 * hz.dir;
    if(hz.x <= hz.patrol[0]) hz.dir = 1;
    if(hz.x >= hz.patrol[1]) hz.dir = -1;
  }
}
function hit(kind){
  const p = ENG.p;
  p.frozen = true; ENG.shake = 18;
  if(typeof fx === 'function') fx('oops');
  puff(p.x + p.w/2, p.y + p.h/2, 12);
  ENG.pause();
  ENG.on.hazard(kind);
}
/* world.js calls this after the revive question is answered */
ENG.revive = function(){
  const p = ENG.p;
  p.x = Math.max(40, ENG.checkpoint - 40); p.y = GROUND_Y - PLAYER_H;
  p.vx = 0; p.vy = 0; p.frozen = false; p.invuln = F.invuln;
  ENG.resume();
};
ENG.restartSegment = function(){
  ENG.loadSegment(ENG.seg); ENG.resume();
};

/* ---------------- zones ---------------- */
function activeZone(){
  const p = ENG.p, seg = ENG.seg; if(!seg) return null;
  return (seg.zones||[]).find(z => p.x + p.w > z.from && p.x < z.to) || null;
}
function blockingWall(){
  const seg = ENG.seg; if(!seg) return null;
  for(const z of (seg.zones||[])){
    if(z.type === 'gate' && !z.cleared && ENG.p.x + ENG.p.w > z.from - 200) return z.from;
  }
  return null;
}
ENG.useTool = function(toolId){
  /* Accept the tool if the zone is active OR coming up within ~220px. Requiring
     the player to be strictly inside means tapping a tool while walking up to
     the fog silently does nothing, which reads as "my tool is broken". */
  const z = activeZone() || (ENG.seg.zones||[]).find(x=>
    !x.cleared && ENG.p.x + ENG.p.w > x.from - 220 && ENG.p.x < x.to);
  if(!z || z.cleared) return 'none';
  if(z.tool !== toolId){ ENG.shake = 12; if(typeof fx==='function') fx('oops'); return 'wrong'; }
  z.cleared = true;
  if(typeof fx === 'function') fx('win');
  for(let i=0;i<26;i++) puff(z.from + Math.random()*(z.to-z.from), 80 + Math.random()*220, 1);
  ENG.on.zoneCleared(z);
  return 'ok';
};

/* ---------------- particles ---------------- */
function puff(x,y,n){
  for(let i=0;i<n;i++) ENG.particles.push({x, y, vx:(Math.random()-.5)*2.4,
    vy:-Math.random()*2.2, life:26+Math.random()*18, r:2+Math.random()*3});
}
function stepParticles(){
  for(const q of ENG.particles){ q.x += q.vx; q.y += q.vy; q.vy += 0.06; q.life--; }
  ENG.particles = ENG.particles.filter(q=>q.life > 0);
}

/* ==========================================================================
   DRAW
   ========================================================================== */
/* Every hazard plays one of four ROLES, and the role is what the geometry
   encodes — the emoji is only costume. A world picks costumes that fit its
   story, so the same four things to learn carry across all eight worlds.

     blocker  sits on the ground .............. jump it
     walker   has a `patrol` range ............ time it, then jump it
     floater  hangs at head height ............ run under, or jump past
     bar      duck:true, low overhead ......... duck under it              */
const HAZARDS = {
  /* -- blockers -------------------------------------------------------- */
  crate:  { emoji:'📦', w:38, h:38 },
  rock:   { emoji:'🪨', w:36, h:34 },
  gear:   { emoji:'⚙️', w:36, h:36 },
  brick:  { emoji:'🧱', w:36, h:32 },
  cactus: { emoji:'🌵', w:32, h:40 },
  books:  { emoji:'📚', w:38, h:34 },
  bin:    { emoji:'🗑️', w:34, h:36 },
  statue: { emoji:'🗿', w:34, h:40 },
  meteor: { emoji:'☄️', w:36, h:34 },

  /* -- walkers (level data supplies `patrol:[minX,maxX]`) --------------- */
  crab:   { emoji:'🦀', w:34, h:28 },
  ant:    { emoji:'🐜', w:30, h:26 },
  snake:  { emoji:'🐍', w:36, h:26 },
  mouse:  { emoji:'🐭', w:30, h:26 },
  germ:   { emoji:'🦠', w:32, h:30 },
  rat:    { emoji:'🐀', w:34, h:26 },
  goose:  { emoji:'🦆', w:32, h:30 },
  rover:  { emoji:'🛸', w:36, h:24 },

  /* -- floaters -------------------------------------------------------- */
  jelly:  { emoji:'🪼', w:30, h:32, y:GROUND_Y-110 },
  bee:    { emoji:'🐝', w:30, h:28, y:GROUND_Y-108 },
  bat:    { emoji:'🦇', w:32, h:28, y:GROUND_Y-112 },
  spark:  { emoji:'✨', w:30, h:30, y:GROUND_Y-106 },
  fly:    { emoji:'🪰', w:28, h:26, y:GROUND_Y-110 },
  paper:  { emoji:'📄', w:28, h:32, y:GROUND_Y-108 },
  drone:  { emoji:'🛰️', w:36, h:28, y:GROUND_Y-114 },

  /* -- bars: must overlap a STANDING player (top y=254) but clear a DUCKING
     one (top y=274) — after the 16% hitbox inset. Sitting any higher makes
     ducking pointless, because a standing player slips underneath. ------- */
  beam:   { emoji:'🪵', w:74, h:36, y:GROUND_Y-64, duck:true },
  chain:  { emoji:'⛓️', w:74, h:36, y:GROUND_Y-64, duck:true },
  vine:   { emoji:'🌿', w:74, h:36, y:GROUND_Y-64, duck:true },
  banner: { emoji:'🎏', w:74, h:36, y:GROUND_Y-64, duck:true },

  pit:    { emoji:'',   w:0,  h:0 },
};

ENG.draw = function(){
  const ctx = ENG.ctx, seg = ENG.seg; if(!ctx || !seg) return;
  const c = ENG.canvas;
  const scale = c.width / VIEW_W;          // logical -> device
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  const viewH = c.height / scale;

  // camera follows the player, clamped to the segment
  const target = ENG.p.x + ENG.p.w/2 - VIEW_W/2;
  ENG.cam += (Math.max(0, Math.min(seg.length - VIEW_W, target)) - ENG.cam) * 0.16;
  let camX = ENG.cam, camY = 0;
  if(ENG.shake > 0){ camX += (Math.random()-.5)*ENG.shake*0.5; camY += (Math.random()-.5)*ENG.shake*0.5; }

  const th = seg.theme || {sky:['#7fd3e0','#cdeff4'], ground:'#e8d9a8', deep:'#1f8a94'};

  // sky
  const sky = ctx.createLinearGradient(0,0,0,viewH);
  sky.addColorStop(0, th.sky[0]); sky.addColorStop(1, th.sky[1]);
  ctx.fillStyle = sky; ctx.fillRect(0,0,VIEW_W,viewH);

  // parallax props
  drawProps(ctx, seg, camX, 0.35, 0.55, 26);
  drawProps(ctx, seg, camX, 0.65, 0.85, 34);

  ctx.save();
  ctx.translate(-camX + (camX - Math.floor(camX)) , camY);   // subpixel-stable

  drawGround(ctx, seg, th, viewH);
  drawPlatforms(ctx, seg, th);
  drawStation(ctx, seg);
  drawHazards(ctx, seg);
  drawParticles(ctx);
  drawPlayer(ctx);
  drawGates(ctx, seg);

  ctx.restore();

  drawZoneOverlay(ctx, seg, camX, viewH);
};

function drawProps(ctx, seg, camX, depth, alpha, size){
  ctx.save(); ctx.globalAlpha = alpha * 0.5; ctx.font = size+'px serif';
  ctx.textAlign = 'center';
  const props = (seg.theme && seg.theme.props) || ['🌴'];
  const off = camX * depth;
  for(let i=0;i<40;i++){
    const wx = i * 240 + (i*97 % 180);
    const sx = wx - off;
    if(sx < -80 || sx > VIEW_W + 80) continue;
    const p = props[(i*7) % props.length];
    const groundy = GROUND_Y - 4;
    ctx.fillText(p, sx, groundy - (i%3)*6);
  }
  ctx.restore();
}

function drawGround(ctx, seg, th, viewH){
  ctx.fillStyle = th.ground;
  for(const g of seg.ground){
    ctx.fillRect(g.x, GROUND_Y, g.w, viewH - GROUND_Y + 40);
    ctx.fillStyle = th.deep; ctx.fillRect(g.x, GROUND_Y, g.w, 6);   // grassy/wet lip
    ctx.fillStyle = th.ground;
  }
}
function drawPlatforms(ctx, seg, th){
  for(const pf of (seg.platforms||[])){
    ctx.fillStyle = th.ground; roundRect(ctx, pf.x, pf.y, pf.w, 14, 6); ctx.fill();
    ctx.fillStyle = th.deep;   ctx.fillRect(pf.x, pf.y, pf.w, 4);
  }
}
function drawHazards(ctx, seg){
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  for(const hz of (seg.hazards||[])){
    const d = HAZARDS[hz.type]; if(!d || !d.emoji) continue;
    const y = (d.y != null ? d.y : GROUND_Y - d.h);
    ctx.font = Math.round(d.h*1.15)+'px serif';
    ctx.fillText(d.emoji, hz.x + d.w/2, y + d.h);
  }
}
function drawStation(ctx, seg){
  const x = seg.length - 60;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 5; ctx.setLineDash([10,10]);
  ctx.beginPath(); ctx.moveTo(x, GROUND_Y); ctx.lineTo(x, GROUND_Y-150); ctx.stroke();
  ctx.restore();
  ctx.font = '40px serif'; ctx.textAlign='center';
  ctx.fillText(seg.station && seg.station.icon || '🚩', x, GROUND_Y - 158);
}
function drawGates(ctx, seg){
  for(const z of (seg.zones||[])){
    if(z.type !== 'gate') continue;
    const open = z.cleared;
    ctx.save();
    ctx.globalAlpha = open ? 0.15 : 1;
    ctx.fillStyle = '#6b5330';
    ctx.fillRect(z.from, GROUND_Y-160, 26, 160);
    ctx.font = '34px serif'; ctx.textAlign='center';
    ctx.fillText(open ? '🔓' : '🔒', z.from+13, GROUND_Y-170);
    ctx.restore();
  }
}
function drawPlayer(ctx){
  const p = ENG.p;
  if(p.invuln > 0 && Math.floor(ENG.t/4) % 2 === 0) return;   // blink
  const face = (typeof avatarEmoji === 'function' && typeof S !== 'undefined' && S.profile)
    ? avatarEmoji(S.profile.avatar) : '🧑';
  ctx.save();
  ctx.translate(p.x + p.w/2, p.y + p.h);
  if(p.face < 0) ctx.scale(-1,1);
  ctx.font = Math.round(p.h*1.12)+'px serif';
  ctx.textAlign = 'center';
  ctx.fillText(face, 0, 0);
  ctx.restore();
}
function drawParticles(ctx){
  ctx.save();
  for(const q of ENG.particles){
    ctx.globalAlpha = Math.max(0, q.life/44);
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, 6.284); ctx.fill();
  }
  ctx.restore();
}

/* fog / darkness — the bit that makes a zone something you FEEL */
function drawZoneOverlay(ctx, seg, camX, viewH){
  const p = ENG.p;
  for(const z of (seg.zones||[])){
    if(z.type === 'gate') continue;
    const inside = p.x + p.w > z.from - 120 && p.x < z.to + 120;
    const want = (inside && !z.cleared) ? 1 : 0;
    z.fade += (want - z.fade) * 0.06;
    if(z.fade < 0.01) continue;

    const px = p.x + p.w/2 - camX, py = p.y + p.h/2;
    if(z.type === 'fog'){
      /* No heavy uniform base fill — that greys out the player too and the
         radial hole can't undo it. The fog IS the gradient: clear in a bubble
         around you, thick further out.
         `tint` lets each world's murk be its own thing — sawdust, jungle mist,
         fever haze, nebula grit — while the mechanic stays identical. */
      const c = z.tint || [214,228,233], rgb = c[0]+','+c[1]+','+c[2];
      ctx.save();
      ctx.globalAlpha = 0.30 * z.fade; ctx.fillStyle = 'rgb('+rgb+')';
      for(let i=0;i<9;i++){
        const bx = ((i*300 + ENG.t*0.5) % (VIEW_W+400)) - 200;
        const by = 60 + (i*53 % 200);
        ctx.beginPath(); ctx.ellipse(bx, by, 150, 42, 0, 0, 6.284); ctx.fill();
      }
      const g = ctx.createRadialGradient(px, py, 105, px, py, 350);
      g.addColorStop(0,   'rgba('+rgb+',0)');
      g.addColorStop(0.55,'rgba('+rgb+','+(0.62*z.fade)+')');
      g.addColorStop(1,   'rgba('+rgb+','+(0.94*z.fade)+')');
      ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(0,0,VIEW_W,viewH);
      ctx.restore();
    } else if(z.type === 'dark'){
      ctx.save();
      const r = 150;
      const g = ctx.createRadialGradient(px, py, 20, px, py, r);
      g.addColorStop(0, 'rgba(5,6,18,0)');
      g.addColorStop(0.7, 'rgba(5,6,18,'+(0.72*z.fade)+')');
      g.addColorStop(1, 'rgba(5,6,18,'+(0.96*z.fade)+')');
      ctx.fillStyle = g; ctx.fillRect(0,0,VIEW_W,viewH);
      ctx.restore();
    }
  }
}

function roundRect(ctx,x,y,w,h,r){
  ctx.beginPath();
  ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath();
}
