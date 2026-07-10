/* ==========================================================================
   INI'S QUEST — CONTENT (data only)
   --------------------------------------------------------------------------
   This file holds ALL the game's content. Editing it is how you grow the game.
   No programming needed beyond copying the shapes below.

   HOW TO ADD A CHARACTER (a new world + quest):
     1. Copy one whole {...} block inside CHARACTERS.
     2. Change id, title, icon, tagline, accent (a color), world.
     3. Rewrite quest.title, quest.goal, quest.rewardName, quest.rewardIcon.
     4. Edit the stages list. Stage types: 'skill', 'values', 'finale'.
        - skill: set name, icon, purpose, build (an emoji that grows),
                 subjects (list from: add sub mul div count shapes science reading world),
                 count (how many correct answers to clear it), reward:{gems:N}.
        - values: set name, icon, purpose, reward:{stars:N}. (Pulls a VALUES card.)
        - finale: set name, icon, reward:{gems:N, badge:'some-id'}.
     5. If you used a new badge id, add it to BADGES below.

   HOW TO ADD A QUESTION: append a {q, o:[four choices], a:'the right one', ex:'why'}
     to SCIENCE, READING, or WORLD.
   HOW TO ADD A VALUES CARD: append the same shape to VALUES.
   ========================================================================== */

/* ---------- personalities (the avatar you play AS) ---------- */
const PERSONALITIES = [
  { id:'dragon',  icon:'🐉', name:'Dragon',  trait:'Brave',    perk:'shield', perkText:'Starts each quest with a 🛡️ Shield.' },
  { id:'owl',     icon:'🦉', name:'Owl',     trait:'Wise',     perk:'hint',   perkText:'Gets a free 🔦 Torch each new chapter.' },
  { id:'cat',     icon:'🐱', name:'Cat',     trait:'Curious',  perk:'gems',   perkText:'Earns +1 bonus 💎 on every 3-answer streak.' },
  { id:'dog',     icon:'🐶', name:'Dog',     trait:'Loyal',    perk:'streak', perkText:'Keeps your 🔥 streak once after a slip-up.' },
  { id:'fox',     icon:'🦊', name:'Fox',     trait:'Clever',   perk:'map',    perkText:'Starts each quest with a 🗺️ Skip Map.' },
  { id:'unicorn', icon:'🦄', name:'Unicorn', trait:'Magical',  perk:'boost',  perkText:'Starts each quest with a ⭐ Gem Boost.' },
  { id:'lion',    icon:'🦁', name:'Lion',    trait:'Bold',     perk:'shield', perkText:'Starts each quest with a 🛡️ Shield.' },
  { id:'penguin', icon:'🐧', name:'Penguin', trait:'Cheerful', perk:'gems',   perkText:'Earns +1 bonus 💎 on every 3-answer streak.' },
];

/* ---------- perks/items you use DURING quests (bought with gems) ---------- */
const ITEMS = {
  torch:  { icon:'🔦', name:'Hint Torch', desc:'Removes two wrong answers.',                 cost:6,  cur:'gems' },
  map:    { icon:'🗺️', name:'Skip Map',   desc:'Skips a tricky question (counts as passed).', cost:8,  cur:'gems' },
  shield: { icon:'🛡️', name:'Shield',     desc:'Protects your streak from one wrong answer.', cost:8,  cur:'gems' },
  boost:  { icon:'⭐', name:'Gem Boost',  desc:'Doubles gems for the rest of the chapter.',  cost:10, cur:'gems' },
};

/* ---------- cosmetics (things you WEAR on your avatar, in two slots) ----------
   slot 'hat'   = worn on top of the head/face
   slot 'buddy' = a companion or mount beside you                                */
