/* ==========================================================================
   INI'S QUEST — LEVELS (playable world data)
   --------------------------------------------------------------------------
   A LEVEL is one character's world. It is a list of SEGMENTS.
   A SEGMENT is a stretch of terrain you run/jump/duck through, ending at a
   STATION (where the questions live).

   Coordinates: x runs left->right in world pixels. The ground surface is at
   y=300 and the view is 960x400 logical units (see engine.js).

     length    number         how far you run before the station
     pits      [x, x, ...]    a GAP_W-wide hole starts at each x; the builder
                              cuts the ground and drops a rescue platform in
     hazards   [{type,x,patrol?}]   see the HAZARDS roster in engine.js
     zones     [{type,from,to,tool}]  fog | dark | gate
     station   {type,...}     tool | values | finale

   ------------------------------ THE CHAIN ---------------------------------
   Every world is one sentence, and the sentence must close. Each segment
   SPENDS the tool won in the segment before it and WINS the next one:

     win A -> fog eats A, win B -> gate eats B, win C -> (kindness)
           -> dark eats C, win D -> final gate eats D -> the treasure

   A segment that consumes a tool without granting one soft-locks the game.
   `npm test` (tools/validate-levels.js) walks all eight chains and fails the
   build if any of them breaks. Run it after editing this file.
   ========================================================================== */

/* ---------- tools you win at stations and spend on the world ----------
   `use` tells the player WHAT IT IS FOR the moment they win it, so a tool in
   the pack is never a mystery.                                            */
const TOOLS = {
  /* pirate */
  'tide-map':    { icon:'🗺️', name:'Tide Map',       use:'Use it when you cannot see the way ahead.' },
  'coral-key':   { icon:'🪸', name:'Coral Key',      use:'Use it on a locked sea-gate.' },
  'lantern':     { icon:'🔦', name:'Lantern',        use:'Use it somewhere dark.' },
  'golden-key':  { icon:'🗝️', name:'Golden Key',     use:'Use it on the treasure chest.' },
  /* engineer */
  'tape':        { icon:'📏', name:'Measuring Tape', use:'Use it when you cannot see how far to go.' },
  'gear':        { icon:'⚙️', name:'Golden Gear',    use:'Use it on a machine that has jammed.' },
  'worklamp':    { icon:'💡', name:'Work Lamp',      use:'Use it somewhere dark.' },
  'bolt':        { icon:'🔩', name:'Last Bolt',      use:'Use it to lock the bridge into place.' },
  /* explorer */
  'compass':     { icon:'🧭', name:'Jungle Compass', use:'Use it when the path is hidden.' },
  'rope':        { icon:'🪢', name:'Sturdy Rope',    use:'Use it to cross a big gap.' },
  'firebrand':   { icon:'🔥', name:'Fire Torch',     use:'Use it somewhere dark.' },
  'feather':     { icon:'🪶', name:"Elder's Feather",use:'Use it at the sacred gate.' },
  /* royal */
  'candle':      { icon:'🕯️', name:'Wishing Candle', use:'Use it when magic mist blocks your eyes.' },
  'seal':        { icon:'🔖', name:'Royal Seal',     use:'Use it on a palace door.' },
  'crystal':     { icon:'🔮', name:'Glowing Crystal',use:'Use it somewhere dark.' },
  'jewel':       { icon:'💎', name:'The Last Jewel', use:'Use it to finish the crown.' },
  /* doctor */
  'chart':       { icon:'📋', name:'Patient Chart',  use:'Use it when you cannot tell who needs help.' },
  'keycard':     { icon:'🪪', name:'Ward Keycard',   use:'Use it on a locked hospital door.' },
  'penlight':    { icon:'🔦', name:'Pen Light',      use:'Use it somewhere dark.' },
  'cure':        { icon:'🧪', name:'The Cure',       use:'Use it to open the festival gate and heal the town.' },
  /* lawyer */
  'casefile':    { icon:'📁', name:'Case File',      use:'Use it when the story gets confusing.' },
  'truthbadge':  { icon:'🎖️', name:'Truth Badge',    use:'Use it when a guard blocks the way.' },
  'magnifier':   { icon:'🔍', name:'Magnifying Glass',use:'Use it somewhere dark.' },
  'gavel':       { icon:'🔨', name:"Judge's Gavel",  use:'Use it on the courtroom door.' },
  /* leader */
  'parkplan':    { icon:'📐', name:'The Park Plan',  use:'Use it when you cannot see the way ahead.' },
  'permit':      { icon:'📜', name:'Building Permit',use:'Use it on a locked worksite gate.' },
  'floodlight':  { icon:'🔦', name:'Flood Light',    use:'Use it somewhere dark.' },
  'greatseed':   { icon:'🌱', name:'The Great Seed', use:'Use it on the bare ground at the park gate.' },
  /* astronaut */
  'radar':       { icon:'📡', name:'Star Radar',     use:'Use it when space dust hides the stars.' },
  'powercell':   { icon:'🔋', name:'Power Cell',     use:'Use it when a door has no power.' },
  'helmetlight': { icon:'💡', name:'Helmet Light',   use:'Use it somewhere dark.' },
  'missionflag': { icon:'🚩', name:'Mission Flag',   use:'Use it at the top of the last ridge.' },
};

/* ==========================================================================
   TERRAIN BUILDER
   --------------------------------------------------------------------------
   Hand-typing ground rectangles is how you end up with a 300px gap nobody can
   jump. You give the builder the pit positions instead and it guarantees the
   two things that must always be true: the gap is jumpable, and there is a
   platform in it for the kid who mistimes the jump.
   ========================================================================== */
const GAP_W  = 96;    // a running jump clears ~128px, so 96 is comfortable
const PLAT_Y = 240;   // rescue platform height (apex of a full jump is ~130)

function terrain(len, pits){
  const ground = [], platforms = [];
  let x = 0;
  for(const px of (pits || [])){
    ground.push({ x, w: px - x });
    platforms.push({ x: px + (GAP_W - 72)/2, y: PLAT_Y, w: 72 });
    x = px + GAP_W;
  }
  ground.push({ x, w: len - x });
  return { ground, platforms };
}

/* seg({...}) -> a finished segment with ground + platforms filled in */
function seg(o){
  const t = terrain(o.length, o.pits);
  return Object.assign({}, o, { ground:t.ground, platforms:t.platforms });
}

/* ==========================================================================
   THE EIGHT WORLDS
   ========================================================================== */
