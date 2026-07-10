# 📖 Ini's Quest

A Storybook-style learning-adventure game made with love for **Ini** 💛

**The quest is the whole point.** You choose who you are, enter that world, and are given a
big, inspiring quest. To move forward, you answer questions — math, reading, science, world
knowledge — and along the way you meet elders, parents, and friends and choose how to treat
them. Every chapter tells you what it achieves, and you earn rewards and perks you use on
the adventure.

**Play it:** https://victorkilanko.com/Ini/

---

## How to play
1. **Choose your character** — Engineer, Pirate, Explorer, Royal, Doctor, Lawyer, Leader, Astronaut.
2. **Choose your personality** — Dragon, Owl, Cat, Dog, Fox, Unicorn, Lion, Penguin (each gives a special power).
3. **Enter your name** and step into the world.
4. **Go on the quest.** Each chapter shows its goal ("gather the planks!") and you answer questions to complete it.
   - ✅ Right answers build the quest forward and earn 💎 gems.
   - ❌ Wrong answers gently show you *how to get it* — then you try again.
   - 💛 Values chapters ask how to treat elders, family, and friends — good choices earn 🌟 Honor Stars.
5. **Use your perks:** 🔦 Hint Torch, 🗺️ Skip Map, 🛡️ Shield, ⭐ Gem Boost — buy them in the Shop and use them on quests.
6. **Reach the finale** to win the big reward and a badge for your Trophy Room.

## Features
- 8 character worlds, each a complete signature quest with chapters, clues, and a big reward.
- Subjects: **Math** (add / subtract / multiply / divide, counting, shapes), **Reading**, **Science**, **World & Geography**.
- **All-round development:** warm values encounters (respect elders, help family, do chores, honesty, kindness, safety, manners).
- Two currencies: 💎 **Gems** (skills) and 🌟 **Honor Stars** (values). **Shop** for perks + companions.
- **Read-aloud** button on every question (great for emerging readers), music + sound toggles, calm mode.
- **Two-player race** mode. Saves your hero, gems, badges, and best streak. Works offline.
- Storybook look: warm paper tones, cozy "chapters," light + dark aware.

---

## Files (no build step — pure static site)
```
index.html   — page skeleton; loads styles.css, content.js, game.js
styles.css   — the Storybook design system (colors, type, components)
content.js   — ALL the game content (characters, quests, questions, values) ← edit this to grow the game
game.js      — the game engine (screens, question flow, perks, sounds)
```

## How to add more (edit `content.js`)
The top of `content.js` has a full recipe. In short:
- **Add a character/quest:** copy one `{...}` block in `CHARACTERS`, change the title/icon/goal/reward,
  and edit its `stages` (types: `skill`, `values`, `finale`). If you use a new `badge` id, add it to `BADGES`.
- **Add a question:** append `{ q, o:[four choices], a:'the right one', ex:'why' }` to `SCIENCE`, `READING`, or `WORLD`.
- **Add a values lesson:** append the same shape to `VALUES`.

After editing, save the file, commit, and push — the live site updates in about a minute.

Made for Ini by Dad. 💜