const COSMETICS = [
  { id:'crown',       icon:'👑', name:'Royal Crown',   cost:20, cur:'gems',  slot:'hat' },
  { id:'tophat',      icon:'🎩', name:'Top Hat',       cost:14, cur:'gems',  slot:'hat' },
  { id:'cap',         icon:'🧢', name:'Cool Cap',      cost:10, cur:'gems',  slot:'hat' },
  { id:'bow',         icon:'🎀', name:'Pretty Bow',    cost:8,  cur:'gems',  slot:'hat' },
  { id:'glasses',     icon:'🕶️', name:'Cool Shades',   cost:10, cur:'gems',  slot:'hat' },
  { id:'flower',      icon:'🌸', name:'Flower Crown',  cost:9,  cur:'gems',  slot:'hat' },
  { id:'halo',        icon:'😇', name:'Kindness Halo', cost:8,  cur:'stars', slot:'hat' },
  { id:'wings',       icon:'🕊️', name:'Angel Wings',   cost:12, cur:'stars', slot:'hat' },
  { id:'pet-cat',     icon:'🐱', name:'Pet Kitten',    cost:12, cur:'gems',  slot:'buddy' },
  { id:'pet-dog',     icon:'🐶', name:'Pet Puppy',     cost:12, cur:'gems',  slot:'buddy' },
  { id:'pet-unicorn', icon:'🦄', name:'Pet Unicorn',   cost:16, cur:'gems',  slot:'buddy' },
  { id:'pet-dragon',  icon:'🐉', name:'Pet Dragon',    cost:16, cur:'gems',  slot:'buddy' },
  { id:'cape',        icon:'🦸', name:'Hero Cape',     cost:18, cur:'gems',  slot:'buddy' },
  { id:'ship',        icon:'⛵', name:'Sailing Ship',  cost:24, cur:'gems',  slot:'buddy' },
  { id:'rocket',      icon:'🚀', name:'Rocket',        cost:30, cur:'gems',  slot:'buddy' },
  { id:'medal',       icon:'🏅', name:'Gold Medal',    cost:10, cur:'stars', slot:'buddy' },
];

/* ---------- avatar building blocks ----------
   Your avatar can be an Animal (above) OR a Human you build from these pieces.  */
const HUMAN_BASES = [
  { id:'girl',   icon:'👧', name:'Girl',   adult:false },
  { id:'boy',    icon:'👦', name:'Boy',    adult:false },
  { id:'person', icon:'🧑', name:'Person', adult:true },
  { id:'woman',  icon:'👩', name:'Woman',  adult:true },
  { id:'man',    icon:'👨', name:'Man',    adult:true },
];
const SKIN_TONES = [
  { id:'',     mod:'',   name:'Default' },
  { id:'light',mod:'🏻', name:'Light' },
  { id:'fair', mod:'🏼', name:'Fair' },
  { id:'medium',mod:'🏽',name:'Medium' },
  { id:'tan',  mod:'🏾', name:'Tan' },
  { id:'deep', mod:'🏿', name:'Deep' },
];
// hair pieces attach to grown-up bases (person/woman/man) via a joiner
const HAIR_STYLES = [
  { id:'',      piece:'',            name:'Default' },
  { id:'curly', piece:'‍🦱',   name:'Curly' },
  { id:'red',   piece:'‍🦰',   name:'Red' },
  { id:'white', piece:'‍🦳',   name:'White' },
  { id:'bald',  piece:'‍🦲',   name:'Bald' },
];
// the special powers an avatar can carry (animals get one automatically)
const POWERS = [
  { id:'shield', icon:'🛡️', name:'Brave',   text:'Start each quest with a Shield.' },
  { id:'hint',   icon:'🔦', name:'Wise',    text:'Get a free Torch each chapter.' },
  { id:'gems',   icon:'💎', name:'Lucky',   text:'+1 bonus gem on every 3-answer streak.' },
  { id:'streak', icon:'🔥', name:'Steady',  text:'Keep your streak once after a slip-up.' },
  { id:'map',    icon:'🗺️', name:'Clever',  text:'Start each quest with a Skip Map.' },
  { id:'boost',  icon:'⭐', name:'Magical', text:'Start each quest with a Gem Boost.' },
];

