/* ==========================================================================
   LEVEL VALIDATOR
   --------------------------------------------------------------------------
   Every rule here exists because breaking it produced a game an 8-year-old
   could not finish. The chain rule especially: a segment that spends a tool
   without granting the next one soft-locks the whole world, and you only find
   out about it six minutes into a playthrough.

   Runs two ways, because the project has no build step and no node on the
   author's machine:

     node tools/validate-levels.js          (if node is installed)
     open tools/validate.html in a browser  (always works)
   ========================================================================== */
'use strict';

/* V_ prefix on purpose: this file is loaded as a classic script alongside
   engine.js, which already owns a top-level `PLAYER_W`. Two classic scripts
   declaring the same top-level const is a redeclaration SyntaxError that kills
   this whole file silently. */
const V_PLAYER_W = 32;
const V_MAX_GAP  = 118;        // a running jump clears ~128px; leave real margin
const V_STATION_X = len => len - 60;

function runLevelChecks(env){
  const { LEVELS, TOOLS, HAZARDS, CHARACTERS } = env;
  const out = [];
  let errors = 0, warnings = 0, segCount = 0;

  const log  = m => out.push({ kind:'log',  msg:m });
  const fail = (w,m) => { errors++;   out.push({ kind:'fail', msg:`[${w}] ${m}` }); };
  const warn = (w,m) => { warnings++; out.push({ kind:'warn', msg:`[${w}] ${m}` }); };

  /* is the whole span from..to sitting on one ground rectangle? */
  const solidSpan = (ground, from, to) =>
    ground.some(g => from >= g.x && to <= g.x + g.w);

  for(const key of Object.keys(LEVELS)){
    const lv = LEVELS[key];
    log(`\n${key} — ${lv.title}`);

    /* ---- the chain: what is in the pack at each point in the story ---- */
    const pack = new Set();
    let awarded = 0, spent = 0, hasFinale = false;

    lv.segments.forEach((s, i) => {
      segCount++;
      const at = `${key} #${i+1} ${s.id}`;

      /* -- zones spend tools -- */
      for(const z of (s.zones || [])){
        if(!z.tool){ fail(at, `zone "${z.type}" has no tool — nothing can clear it`); continue; }
        if(!TOOLS[z.tool]) fail(at, `zone needs unknown tool "${z.tool}"`);
        if(!pack.has(z.tool))
          fail(at, `zone needs "${z.tool}", which is not in the pack yet — SOFT-LOCK`);
        pack.delete(z.tool);
        spent++;
        if(!z.hint)         warn(at, 'zone has no hint — the player gets no standing instruction');
        if(!z.cleared_text) warn(at, 'zone has no cleared_text');
        if(z.from >= z.to)  fail(at, `zone from(${z.from}) >= to(${z.to})`);
        if(z.to > s.length) fail(at, 'zone runs past the end of the segment');
        if(z.type === 'gate' && !solidSpan(s.ground, z.from - V_PLAYER_W - 8, z.from))
          fail(at, `gate at ${z.from} has no solid ground to stand on in front of it`);
      }

      /* -- stations award them -- */
      const st = s.station;
      if(!st){ fail(at, 'segment has no station'); return; }
      if(st.type === 'tool'){
        if(!st.award)             fail(at, 'tool station awards nothing — the chain breaks here');
        else if(!TOOLS[st.award]) fail(at, `awards unknown tool "${st.award}"`);
        else { pack.add(st.award); awarded++; }
        if(!st.subjects || !st.subjects.length) fail(at, 'tool station has no subjects');
        if(!st.count)             fail(at, 'tool station has no question count');
        if(!st.purpose)           warn(at, 'tool station has no purpose line');
      } else if(st.type === 'finale'){
        hasFinale = true;
        if(i !== lv.segments.length - 1) fail(at, 'finale is not the last segment');
        if(!st.reward)                   fail(at, 'finale has no reward');
      } else if(st.type !== 'values'){
        fail(at, `unknown station type "${st.type}"`);
      }

      if(!s.objective) warn(at, 'no objective — the objective bar falls back to the name');
      if(!s.intro)     warn(at, 'no intro text');

      /* -- terrain -- */
      const sorted = s.ground.slice().sort((a,b)=>a.x-b.x);
      if(sorted[0].x !== 0) fail(at, 'ground does not start at x=0');
      for(let g = 1; g < sorted.length; g++){
        const edge = sorted[g-1].x + sorted[g-1].w;
        const gap  = sorted[g].x - edge;
        if(gap > V_MAX_GAP) fail(at, `pit of ${gap}px is wider than a jump (${V_MAX_GAP}px max)`);
        const covered = (s.platforms||[]).some(p => p.x >= edge && p.x + p.w <= sorted[g].x);
        if(!covered) warn(at, `pit at ${edge} has no rescue platform`);
      }
      const last = sorted[sorted.length - 1];
      if(last.x + last.w < s.length)
        fail(at, `ground ends at ${last.x+last.w} but the segment runs to ${s.length}`);
      if(!solidSpan(s.ground, V_STATION_X(s.length) - V_PLAYER_W, V_STATION_X(s.length)))
        fail(at, `station at ${V_STATION_X(s.length)} is over a pit`);

      /* -- hazards -- */
      for(const hz of (s.hazards || [])){
        const def = HAZARDS[hz.type];
        if(!def){ fail(at, `unknown hazard type "${hz.type}"`); continue; }
        const lo = hz.patrol ? hz.patrol[0] : hz.x;
        const hi = (hz.patrol ? hz.patrol[1] : hz.x) + def.w;
        if(!solidSpan(s.ground, lo, hi))
          fail(at, `${hz.type} at ${hz.x} (span ${lo}-${hi}) floats over a pit`);
        if(hi > s.length) fail(at, `${hz.type} at ${hz.x} sits past the end of the segment`);
        if(hz.patrol && hz.patrol[0] >= hz.patrol[1])
          fail(at, `${hz.type} patrol range is inverted`);
      }
    });

    /* ---- whole-world shape ---- */
    if(!hasFinale)        fail(key, 'world has no finale segment');
    if(pack.size)         warn(key, `tools won but never used: ${Array.from(pack).join(', ')}`);
    if(awarded !== spent) warn(key, `${awarded} tools awarded but ${spent} spent`);
    if(!lv.segments.some(s => s.station && s.station.type === 'values'))
      warn(key, 'no values stage — the world has no kindness beat');

    log('  chain: ' + lv.segments.map(s =>
      (s.zones||[]).map(z => '-' + (TOOLS[z.tool] ? TOOLS[z.tool].icon : '?')).join('') +
      (s.station && s.station.award ? '+' + TOOLS[s.station.award].icon : '')
    ).join(' → '));
  }

  /* ---- every character must have a world ---- */
  for(const c of (CHARACTERS || []))
    if(!LEVELS[c.id]) warn(c.id, 'no hand-authored world — falls back to buildLevel()');

  log(`\n${Object.keys(LEVELS).length} worlds, ${segCount} segments — ` +
      `${errors} error(s), ${warnings} warning(s)`);

  return { errors, warnings, segCount, out };
}