const LEVELS = {

/* ==========================================================================
   1. PIRATE — Find the Lost Treasure
   ========================================================================== */
pirate: {
  id:'lost-treasure',
  title:'Find the Lost Treasure',
  goal:'A treasure is hidden on Rainbow Island. Cross the shore, part the fog, and find it!',
  rewardName:'the Chest of Rainbow Gold', rewardIcon:'💰',
  theme:{ sky:['#7fd3e0','#cdeff4'], ground:'#e8d9a8', deep:'#1f8a94', props:['🌴','🏝️','⛵','🌊'] },
  segments:[

    /* Teaching segment: a small hop, a pit, a crab to jump, a beam to duck.
       Everything here is deliberately gentle — this is where she learns the
       controls, so both the jump route and the platform route must work. */
    seg({ id:'harbour', name:'Salt Harbour', icon:'⛵',
      intro:'Your ship is loaded and the tide is right. Run along the harbour and find the harbourmaster!',
      objective:'Reach the harbourmaster at the end of the pier',
      length:2600, pits:[820, 1660],
      hazards:[
        { type:'crate', x:520 },                        // first easy jump
        { type:'crab',  x:1180, patrol:[1080,1380] },    // moving — must time it
        { type:'beam',  x:1980 },                        // first duck
        { type:'crate', x:2280 },
      ],
      station:{ type:'tool', icon:'🧭', name:'The Harbourmaster',
                purpose:'Count the barrels and crates so the ship carries the right load.',
                subjects:['add','sub','count'], count:3, award:'tide-map' } }),

    /* The showcase zone. You enter, everything greys out, you can only see a
       little way and you move slowly. Raising the Tide Map clears it. */
    seg({ id:'fogbank', name:'The Fog Bank', icon:'🌫️',
      intro:'A thick grey fog rolls in off the water. You can barely see your own boots...',
      objective:'Part the fog and reach the reef',
      length:2800, pits:[900, 1660],
      hazards:[
        { type:'rock',  x:600 },
        { type:'jelly', x:1240 },                        // floats — run under or jump past
        { type:'crab',  x:1900, patrol:[1840,2120] },
        { type:'beam',  x:2380 },
      ],
      zones:[ { type:'fog', from:260, to:2500, tool:'tide-map',
                hint:'The fog is too thick to see! Tap the 🗺️ Tide Map in your pack.',
                cleared_text:'You unroll the Tide Map and the fog rolls back before you!' } ],
      station:{ type:'tool', icon:'🪸', name:'The Coral Reef',
                purpose:'Count the coral and answer the reef questions to earn the key.',
                subjects:['count','shapes','science'], count:3, award:'coral-key' } }),

    seg({ id:'seagate', name:'The Sea Gate', icon:'🚪',
      intro:'A great stone gate stands across the channel, locked tight for a hundred years.',
      objective:'Unlock the sea-gate and sail on',
      length:2600, pits:[880, 1675],
      hazards:[
        { type:'crate', x:480 },
        { type:'crab',  x:1150, patrol:[1060,1330] },
        { type:'beam',  x:2050 },
      ],
      zones:[ { type:'gate', from:1500, to:1560, tool:'coral-key',
                hint:'The sea-gate is locked! Tap the 🪸 Coral Key in your pack.',
                cleared_text:'The Coral Key turns and the great gate swings open!' } ],
      station:{ type:'tool', icon:'🏮', name:'The Lamp Keeper',
                purpose:'Help the lamp keeper with her sums and she will lend you her light.',
                subjects:['add','sub','mul'], count:3, award:'lantern' } }),

    seg({ id:'crew', name:"Crew's Rest", icon:'🧑‍🤝‍🧑',
      intro:'Your crew have made camp on a quiet beach. There is stew, and a question of who eats first.',
      objective:'Reach your crew at the campfire',
      length:2200, pits:[900],
      hazards:[
        { type:'crab', x:520, patrol:[460,700] },
        { type:'beam', x:1500 },
      ],
      station:{ type:'values', icon:'🧑‍🤝‍🧑', name:'Share with the Crew',
                purpose:'A great captain is fair to everyone.' } }),

    seg({ id:'cave', name:'The Hidden Cave', icon:'🕳️',
      intro:'Behind a curtain of vines is a cave mouth. Inside it is pitch black.',
      objective:'Light the cave and find the code',
      length:2900, pits:[860, 1645],
      hazards:[
        { type:'rock', x:560 },
        { type:'crab', x:1200, patrol:[1120,1400] },
        { type:'beam', x:1950 },
        { type:'rock', x:2400 },
      ],
      zones:[ { type:'dark', from:300, to:2600, tool:'lantern',
                hint:'It is far too dark to see! Tap the 🔦 Lantern in your pack.',
                cleared_text:'You raise the Lantern and warm light fills the cave!' } ],
      station:{ type:'tool', icon:'🔐', name:'The Chest Code',
                purpose:'A number code is carved into the cave wall. Solve it to win the key.',
                subjects:['mul','div','sub'], count:3, award:'golden-key' } }),

    seg({ id:'cove', name:'Treasure Cove', icon:'💰',
      intro:'There it is — the treasure chest, sitting on the sand behind one last locked door!',
      objective:'Open the chest and win the treasure',
      length:2000, pits:[840],
      hazards:[
        { type:'crate', x:420 },
        { type:'crab',  x:1250, patrol:[1180,1450] },
      ],
      zones:[ { type:'gate', from:1650, to:1710, tool:'golden-key',
                hint:'One last locked door! Tap the 🗝️ Golden Key in your pack.',
                cleared_text:'The Golden Key turns with a deep CLUNK. The lid lifts...' } ],
      station:{ type:'finale', icon:'💰', name:'X Marks the Spot',
                reward:{ gems:15, badge:'treasure-finder' } } }),
  ]
},

/* ==========================================================================
   2. ENGINEER — Build the Great Bridge
   ========================================================================== */
engineer: {
  id:'great-bridge',
  title:'Build the Great Bridge',
  goal:'Two villages are split by a wide river. Gather the timber, light the tunnel, and raise the Great Bridge!',
  rewardName:'the Golden Gear Trophy', rewardIcon:'🏆',
  theme:{ sky:['#ffd9a8','#fff1dc'], ground:'#d8c39a', deep:'#c07a2b', props:['🌲','🏔️','🪵','🏗️'] },
  segments:[

    seg({ id:'timber', name:'The Timber Yard', icon:'🪵',
      intro:'The yard is stacked high with fresh-cut planks. Somewhere in here is your measuring tape.',
      objective:'Cross the yard and find the foreman',
      length:2600, pits:[800, 1640],
      hazards:[
        { type:'crate', x:500 },
        { type:'ant',   x:1150, patrol:[1050,1360] },
        { type:'chain', x:1960 },
        { type:'brick', x:2300 },
      ],
      station:{ type:'tool', icon:'📏', name:'The Foreman',
                purpose:'Count the planks and add up the load so nothing is wasted.',
                subjects:['add','sub','count'], count:3, award:'tape' } }),

    seg({ id:'sawdust', name:'The Sawdust Storm', icon:'🌫️',
      intro:'The big saw is running and the whole yard fills with swirling golden sawdust.',
      objective:'See through the sawdust and reach the machine shop',
      length:2800, pits:[880, 1650],
      hazards:[
        { type:'gear',  x:580 },
        { type:'spark', x:1230 },
        { type:'ant',   x:1880, patrol:[1820,2100] },
        { type:'chain', x:2360 },
      ],
      zones:[ { type:'fog', from:260, to:2500, tool:'tape', tint:[226,206,164],
                hint:'The sawdust is too thick to see! Tap the 📏 Measuring Tape in your pack.',
                cleared_text:'You measure the way ahead and stride straight through the dust!' } ],
      station:{ type:'tool', icon:'⚙️', name:'The Machine Shop',
                purpose:'Solve the shop puzzles to earn the golden gear.',
                subjects:['mul','count','shapes'], count:3, award:'gear' } }),

    seg({ id:'jammed', name:'The Jammed Gate', icon:'⚙️',
      intro:'A huge iron gate blocks the road. Its cogs have seized solid with rust.',
      objective:'Fix the gate machine and get through',
      length:2600, pits:[860, 1660],
      hazards:[
        { type:'brick', x:470 },
        { type:'ant',   x:1130, patrol:[1040,1310] },
        { type:'chain', x:2040 },
      ],
      zones:[ { type:'gate', from:1490, to:1550, tool:'gear',
                hint:'The gate machine is jammed! Tap the ⚙️ Golden Gear in your pack.',
                cleared_text:'The gear bites, the cogs turn, and the gate grinds open!' } ],
      station:{ type:'tool', icon:'💡', name:'The Lamp Bench',
                purpose:'Wire up the work lamp by solving the bench sums.',
                subjects:['add','sub','mul'], count:3, award:'worklamp' } }),

    seg({ id:'carpenter', name:'The Old Carpenter', icon:'👴',
      intro:'An old carpenter is struggling to carry his tools up the hill. Nobody else has stopped.',
      objective:'Reach the carpenter on the hill',
      length:2200, pits:[880],
      hazards:[
        { type:'ant',   x:540, patrol:[480,720] },
        { type:'chain', x:1520 },
      ],
      station:{ type:'values', icon:'👴', name:'Help the Old Carpenter',
                purpose:'A kind heart opens the workshop gate.' } }),

    seg({ id:'tunnel', name:'The Long Tunnel', icon:'🕳️',
      intro:'The road runs straight into the mountain. Inside, the tunnel is black as ink.',
      objective:'Light the tunnel and reach the far side',
      length:2900, pits:[840, 1630],
      hazards:[
        { type:'rock', x:540 },
        { type:'bat',  x:1210 },
        { type:'ant',  x:1900, patrol:[1820,2100] },
        { type:'rock', x:2420 },
      ],
      zones:[ { type:'dark', from:300, to:2600, tool:'worklamp',
                hint:'It is far too dark to see! Tap the 💡 Work Lamp in your pack.',
                cleared_text:'The work lamp buzzes on and the tunnel glows warm and yellow!' } ],
      station:{ type:'tool', icon:'🔩', name:'The Bolt Store',
                purpose:'Work out exactly how many bolts the bridge still needs.',
                subjects:['mul','div','sub'], count:3, award:'bolt' } }),

    seg({ id:'span', name:'The Great Bridge', icon:'🌉',
      intro:'The bridge stands finished — all but one last bolt, and one last locked barrier.',
      objective:'Fit the final bolt and open the bridge',
      length:2000, pits:[820],
      hazards:[
        { type:'gear', x:410 },
        { type:'ant',  x:1240, patrol:[1170,1440] },
      ],
      zones:[ { type:'gate', from:1640, to:1700, tool:'bolt',
                hint:'One bolt still missing! Tap the 🔩 Last Bolt in your pack.',
                cleared_text:'The bolt drives home. The bridge locks solid and the barrier lifts!' } ],
      station:{ type:'finale', icon:'🌉', name:'The Bridge Opens',
                reward:{ gems:15, badge:'bridge-builder' } } }),
  ]
},

/* ==========================================================================
   3. EXPLORER — Discover the Hidden Waterfall
   ========================================================================== */
explorer: {
  id:'hidden-waterfall',
  title:'Discover the Hidden Waterfall',
  goal:'Deep in the jungle hides a waterfall no one has ever mapped. Be the first to find it!',
  rewardName:'the Rainbow Waterfall Map', rewardIcon:'🌈',
  theme:{ sky:['#a8e6b8','#e3f7e6'], ground:'#bfe0a8', deep:'#2f9e57', props:['🌴','🌿','🌺','🦜'] },
  segments:[

    seg({ id:'trailhead', name:'Into the Jungle', icon:'🌿',
      intro:'The trail leaves the village and vanishes into green. Somewhere ahead is the old ranger hut.',
      objective:'Follow the trail to the ranger hut',
      length:2600, pits:[810, 1650],
      hazards:[
        { type:'rock',  x:510 },
        { type:'snake', x:1160, patrol:[1060,1370] },
        { type:'vine',  x:1970 },
        { type:'cactus',x:2290 },
      ],
      station:{ type:'tool', icon:'🧭', name:'The Ranger Hut',
                purpose:'Read the trail signs and count the markers to earn the compass.',
                subjects:['reading','add','count'], count:3, award:'compass' } }),

    seg({ id:'greenmist', name:'The Green Mist', icon:'🌫️',
      intro:'A warm green mist rises off the jungle floor and swallows the path whole.',
      objective:'Find the path through the mist',
      length:2800, pits:[890, 1655],
      hazards:[
        { type:'rock',  x:590 },
        { type:'bee',   x:1235 },
        { type:'snake', x:1890, patrol:[1830,2110] },
        { type:'vine',  x:2370 },
      ],
      zones:[ { type:'fog', from:260, to:2500, tool:'compass', tint:[186,222,190],
                hint:'The mist has hidden the path! Tap the 🧭 Jungle Compass in your pack.',
                cleared_text:'The needle swings north and the right path opens ahead of you!' } ],
      station:{ type:'tool', icon:'🪢', name:'The Rope Bridge Keeper',
                purpose:'Answer the river questions and she will trade you her strongest rope.',
                subjects:['count','shapes','science'], count:3, award:'rope' } }),

    seg({ id:'gorge', name:'The Deep Gorge', icon:'🌉',
      intro:'The ground simply stops. A gorge drops away into white water far below.',
      objective:'Rope the gorge and cross it',
      length:2600, pits:[870, 1665],
      hazards:[
        { type:'cactus',x:475 },
        { type:'snake', x:1140, patrol:[1050,1320] },
        { type:'vine',  x:2045 },
      ],
      zones:[ { type:'gate', from:1495, to:1555, tool:'rope',
                hint:'The gorge is far too wide to jump! Tap the 🪢 Sturdy Rope in your pack.',
                cleared_text:'You throw the rope, it bites on the far rock, and a bridge swings into place!' } ],
      station:{ type:'tool', icon:'🔥', name:'The Fire Circle',
                purpose:'Solve the puzzles at the fire circle to light a torch of your own.',
                subjects:['add','sub','mul'], count:3, award:'firebrand' } }),

    seg({ id:'elder', name:'The Village Elder', icon:'🧓',
      intro:'An elder sits at the edge of the forest. She has known these paths for eighty years.',
      objective:'Reach the elder at the forest edge',
      length:2200, pits:[890],
      hazards:[
        { type:'snake', x:530, patrol:[470,710] },
        { type:'vine',  x:1510 },
      ],
      station:{ type:'values', icon:'🧓', name:'Respect the Village Elder',
                purpose:'The elder knows the secret way. Show respect.' } }),

    seg({ id:'behind', name:'The Cave Behind the Falls', icon:'🕳️',
      intro:'Behind the crashing water is a cave mouth, and inside it the light dies completely.',
      objective:'Light the cave and reach the sacred gate',
      length:2900, pits:[850, 1640],
      hazards:[
        { type:'rock',  x:550 },
        { type:'bat',   x:1220 },
        { type:'snake', x:1895, patrol:[1815,2095] },
        { type:'rock',  x:2410 },
      ],
      zones:[ { type:'dark', from:300, to:2600, tool:'firebrand',
                hint:'It is far too dark to see! Tap the 🔥 Fire Torch in your pack.',
                cleared_text:'The torch flares and the cave walls dance with orange light!' } ],
      station:{ type:'tool', icon:'🪶', name:'The Carved Wall',
                purpose:'Read the carvings and solve their number riddle.',
                subjects:['mul','div','sub'], count:3, award:'feather' } }),

    seg({ id:'falls', name:'The Hidden Waterfall', icon:'🌈',
      intro:'You can hear it now — a roar like thunder, and rainbows in the spray beyond the last gate.',
      objective:'Open the sacred gate and map the falls',
      length:2000, pits:[830],
      hazards:[
        { type:'cactus',x:415 },
        { type:'snake', x:1245, patrol:[1175,1445] },
      ],
      zones:[ { type:'gate', from:1645, to:1705, tool:'feather',
                hint:'The sacred gate will only open for the elder\'s gift! Tap the 🪶 Feather in your pack.',
                cleared_text:'You hold up the feather and the carved gate swings wide.' } ],
      station:{ type:'finale', icon:'🌈', name:'The Hidden Waterfall',
                reward:{ gems:15, badge:'explorer' } } }),
  ]
},

/* ==========================================================================
   4. ROYAL — Restore the Crystal Crown
   ========================================================================== */
royal: {
  id:'crystal-crown',
  title:'Restore the Crystal Crown',
  goal:'The kingdom\'s Crystal Crown has lost its shine. Rebuild it and bring the light back!',
  rewardName:'the Shining Crystal Crown', rewardIcon:'✨',
  theme:{ sky:['#d9c2f0','#f2e9fb'], ground:'#e0d2ef', deep:'#8a4dc9', props:['🌹','🏰','✨','🕯️'] },
  segments:[

    seg({ id:'garden', name:'The Rose Garden', icon:'🌹',
      intro:'The palace roses have grown wild across the path. The gardener is somewhere at the far wall.',
      objective:'Cross the garden and find the gardener',
      length:2600, pits:[815, 1655],
      hazards:[
        { type:'statue',x:515 },
        { type:'mouse', x:1165, patrol:[1065,1375] },
        { type:'banner',x:1975 },
        { type:'books', x:2295 },
      ],
      station:{ type:'tool', icon:'🕯️', name:'The Royal Gardener',
                purpose:'Count the roses and answer wisely to earn a wishing candle.',
                subjects:['add','reading','count'], count:3, award:'candle' } }),

    seg({ id:'mist', name:'The Enchanted Mist', icon:'🌫️',
      intro:'A silver mist drifts down from the towers. It is old magic, and it does not want you here.',
      objective:'Burn away the mist and reach the jewel room',
      length:2800, pits:[885, 1645],
      hazards:[
        { type:'statue',x:585 },
        { type:'bat',   x:1225 },
        { type:'mouse', x:1885, patrol:[1825,2105] },
        { type:'banner',x:2365 },
      ],
      zones:[ { type:'fog', from:260, to:2500, tool:'candle', tint:[220,206,240],
                hint:'The magic mist is too thick! Tap the 🕯️ Wishing Candle in your pack.',
                cleared_text:'The candle flame steadies and the silver mist curls away from you!' } ],
      station:{ type:'tool', icon:'🔖', name:'The Jewel Room',
                purpose:'Count and sort the crown jewels to earn the royal seal.',
                subjects:['count','sub','shapes'], count:3, award:'seal' } }),

    seg({ id:'doors', name:'The Palace Doors', icon:'🚪',
      intro:'Two doors of black oak, twice your height, sealed since the crown went dark.',
      objective:'Open the palace doors',
      length:2600, pits:[865, 1670],
      hazards:[
        { type:'books', x:480 },
        { type:'mouse', x:1145, patrol:[1055,1325] },
        { type:'banner',x:2035 },
      ],
      zones:[ { type:'gate', from:1500, to:1560, tool:'seal',
                hint:'The doors are sealed! Tap the 🔖 Royal Seal in your pack.',
                cleared_text:'You press the seal to the wood and the great doors swing inward.' } ],
      station:{ type:'tool', icon:'🔮', name:'The Wise Library',
                purpose:'Learn the crown\'s magic from the library books.',
                subjects:['science','world','add'], count:3, award:'crystal' } }),

    seg({ id:'helpers', name:'The Palace Helpers', icon:'🙇',
      intro:'The cooks, sweepers and stable hands have worked all night. Nobody has said a word to them.',
      objective:'Reach the helpers in the great hall',
      length:2200, pits:[885],
      hazards:[
        { type:'mouse', x:535, patrol:[475,715] },
        { type:'banner',x:1515 },
      ],
      station:{ type:'values', icon:'🙇', name:'Thank the Palace Helpers',
                purpose:'A kind ruler treats everyone with respect.' } }),

    seg({ id:'vault', name:'The Crown Vault', icon:'🕳️',
      intro:'The vault stair spirals down and down, and the torches went out a century ago.',
      objective:'Light the vault and find the last jewel',
      length:2900, pits:[855, 1635],
      hazards:[
        { type:'statue',x:545 },
        { type:'bat',   x:1215 },
        { type:'mouse', x:1890, patrol:[1810,2090] },
        { type:'books', x:2415 },
      ],
      zones:[ { type:'dark', from:300, to:2600, tool:'crystal',
                hint:'It is far too dark to see! Tap the 🔮 Glowing Crystal in your pack.',
                cleared_text:'The crystal wakes in your hand and floods the vault with purple light!' } ],
      station:{ type:'tool', icon:'💎', name:'The Jewel Casket',
                purpose:'Solve the casket\'s number lock to win the final jewel.',
                subjects:['mul','div','sub'], count:3, award:'jewel' } }),

    seg({ id:'crowning', name:'The Crown Shines', icon:'✨',
      intro:'The crown waits on its cushion with one empty setting, behind one last sealed arch.',
      objective:'Set the last jewel and light the crown',
      length:2000, pits:[825],
      hazards:[
        { type:'statue',x:420 },
        { type:'mouse', x:1250, patrol:[1180,1450] },
      ],
      zones:[ { type:'gate', from:1650, to:1710, tool:'jewel',
                hint:'The arch needs the crown\'s missing stone! Tap the 💎 Last Jewel in your pack.',
                cleared_text:'The jewel slots home and the whole arch blazes with light!' } ],
      station:{ type:'finale', icon:'✨', name:'The Crown Shines',
                reward:{ gems:15, badge:'royal' } } }),
  ]
},

/* ==========================================================================
   5. DOCTOR — Cure the Town in Time
   ========================================================================== */
doctor: {
  id:'save-festival',
  title:'Cure the Town in Time',
  goal:'A sickness is spreading before the big festival. Find the cure and save the celebration!',
  rewardName:'the Golden Heart Award', rewardIcon:'❤️',
  theme:{ sky:['#ffc9d4','#ffeef1'], ground:'#f0d7dd', deep:'#d8455f', props:['🌸','🏥','💐','🚑'] },
  segments:[

    seg({ id:'rounds', name:'Morning Rounds', icon:'🩺',
      intro:'The ward is already busy and every bed has someone in it. Start your rounds.',
      objective:'Finish your rounds and reach the head nurse',
      length:2600, pits:[805, 1645],
      hazards:[
        { type:'bin',   x:505 },
        { type:'germ',  x:1155, patrol:[1055,1365] },
        { type:'banner',x:1965 },
        { type:'bin',   x:2285 },
      ],
      station:{ type:'tool', icon:'📋', name:'The Head Nurse',
                purpose:'Add up who needs help first and she will hand you the chart.',
                subjects:['add','sub','reading'], count:3, award:'chart' } }),

    seg({ id:'haze', name:'The Fever Haze', icon:'🌫️',
      intro:'The fever ward is thick with warm steam. You cannot tell one bed from the next.',
      objective:'See through the haze and reach the pharmacy',
      length:2800, pits:[875, 1650],
      hazards:[
        { type:'bin',   x:575 },
        { type:'fly',   x:1220 },
        { type:'germ',  x:1875, patrol:[1815,2095] },
        { type:'banner',x:2355 },
      ],
      zones:[ { type:'fog', from:260, to:2500, tool:'chart', tint:[244,214,222],
                hint:'You cannot tell who needs you! Tap the 📋 Patient Chart in your pack.',
                cleared_text:'You read the chart and suddenly you know exactly where to go!' } ],
      station:{ type:'tool', icon:'🪪', name:'The Pharmacy',
                purpose:'Measure the right amounts for each medicine.',
                subjects:['count','mul','sub'], count:3, award:'keycard' } }),

    seg({ id:'ward', name:'The Locked Ward', icon:'🚪',
      intro:'The far ward has been sealed since the sickness began. The lock blinks red.',
      objective:'Unlock the sealed ward',
      length:2600, pits:[855, 1660],
      hazards:[
        { type:'bin',   x:465 },
        { type:'germ',  x:1135, patrol:[1045,1315] },
        { type:'banner',x:2030 },
      ],
      zones:[ { type:'gate', from:1490, to:1550, tool:'keycard',
                hint:'The ward door is locked! Tap the 🪪 Ward Keycard in your pack.',
                cleared_text:'The lock blinks green and the ward door hisses open.' } ],
      station:{ type:'tool', icon:'🔦', name:'The Research Desk',
                purpose:'Answer the science questions that point to the cure.',
                subjects:['science','world','add'], count:3, award:'penlight' } }),

    seg({ id:'child', name:'A Scared Child', icon:'🧒',
      intro:'A small child sits alone outside the treatment room, trying very hard not to cry.',
      objective:'Reach the child in the waiting room',
      length:2200, pits:[875],
      hazards:[
        { type:'germ',  x:525, patrol:[465,705] },
        { type:'banner',x:1505 },
      ],
      station:{ type:'values', icon:'🧒', name:'Comfort a Scared Child',
                purpose:'A good doctor is gentle and kind.' } }),

    seg({ id:'store', name:'The Dark Store Room', icon:'🕳️',
      intro:'The last ingredient is in the old store room, and the store room has no windows at all.',
      objective:'Light the store room and mix the cure',
      length:2900, pits:[845, 1625],
      hazards:[
        { type:'bin',  x:535 },
        { type:'fly',  x:1205 },
        { type:'germ', x:1885, patrol:[1805,2085] },
        { type:'bin',  x:2405 },
      ],
      zones:[ { type:'dark', from:300, to:2600, tool:'penlight',
                hint:'It is far too dark to see! Tap the 🔦 Pen Light in your pack.',
                cleared_text:'The little light clicks on and the shelves come out of the dark!' } ],
      station:{ type:'tool', icon:'🧪', name:'The Mixing Bench',
                purpose:'Work out the exact doses and mix the cure.',
                subjects:['mul','div','sub'], count:3, award:'cure' } }),

    seg({ id:'festival', name:'The Festival Gate', icon:'🎉',
      intro:'The whole town is waiting behind the festival gate, and every one of them needs what you carry.',
      objective:'Reach the town and give out the cure',
      length:2000, pits:[815],
      hazards:[
        { type:'bin',  x:405 },
        { type:'germ', x:1235, patrol:[1165,1435] },
      ],
      zones:[ { type:'gate', from:1635, to:1695, tool:'cure',
                hint:'They will not open until they know you have it! Tap the 🧪 Cure in your pack.',
                cleared_text:'You hold up the cure and the festival gate swings open with a cheer!' } ],
      station:{ type:'finale', icon:'🎉', name:'The Festival Is Saved',
                reward:{ gems:15, badge:'healer' } } }),
  ]
},

/* ==========================================================================
   6. LAWYER — Win Justice for the Baker
   ========================================================================== */
lawyer: {
  id:'baker-justice',
  title:'Win Justice for the Baker',
  goal:'A kind baker has been blamed for something he did not do. Find the truth and win his case!',
  rewardName:'the Scales of Justice Trophy', rewardIcon:'🏆',
  theme:{ sky:['#b9c9ef','#e8eefb'], ground:'#d3dcf0', deep:'#3f5aa6', props:['🏛️','📚','⚖️','🕊️'] },
  segments:[

    seg({ id:'bakery', name:"The Baker's Shop", icon:'🥖',
      intro:'The bakery is shut and the ovens are cold. The baker has one week to prove he is innocent.',
      objective:'Search the shop and reach the baker',
      length:2600, pits:[810, 1650],
      hazards:[
        { type:'books', x:510 },
        { type:'rat',   x:1160, patrol:[1060,1370] },
        { type:'banner',x:1970 },
        { type:'bin',   x:2290 },
      ],
      station:{ type:'tool', icon:'📁', name:'The Baker',
                purpose:'Read his story carefully and work out what really happened.',
                subjects:['reading','world','add'], count:3, award:'casefile' } }),

    seg({ id:'paperstorm', name:'The Paper Storm', icon:'🌫️',
      intro:'A gust catches the record room and a thousand loose pages fill the air.',
      objective:'Get through the papers to the evidence table',
      length:2800, pits:[880, 1655],
      hazards:[
        { type:'books', x:580 },
        { type:'paper', x:1230 },
        { type:'rat',   x:1880, patrol:[1820,2100] },
        { type:'banner',x:2360 },
      ],
      zones:[ { type:'fog', from:260, to:2500, tool:'casefile', tint:[224,228,242],
                hint:'You have lost the thread of the story! Tap the 📁 Case File in your pack.',
                cleared_text:'You open the case file and the facts line up in front of you!' } ],
      station:{ type:'tool', icon:'🎖️', name:'The Evidence Table',
                purpose:'Add up the clues that prove the baker is telling the truth.',
                subjects:['add','sub','count'], count:3, award:'truthbadge' } }),

    seg({ id:'guard', name:'The Courthouse Guard', icon:'🚪',
      intro:'A guard stands across the courthouse steps. Nobody goes up without proof of who they are.',
      objective:'Get past the guard and into the courthouse',
      length:2600, pits:[860, 1665],
      hazards:[
        { type:'books', x:475 },
        { type:'rat',   x:1140, patrol:[1050,1320] },
        { type:'banner',x:2040 },
      ],
      zones:[ { type:'gate', from:1495, to:1555, tool:'truthbadge',
                hint:'The guard will not let you pass! Tap the 🎖️ Truth Badge in your pack.',
                cleared_text:'The guard studies your badge, nods once, and steps aside.' } ],
      station:{ type:'tool', icon:'🔍', name:'The Clerk\'s Window',
                purpose:'Answer the clerk\'s questions to borrow her magnifying glass.',
                subjects:['science','world','mul'], count:3, award:'magnifier' } }),

    seg({ id:'truth', name:'The Whole Truth', icon:'🤝',
      intro:'You have found something that helps your case — and something that does not. Both are true.',
      objective:'Reach the witness bench',
      length:2200, pits:[880],
      hazards:[
        { type:'rat',   x:530, patrol:[470,710] },
        { type:'banner',x:1510 },
      ],
      station:{ type:'values', icon:'🤝', name:'Tell the Whole Truth',
                purpose:'Justice needs honesty. Choose what is right.' } }),

    seg({ id:'archive', name:'The Dusty Archive', icon:'🕳️',
      intro:'The oldest records are in the basement archive, and the basement has one broken bulb.',
      objective:'Light the archive and find the proof',
      length:2900, pits:[850, 1630],
      hazards:[
        { type:'books', x:540 },
        { type:'bat',   x:1210 },
        { type:'rat',   x:1890, patrol:[1810,2090] },
        { type:'bin',   x:2410 },
      ],
      zones:[ { type:'dark', from:300, to:2600, tool:'magnifier',
                hint:'It is far too dark to read anything! Tap the 🔍 Magnifying Glass in your pack.',
                cleared_text:'You catch the last of the light in the glass and the old writing appears!' } ],
      station:{ type:'tool', icon:'🔨', name:'The Old Record',
                purpose:'Work out the dates and numbers that clear the baker\'s name.',
                subjects:['mul','div','sub'], count:3, award:'gavel' } }),

    seg({ id:'courtroom', name:'Justice Is Served', icon:'⚖️',
      intro:'The courtroom is full and the judge is waiting. Everything you found comes down to this.',
      objective:'Enter the courtroom and win the case',
      length:2000, pits:[820],
      hazards:[
        { type:'books', x:410 },
        { type:'rat',   x:1240, patrol:[1170,1440] },
      ],
      zones:[ { type:'gate', from:1640, to:1700, tool:'gavel',
                hint:'The courtroom door is shut! Tap the 🔨 Judge\'s Gavel in your pack.',
                cleared_text:'The gavel falls once and the courtroom doors open for you.' } ],
      station:{ type:'finale', icon:'🏆', name:'Justice Is Served',
                reward:{ gems:15, badge:'justice' } } }),
  ]
},

/* ==========================================================================
   7. LEADER — Build the Grand Park
   ========================================================================== */
leader: {
  id:'grand-park',
  title:'Build the Grand Park',
  goal:'Four towns cannot agree. Unite them and build one Grand Park that everyone can share!',
  rewardName:'the Key to the City', rewardIcon:'🗝️',
  theme:{ sky:['#a9d6f2','#e4f3fc'], ground:'#cfe4c9', deep:'#2f7fbf', props:['🌳','🏙️','🌷','🚌'] },
  segments:[

    seg({ id:'townhall', name:'Listen to the People', icon:'🗣️',
      intro:'Four towns, four long lists of what they want. Walk the streets and hear all of them.',
      objective:'Cross the four towns to the town hall',
      length:2600, pits:[800, 1645],
      hazards:[
        { type:'bin',   x:500 },
        { type:'goose', x:1150, patrol:[1050,1360] },
        { type:'vine',  x:1960 },
        { type:'brick', x:2280 },
      ],
      station:{ type:'tool', icon:'📐', name:'The Town Hall',
                purpose:'Read what each town needs and count the votes fairly.',
                subjects:['reading','world','count'], count:3, award:'parkplan' } }),

    seg({ id:'smog', name:'The Morning Smog', icon:'🌫️',
      intro:'Rush hour has filled the valley with grey smog. You cannot see the end of the street.',
      objective:'Find the worksite through the smog',
      length:2800, pits:[870, 1645],
      hazards:[
        { type:'brick', x:570 },
        { type:'drone', x:1215 },
        { type:'goose', x:1870, patrol:[1810,2090] },
        { type:'vine',  x:2350 },
      ],
      zones:[ { type:'fog', from:260, to:2500, tool:'parkplan', tint:[206,214,214],
                hint:'The smog has hidden the street! Tap the 📐 Park Plan in your pack.',
                cleared_text:'You spread the plan and every street falls into place in your head!' } ],
      station:{ type:'tool', icon:'📜', name:'The Planning Office',
                purpose:'Measure and count the plot to earn your building permit.',
                subjects:['count','shapes','add'], count:3, award:'permit' } }),

    seg({ id:'lot', name:'The Locked Lot', icon:'🚪',
      intro:'The old lot is fenced off with a chain and a sign: NO ENTRY WITHOUT A PERMIT.',
      objective:'Open the worksite gate',
      length:2600, pits:[850, 1655],
      hazards:[
        { type:'bin',   x:470 },
        { type:'goose', x:1130, patrol:[1040,1310] },
        { type:'vine',  x:2025 },
      ],
      zones:[ { type:'gate', from:1485, to:1545, tool:'permit',
                hint:'The worksite is locked! Tap the 📜 Building Permit in your pack.',
                cleared_text:'You show the permit, the chain comes off and the gate rolls back.' } ],
      station:{ type:'tool', icon:'🔦', name:'The Budget Table',
                purpose:'Add and subtract the budget so the park is paid for properly.',
                subjects:['add','sub','mul'], count:3, award:'floodlight' } }),

    seg({ id:'fair', name:'Be Fair to Everyone', icon:'🤝',
      intro:'Three towns want the playground on their side. The fourth town has not been asked at all.',
      objective:'Reach the meeting in the square',
      length:2200, pits:[870],
      hazards:[
        { type:'goose', x:520, patrol:[460,700] },
        { type:'vine',  x:1500 },
      ],
      station:{ type:'values', icon:'🤝', name:'Be Fair to Everyone',
                purpose:'A good leader treats all people fairly.' } }),

    seg({ id:'subway', name:'The Old Tunnel', icon:'🕳️',
      intro:'The park needs the old subway tunnel cleared, and nothing down there has worked in years.',
      objective:'Light the tunnel and clear the way',
      length:2900, pits:[840, 1620],
      hazards:[
        { type:'brick', x:530 },
        { type:'bat',   x:1200 },
        { type:'goose', x:1880, patrol:[1800,2080] },
        { type:'bin',   x:2400 },
      ],
      zones:[ { type:'dark', from:300, to:2600, tool:'floodlight',
                hint:'It is far too dark down here! Tap the 🔦 Flood Light in your pack.',
                cleared_text:'The flood light thumps on and the whole tunnel lights up white!' } ],
      station:{ type:'tool', icon:'🌱', name:'The Seed Store',
                purpose:'Work out how many trees the park needs to win the Great Seed.',
                subjects:['mul','div','sub'], count:3, award:'greatseed' } }),

    seg({ id:'opening', name:'The Grand Park Opens', icon:'🎊',
      intro:'Everything is built but the middle of the park, which is still bare brown earth.',
      objective:'Plant the Great Seed and open the park',
      length:2000, pits:[810],
      hazards:[
        { type:'brick', x:400 },
        { type:'goose', x:1230, patrol:[1160,1430] },
      ],
      zones:[ { type:'gate', from:1630, to:1690, tool:'greatseed',
                hint:'Nothing grows here yet! Tap the 🌱 Great Seed in your pack.',
                cleared_text:'The seed goes in, and a great tree rushes up and throws the gates wide!' } ],
      station:{ type:'finale', icon:'🎊', name:'The Grand Park Opens',
                reward:{ gems:15, badge:'leader' } } }),
  ]
},

/* ==========================================================================
   8. ASTRONAUT — Reach the New Planet
   ========================================================================== */
astronaut: {
  id:'new-planet',
  title:'Reach the New Planet',
  goal:'A brand-new planet is waiting to be discovered. Fly there and plant your flag!',
  rewardName:'the Explorer of Worlds Medal', rewardIcon:'🌟',
  theme:{ sky:['#2b2560','#5b57c9'], ground:'#4a4490', deep:'#8f8ae8', props:['⭐','🪐','🛰️','🌙'] },
  segments:[

    seg({ id:'launchpad', name:'The Launch Pad', icon:'🚀',
      intro:'Launch is in ten minutes and half the checks are still not done. Run the pad!',
      objective:'Finish the checks and reach the flight director',
      length:2600, pits:[825, 1660],
      hazards:[
        { type:'crate', x:525 },
        { type:'rover', x:1170, patrol:[1070,1380] },
        { type:'chain', x:1980 },
        { type:'meteor',x:2300 },
      ],
      station:{ type:'tool', icon:'📡', name:'The Flight Director',
                purpose:'Solve the countdown maths so the rocket can launch safely.',
                subjects:['sub','count','add'], count:3, award:'radar' } }),

    seg({ id:'nebula', name:'The Nebula Dust', icon:'🌫️',
      intro:'A cloud of glittering dust swallows the ship. Every window goes purple and blind.',
      objective:'Steer through the dust to the docking ring',
      length:2800, pits:[895, 1660],
      hazards:[
        { type:'meteor',x:595 },
        { type:'drone', x:1240 },
        { type:'rover', x:1895, patrol:[1835,2115] },
        { type:'chain', x:2375 },
      ],
      zones:[ { type:'fog', from:260, to:2500, tool:'radar', tint:[150,140,220],
                hint:'The dust has hidden the stars! Tap the 📡 Star Radar in your pack.',
                cleared_text:'The radar pings and a clear lane opens through the dust!' } ],
      station:{ type:'tool', icon:'🔋', name:'The Docking Ring',
                purpose:'Use world and science facts to dock the ship correctly.',
                subjects:['world','science','count'], count:3, award:'powercell' } }),

    seg({ id:'airlock', name:'The Sealed Airlock', icon:'🚪',
      intro:'The airlock is dead. No lights, no hum, and no way through without power.',
      objective:'Power the airlock and get outside',
      length:2600, pits:[875, 1670],
      hazards:[
        { type:'crate', x:485 },
        { type:'rover', x:1155, patrol:[1065,1335] },
        { type:'chain', x:2055 },
      ],
      zones:[ { type:'gate', from:1505, to:1565, tool:'powercell',
                hint:'The airlock has no power! Tap the 🔋 Power Cell in your pack.',
                cleared_text:'The cell clicks in, lights run around the frame, and the airlock opens.' } ],
      station:{ type:'tool', icon:'💡', name:'The Repair Bay',
                purpose:'Solve shape and number puzzles to repair the ship.',
                subjects:['shapes','mul','add'], count:3, award:'helmetlight' } }),

    seg({ id:'buddy', name:'A Fellow Astronaut', icon:'👩‍🚀',
      intro:'Another astronaut has drifted off the line and cannot reach the handrail on her own.',
      objective:'Reach your crewmate on the hull',
      length:2200, pits:[895],
      hazards:[
        { type:'rover', x:545, patrol:[485,725] },
        { type:'chain', x:1525 },
      ],
      station:{ type:'values', icon:'👩‍🚀', name:'Help a Fellow Astronaut',
                purpose:'In space, we always help each other.' } }),

    seg({ id:'crater', name:'The Crater Cave', icon:'🕳️',
      intro:'The landing site is inside a crater, and the crater floor never sees the sun.',
      objective:'Light the crater and find the flag',
      length:2900, pits:[865, 1650],
      hazards:[
        { type:'meteor',x:555 },
        { type:'drone', x:1225 },
        { type:'rover', x:1900, patrol:[1820,2100] },
        { type:'meteor',x:2425 },
      ],
      zones:[ { type:'dark', from:300, to:2600, tool:'helmetlight',
                hint:'It is far too dark to see! Tap the 💡 Helmet Light in your pack.',
                cleared_text:'Your helmet light snaps on and the crater walls shine silver!' } ],
      station:{ type:'tool', icon:'🚩', name:'The Landing Site',
                purpose:'Read the landing map and solve the final approach maths.',
                subjects:['reading','sub','div'], count:3, award:'missionflag' } }),

    seg({ id:'summit', name:'Plant the Flag', icon:'🪐',
      intro:'One ridge left. Over it is ground no person has ever stood on.',
      objective:'Climb the last ridge and plant the flag',
      length:2000, pits:[845],
      hazards:[
        { type:'meteor',x:425 },
        { type:'rover', x:1255, patrol:[1185,1455] },
      ],
      zones:[ { type:'gate', from:1655, to:1715, tool:'missionflag',
                hint:'This is the spot — but you need the flag! Tap the 🚩 Mission Flag in your pack.',
                cleared_text:'You drive the flag into the dust and the ridge opens onto a whole new world.' } ],
      station:{ type:'finale', icon:'🌟', name:'Plant the Flag',
                reward:{ gems:15, badge:'astronaut' } } }),
  ]
},

};