/* ---------- badges shown in the Trophy Room ---------- */
const BADGES = {
  'bridge-builder': { icon:'🏆', name:'Bridge Builder' },
  'treasure-finder':{ icon:'💰', name:'Treasure Finder' },
  'explorer':       { icon:'🌈', name:'Master Explorer' },
  'royal':          { icon:'👑', name:'Crown Restorer' },
  'healer':         { icon:'❤️', name:'Town Healer' },
  'justice':        { icon:'⚖️', name:'Champion of Justice' },
  'leader':         { icon:'🌳', name:'Great Leader' },
  'astronaut':      { icon:'🚀', name:'Star Voyager' },
};

/* ==========================================================================
   QUESTION BANKS  (multiple choice; 'a' must exactly match one of 'o')
   ========================================================================== */
const SCIENCE = [
  { q:'What do plants need to grow?',            o:['Sunlight ☀️','Candy 🍬','Toys 🧸','Rocks 🪨'], a:'Sunlight ☀️', ex:'Plants need sunlight, water, and air to grow big and strong!' },
  { q:'How many legs does a spider have?',        o:['8','6','4','2'], a:'8', ex:'Spiders have 8 legs — that is how they spin such big webs!' },
  { q:'What do bees make?',                       o:['Honey 🍯','Milk 🥛','Bread 🍞','Juice 🧃'], a:'Honey 🍯', ex:'Bees turn flower nectar into sweet honey!' },
  { q:'The Sun is a giant ___',                   o:['Star ⭐','Planet 🪐','Moon 🌙','Cloud ☁️'], a:'Star ⭐', ex:'The Sun is a huge, bright star that warms our Earth!' },
  { q:'Ice is frozen ___',                        o:['Water 💧','Milk 🥛','Juice 🧃','Air 🌬️'], a:'Water 💧', ex:'When water gets very cold it freezes into solid ice!' },
  { q:'Which animal can fly?',                    o:['Bird 🐦','Fish 🐟','Dog 🐕','Cow 🐄'], a:'Bird 🐦', ex:'Birds have wings and feathers that help them fly!' },
  { q:'What do we breathe to stay alive?',        o:['Air 🌬️','Sand 🏖️','Water 💧','Milk 🥛'], a:'Air 🌬️', ex:'We breathe air, which has the oxygen our bodies need!' },
  { q:'A baby frog is called a ___',              o:['Tadpole 🐸','Puppy 🐶','Chick 🐤','Calf 🐄'], a:'Tadpole 🐸', ex:'Baby frogs are tadpoles that live in water and grow legs!' },
  { q:'What part of a plant grows underground?',  o:['Roots 🌱','Flower 🌸','Leaf 🍃','Fruit 🍎'], a:'Roots 🌱', ex:'Roots grow down to drink water and hold the plant steady!' },
  { q:'Which one gives us light in the day?',     o:['The Sun ☀️','The Moon 🌙','A lamp 💡','A star ⭐'], a:'The Sun ☀️', ex:'The Sun lights up our daytime sky!' },
  { q:'What happens to water when it boils?',     o:['It turns to steam 💨','It freezes 🧊','It turns to ice','It disappears'], a:'It turns to steam 💨', ex:'Boiling water turns into steam, a kind of gas!' },
  { q:'Which sense do you use with your nose?',   o:['Smell 👃','Sight 👀','Hearing 👂','Taste 👅'], a:'Smell 👃', ex:'Your nose helps you smell flowers, food, and more!' },
  { q:'What do caterpillars turn into?',          o:['Butterflies 🦋','Bees 🐝','Birds 🐦','Ants 🐜'], a:'Butterflies 🦋', ex:'A caterpillar makes a cocoon and becomes a butterfly!' },
  { q:'Which of these is a source of power?',     o:['The wind 💨','A pillow','A shoe','A book'], a:'The wind 💨', ex:'Moving wind can spin turbines to make electricity!' },
];

