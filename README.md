# 📖 Ini's Quest

A side-scrolling learning-adventure game made with love for **Ini** 💛

**It is a game you play, not a quiz you click through.** You choose who you are, enter that
world, and run, jump and duck your way across it. Fog rolls in and blinds you. Gates lock.
Caves go pitch black. Every part of the journey ends by winning a **tool**, and that tool is
what gets you past the obstacle in the *next* part. Math is how you get back up when you fall,
and how you earn the next tool — never a punishment.

**Play it:** https://victorkilanko.com/Ini/

---

## How to play
1. **Choose your character** — Engineer, Pirate, Explorer, Royal, Doctor, Lawyer, Leader, Astronaut.
2. **Choose your avatar** — an animal with a special power, or build a person.
3. **Enter your name** and step into the world.
4. **Run the world.** `←` `→` move, `Space` jumps, `↓` ducks, `E` uses a tool. On a tablet, use
   the on-screen pad.
   - 💥 Hit a crate, a crab or a pit and you lose a ❤️ — answer one question and you are back on
     your feet at the last safe spot.
   - 🎯 The bar above the world always says **what you are doing** and **what you will win**.
     If something blocks you, it turns red and stays red until you solve it.
   - 🌫️ Fog, 🕳️ darkness and 🔒 gates need the right tool from your pack. Tap it up top.
5. **Reach the station** at the end of each part, answer its questions, and **win the next tool**.
6. **Reach the finale** to win the big reward and a badge for your Trophy Room.

Lose all three hearts and you restart **that part only** — never the whole journey, and you keep
your pack and your gems.

## Features
- **8 hand-authored worlds, 48 segments** — each world is its own theme, its own hazards, and its
  own chain of four tools. A full world runs about 7–10 minutes.
- Subjects: **Math** (add / subtract / multiply / divide, counting, shapes), **Reading**,
  **Science**, **World & Geography**.
- **All-round development:** every world has a kindness beat — respect elders, help a scared
  child, be fair to everyone — that earns 🌟 Honor Stars.
- Two currencies: 💎 **Gems** (skills) and 🌟 **Honor Stars** (values). **Shop** for perks + companions.
- **Read-aloud** on every question, music + sound toggles, calm mode, forgiving jump physics
  (coyote time + input buffering) tuned for an 8-year-old.
- **Two-player race** mode. Saves your hero, gems, badges and your place in the journey. Works offline.

---

## The chain (the one rule that matters)

Every world reads as a single sentence, and the sentence has to close:

```
win 🗺️  →  fog eats 🗺️, win 🪸  →  gate eats 🪸, win 🔦  →  (kindness)
        →  dark eats 🔦, win 🗝️  →  final gate eats 🗝️  →  💰
```

**A segment that spends a tool without granting the next one soft-locks the game.** You would only
find out six minutes into a playthrough, so it is checked automatically instead:

```
node tools/validate-levels.js       # if you have node
open tools/validate.html            # otherwise — same checks, in the browser
```

It walks all eight chains and also catches pits wider than a jump, hazards floating over pits,
stations sitting over a hole, gates with nowhere to stand, and unknown tool or hazard names.
**Run it after touching `levels.js`.**

## Files (no build step — pure static site)
```
index.html   — page skeleton; loads the scripts below in order
styles.css   — the Storybook design system (colors, type, components)
content.js   — characters, quests, question banks, values cards
levels.js    — THE WORLDS: terrain, hazards, zones, tool chains  ← edit this to grow the game
engine.js    — the platformer: physics, collision, camera, drawing. Knows nothing about questions.
world.js     — the quest runner: hearts, the pack, stations, revives. Decides what engine events mean.
game.js      — screens, save file, question generators, shop, trophies, sounds
sw.js        — offline cache
tools/       — the level validator
```

The split matters: `engine.js` reports *"you hit a crab"* and *"you are blocked by a zone"*.
`world.js` decides that means *lose a heart, ask a question*. Keep it that way.

## How to add more

**A new question** — append `{ q, o:[four choices], a:'the right one', ex:'why' }` to `SCIENCE`,
`READING`, `WORLD` or `VALUES` in `content.js`.

**A new world** — add the character to `CHARACTERS` in `content.js`, then add a matching world to
`LEVELS` in `levels.js`. Copy an existing world and keep its shape:

- six segments: **tool → fog → gate → kindness → dark → finale**
- four tools in `TOOLS`, each with a `use:` line that says what it is for
- `seg({...})` builds the terrain for you — give it `length` and `pits:[x, ...]` and it guarantees
  the gaps are jumpable and every pit has a rescue platform
- hazards come from the roster at the bottom of `engine.js`, in four roles: **blocker** (jump it),
  **walker** (`patrol:[a,b]`, time it), **floater** (run under), **bar** (`duck:true`, duck it)

Then run the validator. If a character has no world, `buildLevel()` generates a playable one that
still honours the chain, so the game never breaks — but a hand-authored world is always better.

After editing, save, commit, and push — the live site updates in about a minute.

Made for Ini by Dad. 💜