/* ==========================================================================
   LOOKUP
   ========================================================================== */
/* Every character in content.js has a hand-authored world above. If someone
   adds a ninth character and forgets the world, buildLevel() gives them a
   playable one that still honours the chain, rather than a broken game. */
function levelFor(char){
  return LEVELS[char.id] || buildLevel(char);
}

const FALLBACK_TOOLS = ['tape','gear','worklamp','bolt'];

function buildLevel(char){
  const q = char.quest;
  const skills = q.stages.filter(s => s.type === 'skill');
  const vals   = q.stages.find(s => s.type === 'values');
  const fin    = q.stages.find(s => s.type === 'finale');
  const T      = FALLBACK_TOOLS;
  const segs   = [];

  /* four skill stages -> win a tool, spend it, win the next... */
  skills.slice(0,4).forEach((s, i) => {
    const len = [2600, 2800, 2600, 2900][i];
    const o = {
      id:'seg'+i, name:s.name, icon:s.icon, intro:s.purpose, objective:s.purpose,
      length:len, pits:[820, 1650],
      hazards:[
        { type:i%2 ? 'rock' : 'crate', x:520 },
        { type:'crab', x:1150, patrol:[1060,1340] },
        { type:'beam', x:1950 },
      ],
      station:{ type:'tool', icon:s.icon, name:s.name, purpose:s.purpose,
                subjects:s.subjects, count:s.count, award:T[i] },
    };
    /* each stage after the first spends what the one before it won */
    if(i > 0){
      const kind = i === 2 ? 'gate' : (i === 1 ? 'fog' : 'dark');
      o.zones = [{ type:kind, from: kind==='gate' ? 1490 : 300,
                   to: kind==='gate' ? 1550 : len-400, tool:T[i-1],
                   hint:`The way is blocked! Tap the ${TOOLS[T[i-1]].icon} ${TOOLS[T[i-1]].name} in your pack.`,
                   cleared_text:'The way ahead opens!' }];
    }
    segs.push(seg(o));
  });

  if(vals) segs.splice(3, 0, seg({
    id:'values', name:vals.name, icon:vals.icon, intro:vals.purpose,
    objective:vals.purpose, length:2200, pits:[880],
    hazards:[ { type:'crab', x:530, patrol:[470,710] }, { type:'beam', x:1510 } ],
    station:{ type:'values', icon:vals.icon, name:vals.name, purpose:vals.purpose } }));

  /* the finale spends the last tool won */
  segs.push(seg({
    id:'finale', name: fin ? fin.name : 'The End', icon: fin ? fin.icon : '🏆',
    intro:'One last door stands between you and the end of your quest.',
    objective:'Open the last door and finish the quest',
    length:2000, pits:[830],
    hazards:[ { type:'crate', x:415 }, { type:'crab', x:1245, patrol:[1175,1445] } ],
    zones:[ { type:'gate', from:1645, to:1705, tool:T[3],
              hint:`One last locked door! Tap the ${TOOLS[T[3]].icon} ${TOOLS[T[3]].name} in your pack.`,
              cleared_text:'The last door swings open!' } ],
    station:{ type:'finale', icon: fin ? fin.icon : '🏆',
              name: fin ? fin.name : 'The End',
              reward: fin ? fin.reward : { gems:12 } } }));

  return { id:q.id, title:q.title, goal:q.goal, rewardName:q.rewardName,
           rewardIcon:q.rewardIcon, theme:LEVELS.pirate.theme, segments:segs, derived:true };
}

/* node --test / tools/validate-levels.js reaches in through this */
if(typeof module !== 'undefined' && module.exports){
  module.exports = { LEVELS, TOOLS, terrain, seg, levelFor, buildLevel, GAP_W };
}