const READING = [
  { q:'Which word is spelled correctly?',        o:['Cat','Kat','Catt','Cet'], a:'Cat', ex:'It is C-A-T, "Cat" — a furry pet that says meow!' },
  { q:'Which word is spelled correctly?',        o:['Dog','Dawg','Dogg','Dug'], a:'Dog', ex:'It is D-O-G, "Dog" — a friendly pet that says woof!' },
  { q:'What is the opposite of "big"?',           o:['Small','Tall','Fast','Loud'], a:'Small', ex:'The opposite of big is small — like a tiny mouse!' },
  { q:'What is the opposite of "up"?',            o:['Down','Left','Fast','Hot'], a:'Down', ex:'Up goes to the sky, down goes to the ground!' },
  { q:'Which word rhymes with "star"?',           o:['Car','Sun','Dog','Tree'], a:'Car', ex:'"Star" and "Car" share the -ar sound, so they rhyme!' },
  { q:'Which one is a color?',                    o:['Blue','Chair','Run','Happy'], a:'Blue', ex:'Blue is a color — like the sky and the sea!' },
  { q:'A baby dog is called a ___',               o:['Puppy','Kitten','Chick','Cub'], a:'Puppy', ex:'A baby dog is a puppy; a baby cat is a kitten!' },
  { q:'Which word is a fruit?',                   o:['Apple','Table','Shoe','Cloud'], a:'Apple', ex:'An apple is a yummy fruit that grows on trees!' },
  { q:'Which letter comes after B?',              o:['C','A','D','E'], a:'C', ex:'The alphabet goes A, B, C... so C comes after B!' },
  { q:'What is the opposite of "hot"?',           o:['Cold','Big','Fast','Green'], a:'Cold', ex:'Hot is like the sun, cold is like ice — opposites!' },
  { q:'Which word means more than one cat?',      o:['Cats','Cat','Catly','Cating'], a:'Cats', ex:'Adding an "s" makes "cats" — more than one!' },
  { q:'Which word starts with the same sound as "sun"?', o:['Sock','Ball','Milk','Tree'], a:'Sock', ex:'"Sun" and "Sock" both start with the S sound!' },
  { q:'Which word names something you wear on your head?', o:['Cap','Cup','Cop','Can'], a:'Cap', ex:'A "cap" is a soft hat you wear on your head!' },
  { q:'Which word is a describing word (adjective)?', o:['Shiny','Jump','Table','Run'], a:'Shiny', ex:'"Shiny" describes how something looks — like a shiny coin!' },
];

const WORLD = [
  { q:'How many continents are on Earth?',        o:['7','5','3','10'], a:'7', ex:'There are 7 continents, including Africa, Asia, and Europe!' },
  { q:'Which is the largest ocean?',              o:['Pacific','Atlantic','Indian','Arctic'], a:'Pacific', ex:'The Pacific Ocean is the biggest ocean on Earth!' },
  { q:'What is the tallest animal in the world?', o:['Giraffe','Elephant','Horse','Lion'], a:'Giraffe', ex:'The giraffe is the tallest animal, with a very long neck!' },
  { q:'What do you call a hot, sandy place with little rain?', o:['Desert','Forest','Ocean','Mountain'], a:'Desert', ex:'A desert is dry and sandy — like the Sahara!' },
  { q:'Which planet is the largest?',             o:['Jupiter','Earth','Mars','Mercury'], a:'Jupiter', ex:'Jupiter is the biggest planet in our solar system!' },
  { q:'Which animal is called the King of the Jungle?', o:['Lion','Tiger','Bear','Wolf'], a:'Lion', ex:'The mighty lion is called the King of the Jungle!' },
  { q:'What shape is planet Earth?',              o:['A ball (sphere)','A square','A flat plate','A star'], a:'A ball (sphere)', ex:'Earth is round like a giant ball!' },
  { q:'Where do penguins mostly live?',           o:['Cold places like Antarctica','Hot deserts','Jungles','Big cities'], a:'Cold places like Antarctica', ex:'Penguins love the cold, icy south!' },
  { q:'What do we use a map for?',                o:['To find our way','To eat','To sleep','To sing'], a:'To find our way', ex:'A map shows us where places are and how to get there!' },
  { q:'How many days are in one week?',           o:['7','5','10','12'], a:'7', ex:'A week has 7 days, from Sunday to Saturday!' },
  { q:'Which season comes after winter?',         o:['Spring','Summer','Fall','Night'], a:'Spring', ex:'After cold winter comes warm, flowery spring!' },
  { q:'What do bees live in?',                    o:['A hive','A stick nest','A water hole','A shell'], a:'A hive', ex:'Bees live together in a hive!' },
  { q:'What is a baby sheep called?',             o:['Lamb','Cub','Foal','Chick'], a:'Lamb', ex:'A baby sheep is a lamb!' },
  { q:'Which is the biggest animal in the sea?',  o:['Blue whale','Shark','Dolphin','Turtle'], a:'Blue whale', ex:'The blue whale is the largest animal on Earth!' },
];