/* ---------------- browser entry ---------------- */
if(typeof window !== 'undefined'){
  window.validateLevels = () => runLevelChecks({
    LEVELS, TOOLS, HAZARDS, CHARACTERS,
  });
}

/* ---------------- node entry ---------------- */
if(typeof module !== 'undefined' && require.main === module){
  const fs = require('fs'), path = require('path'), vm = require('vm');
  const ROOT = path.join(__dirname, '..');

  const box = { console };
  vm.createContext(box);
  for(const f of ['content.js', 'levels.js'])
    vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), box, { filename:f });

  /* engine.js touches window on load, so lift out just the hazard table */
  const src = fs.readFileSync(path.join(ROOT, 'engine.js'), 'utf8');
  const from = src.indexOf('const HAZARDS');
  const hbox = { GROUND_Y:300 };
  vm.createContext(hbox);
  vm.runInContext(src.slice(from, src.indexOf('\n};', from) + 3), hbox);

  const r = runLevelChecks({
    LEVELS: box.LEVELS, TOOLS: box.TOOLS,
    HAZARDS: hbox.HAZARDS, CHARACTERS: box.CHARACTERS,
  });
  for(const l of r.out)
    (l.kind === 'fail' ? console.error : l.kind === 'warn' ? console.warn : console.log)(
      (l.kind === 'fail' ? '  ✗ ' : l.kind === 'warn' ? '  ! ' : '') + l.msg);
  process.exit(r.errors ? 1 : 0);
}