/* ==========================================================================
   VALUES  (all-round character development — warm, gentle choices)
   ========================================================================== */
const VALUES = [
  { q:'You see Grandma carrying heavy bags. What do you do?',
    o:['Help her carry them','Walk past quickly','Pretend not to see','Tell her to hurry'],
    a:'Help her carry them', ex:'Helping our elders is kind and respectful. Wonderful! 💛' },
  { q:'Mom asked you to clean your room. What is best?',
    o:['Clean it right away','Say "later" and keep playing','Hide the mess under the bed','Ignore her'],
    a:'Clean it right away', ex:'Doing your chores helps your family and shows you are responsible. 🌟' },
  { q:'You accidentally broke a cup. What should you say?',
    o:['Tell the truth and say sorry','Blame someone else','Hide the pieces','Say nothing'],
    a:'Tell the truth and say sorry', ex:'Being honest is brave. Everyone makes mistakes! 💛' },
  { q:'A new kid has no one to play with. What do you do?',
    o:['Invite them to play','Laugh at them','Ignore them','Tell them to go away'],
    a:'Invite them to play', ex:'Being kind and welcoming makes the world happier. 🤗' },
  { q:'You found a wallet on the ground. What is right?',
    o:['Give it to a grown-up you trust','Keep the money','Hide it','Throw it away'],
    a:'Give it to a grown-up you trust', ex:'Returning what is not yours is honest and fair. 👏' },
  { q:'Your show is on but homework is not done. What is best?',
    o:['Do homework first, then watch','Skip the homework','Cry until you get your way','Copy a friend'],
    a:'Do homework first, then watch', ex:'Work first, then play — fun feels even better after! 📚' },
  { q:'Your little brother is crying. What do you do?',
    o:['Comfort him kindly','Tell him to be quiet','Walk away','Laugh at him'],
    a:'Comfort him kindly', ex:'Caring for your family, especially the little ones, is loving. 💗' },
  { q:'Someone says "thank you" to you. What do you say?',
    o:['You are welcome','Whatever','Nothing','Go away'],
    a:'You are welcome', ex:'Good manners help everyone feel respected. 🙏' },
  { q:'You are about to cross the road. What do you do first?',
    o:['Look both ways and hold a grown-up’s hand','Run across fast','Close your eyes','Look at your toy'],
    a:'Look both ways and hold a grown-up’s hand', ex:'Staying safe is smart. Always look both ways! 🚦' },
  { q:'Your teacher is speaking to the class. What is respectful?',
    o:['Listen quietly and pay attention','Chat with friends','Shout out','Put your head down'],
    a:'Listen quietly and pay attention', ex:'Respecting teachers helps you learn. 🍎' },
  { q:'You promised to feed your pet. What now?',
    o:['Feed your pet right away','Do it tomorrow','Let someone else do it','Forget about it'],
    a:'Feed your pet right away', ex:'Keeping promises and caring for pets shows you are dependable. 🐾' },
  { q:'You won a game and your friend lost. What do you say?',
    o:['Good game! You did great too','I am the best!','You are bad at this','Ha ha, I won!'],
    a:'Good game! You did great too', ex:'Being a kind winner is even better than winning. 🤝' },
];

/* ==========================================================================
   CHARACTERS  (each = a world + one complete signature quest)
   Stage subjects use these keys: add sub mul div count shapes science reading world
   ========================================================================== */
const CHARACTERS = [
  { id:'engineer', title:'Engineer', icon:'🛠️', tagline:'Build amazing things!', accent:'#c07a2b', world:'workshop',
    quest:{ id:'great-bridge', title:'Build the Great Bridge',
      goal:'Two villages are split by a wide river. Build the Great Bridge and bring them back together!',
      rewardName:'the Golden Gear Trophy', rewardIcon:'🏆',
      stages:[
        { type:'skill',  name:'Gather the Planks', icon:'🪵', build:'🪵', purpose:'Answer building questions to gather strong planks for the bridge.', subjects:['add','sub'], count:3, reward:{gems:3} },
        { type:'values', name:'Help the Old Carpenter', icon:'👴', purpose:'A kind heart opens the workshop gate.', reward:{stars:1} },
        { type:'skill',  name:'Measure the Beams', icon:'📐', build:'📏', purpose:'Solve measuring puzzles to cut the beams the right size.', subjects:['mul','count','shapes'], count:3, reward:{gems:3} },
        { type:'skill',  name:'Test the Design', icon:'🔬', build:'⚙️', purpose:'Answer science questions to make sure the bridge is safe.', subjects:['science','world'], count:3, reward:{gems:3} },
        { type:'skill',  name:'Raise the Bridge', icon:'🏗️', build:'🌉', purpose:'Solve the final math to lift the bridge into place.', subjects:['add','sub','mul'], count:3, reward:{gems:4} },
        { type:'finale', name:'The Bridge Opens', icon:'🌉', reward:{gems:10, badge:'bridge-builder'} },
      ]}},

  { id:'pirate', title:'Pirate', icon:'🏴‍☠️', tagline:'Sail the seven seas!', accent:'#1f8a94', world:'sea',
    quest:{ id:'lost-treasure', title:'Find the Lost Treasure',
      goal:'A treasure is hidden on Rainbow Island. Find it and share it fairly with your crew!',
      rewardName:'the Chest of Rainbow Gold', rewardIcon:'💰',
      stages:[
        { type:'skill',  name:'Set Sail', icon:'⛵', build:'🌊', purpose:'Read the map clues to steer out of the harbor.', subjects:['reading','add'], count:3, reward:{gems:3} },
        { type:'skill',  name:'Count the Doubloons', icon:'🪙', build:'🪙', purpose:'Count and add the gold coins to pay your crew.', subjects:['count','add','sub'], count:3, reward:{gems:3} },
        { type:'values', name:'Share with the Crew', icon:'🧑‍🤝‍🧑', purpose:'A great captain is fair to everyone.', reward:{stars:1} },
        { type:'skill',  name:'Navigate by the Stars', icon:'⭐', build:'🧭', purpose:'Use world knowledge to cross the wide sea.', subjects:['world','science'], count:3, reward:{gems:3} },
        { type:'skill',  name:'Crack the Treasure Code', icon:'🔐', build:'🗝️', purpose:'Solve the number code locking the treasure chest.', subjects:['mul','sub'], count:3, reward:{gems:4} },
        { type:'finale', name:'X Marks the Spot', icon:'💰', reward:{gems:10, badge:'treasure-finder'} },
      ]}},

  { id:'explorer', title:'Explorer', icon:'🧭', tagline:'Discover new places!', accent:'#2f9e57', world:'jungle',
    quest:{ id:'hidden-waterfall', title:'Discover the Hidden Waterfall',
      goal:'Deep in the jungle hides a magical waterfall no one has ever mapped. Be the first to find it!',
      rewardName:'the Rainbow Waterfall Map', rewardIcon:'🌈',
      stages:[
        { type:'skill',  name:'Into the Jungle', icon:'🌿', build:'🌿', purpose:'Read the trail signs to find the right path.', subjects:['reading','world'], count:3, reward:{gems:3} },
        { type:'skill',  name:'Cross the River', icon:'🐊', build:'🪨', purpose:'Add the stepping stones to cross the river safely.', subjects:['add','sub','count'], count:3, reward:{gems:3} },
        { type:'values', name:'Respect the Village Elder', icon:'🧓', purpose:'The elder knows the secret way. Show respect.', reward:{stars:1} },
        { type:'skill',  name:'Climb the Cliff', icon:'🧗', build:'⛏️', purpose:'Solve shape and math puzzles to find the hand-holds.', subjects:['shapes','mul','sub'], count:3, reward:{gems:3} },
        { type:'skill',  name:'Read the Secret Map', icon:'🗺️', build:'💧', purpose:'Use science and world facts to find the hidden falls.', subjects:['science','world'], count:3, reward:{gems:4} },
        { type:'finale', name:'The Hidden Waterfall', icon:'🌈', reward:{gems:10, badge:'explorer'} },
      ]}},

  { id:'royal', title:'Royal', icon:'👑', tagline:'Rule with kindness!', accent:'#8a4dc9', world:'castle',
    quest:{ id:'crystal-crown', title:'Restore the Crystal Crown',
      goal:'The kingdom’s magic Crystal Crown has lost its shine. Rebuild it and bring light back to the land!',
      rewardName:'the Shining Crystal Crown', rewardIcon:'✨',
      stages:[
        { type:'skill',  name:'The Royal Gate', icon:'🌹', build:'🌹', purpose:'Answer wisely to open the palace gates.', subjects:['add','reading'], count:3, reward:{gems:3} },
        { type:'skill',  name:'Count the Crown Jewels', icon:'💎', build:'💎', purpose:'Count and sort the jewels for the crown.', subjects:['count','sub','shapes'], count:3, reward:{gems:3} },
        { type:'values', name:'Thank the Palace Helpers', icon:'🙇', purpose:'A kind ruler treats everyone with respect.', reward:{stars:1} },
        { type:'skill',  name:'The Wise Library', icon:'📚', build:'📖', purpose:'Learn the crown’s magic with science and world facts.', subjects:['science','world'], count:3, reward:{gems:3} },
        { type:'skill',  name:'Forge the Crown', icon:'👑', build:'👑', purpose:'Solve the final math to set the last jewels.', subjects:['mul','add'], count:3, reward:{gems:4} },
        { type:'finale', name:'The Crown Shines', icon:'✨', reward:{gems:10, badge:'royal'} },
      ]}},

  { id:'doctor', title:'Doctor', icon:'🩺', tagline:'Help people feel better!', accent:'#d8455f', world:'hospital',
    quest:{ id:'save-festival', title:'Cure the Town in Time',
      goal:'A sickness is spreading before the big festival. Find the cure and save the celebration!',
      rewardName:'the Golden Heart Award', rewardIcon:'❤️',
      stages:[
        { type:'skill',  name:'Morning Rounds', icon:'🩺', build:'❤️', purpose:'Check on your patients by answering care questions.', subjects:['add','sub','reading'], count:3, reward:{gems:3} },
        { type:'skill',  name:'Mix the Medicine', icon:'💊', build:'💊', purpose:'Measure the right amounts for the medicine.', subjects:['count','mul','sub'], count:3, reward:{gems:3} },
        { type:'values', name:'Comfort a Scared Child', icon:'🧒', purpose:'A good doctor is gentle and kind.', reward:{stars:1} },
        { type:'skill',  name:'Discover the Cure', icon:'🔬', build:'🧪', purpose:'Answer science questions to find the cure.', subjects:['science','world'], count:3, reward:{gems:3} },
        { type:'skill',  name:'Heal the Town', icon:'🏥', build:'🏥', purpose:'Solve the last puzzles to give everyone the cure.', subjects:['add','mul'], count:3, reward:{gems:4} },
        { type:'finale', name:'The Festival Is Saved', icon:'🎉', reward:{gems:10, badge:'healer'} },
      ]}},

  { id:'lawyer', title:'Lawyer', icon:'⚖️', tagline:'Stand up for what is fair!', accent:'#3f5aa6', world:'court',
    quest:{ id:'baker-justice', title:'Win Justice for the Baker',
      goal:'A kind baker has been blamed for something he did not do. Find the truth and win the case!',
      rewardName:'the Scales of Justice Trophy', rewardIcon:'🏆',
      stages:[
        { type:'skill',  name:'Read the Case', icon:'📜', build:'📜', purpose:'Read carefully to understand what really happened.', subjects:['reading','world'], count:3, reward:{gems:3} },
        { type:'skill',  name:'Gather the Evidence', icon:'🔍', build:'🔍', purpose:'Add up the clues that prove the truth.', subjects:['add','sub','count'], count:3, reward:{gems:3} },
        { type:'values', name:'Tell the Whole Truth', icon:'🤝', purpose:'Justice needs honesty. Choose what is right.', reward:{stars:1} },
        { type:'skill',  name:'Question the Witnesses', icon:'🗣️', build:'🧩', purpose:'Use science and world facts to check the story.', subjects:['science','world'], count:3, reward:{gems:3} },
        { type:'skill',  name:'Make Your Case', icon:'⚖️', build:'⚖️', purpose:'Solve the final puzzles to convince the judge.', subjects:['mul','sub'], count:3, reward:{gems:4} },
        { type:'finale', name:'Justice Is Served', icon:'🏆', reward:{gems:10, badge:'justice'} },
      ]}},

  { id:'leader', title:'Leader', icon:'🏛️', tagline:'Bring people together!', accent:'#2f7fbf', world:'city',
    quest:{ id:'grand-park', title:'Build the Grand Park',
      goal:'Four towns cannot agree. Unite them and build one Grand Park that everyone can share!',
      rewardName:'the Key to the City', rewardIcon:'🗝️',
      stages:[
        { type:'skill',  name:'Listen to the People', icon:'🗣️', build:'🏘️', purpose:'Read what each town needs and wants.', subjects:['reading','world'], count:3, reward:{gems:3} },
        { type:'skill',  name:'Plan the Park', icon:'📐', build:'🌳', purpose:'Measure and count to design the new park.', subjects:['count','shapes','add'], count:3, reward:{gems:3} },
        { type:'values', name:'Be Fair to Everyone', icon:'🤝', purpose:'A good leader treats all people fairly.', reward:{stars:1} },
        { type:'skill',  name:'Fund the Project', icon:'💰', build:'💰', purpose:'Add and subtract the budget wisely.', subjects:['add','sub','mul'], count:3, reward:{gems:3} },
        { type:'skill',  name:'Build It Green', icon:'🏗️', build:'🏞️', purpose:'Answer science and world questions to build smart.', subjects:['science','world'], count:3, reward:{gems:4} },
        { type:'finale', name:'The Grand Park Opens', icon:'🎊', reward:{gems:10, badge:'leader'} },
      ]}},

  { id:'astronaut', title:'Astronaut', icon:'🚀', tagline:'Reach for the stars!', accent:'#5b57c9', world:'space',
    quest:{ id:'new-planet', title:'Reach the New Planet',
      goal:'A brand-new planet is waiting to be discovered. Fly there and plant your flag!',
      rewardName:'the Explorer of Worlds Medal', rewardIcon:'🌟',
      stages:[
        { type:'skill',  name:'Launch Countdown', icon:'🚀', build:'🚀', purpose:'Solve the countdown math to blast off.', subjects:['sub','count','add'], count:3, reward:{gems:3} },
        { type:'skill',  name:'Steer Through the Stars', icon:'⭐', build:'🌌', purpose:'Use world and science facts to navigate space.', subjects:['world','science'], count:3, reward:{gems:3} },
        { type:'values', name:'Help a Fellow Astronaut', icon:'👩‍🚀', purpose:'In space, we always help each other.', reward:{stars:1} },
        { type:'skill',  name:'Fix the Rocket', icon:'🔧', build:'🛰️', purpose:'Solve shape and math puzzles to repair the ship.', subjects:['shapes','mul','add'], count:3, reward:{gems:3} },
        { type:'skill',  name:'Land Safely', icon:'🪐', build:'🪐', purpose:'Read the landing map and solve the final math.', subjects:['reading','sub'], count:3, reward:{gems:4} },
        { type:'finale', name:'Plant the Flag', icon:'🚩', reward:{gems:10, badge:'astronaut'} },
      ]}},
];
