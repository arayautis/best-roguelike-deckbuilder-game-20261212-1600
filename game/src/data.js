// Brine & Bloom — all content tables: heroes, cards, enemies, relics, potions, events.
// Everything here is original: names, creatures and mechanics were invented for this game.
// Card effect fields (all optional): dmg, hits, block, draw, energy, bloom (poison),
// sap (weak), exposed (vulnerable), might (strength), dex, heal, thorns, regen,
// self (self damage), gold, exhaust, retain, aoe, randomHits, copyHand, discardDraw.
// `up` is the upgraded delta applied when a card is upgraded at a rest site or by an event.

export const HEROES = [
  { id:'wren', name:'Wren Halloway', title:'Tide-Botanist', hp:72, color:'#57d9a3', accent:'#ffe08a',
    relic:'pressedFern', desc:'Balanced diver who fights with pruning shears and patient roots. Starts every combat with a little Block.',
    deck:['shear','shear','shear','shear','kelpwrap','kelpwrap','kelpwrap','kelpwrap','seedshot','tideturn'] },
  { id:'sable', name:'Captain Sable', title:'Wreck-Salvager', hp:80, color:'#ff8a5c', accent:'#ffd166',
    relic:'brassCompass', desc:'A harpooner who treats every room as salvage. Hits hard, earns more gold, blocks less.',
    deck:['harpoon','harpoon','harpoon','harpoon','plankguard','plankguard','plankguard','broadside','rumration','anchorDrop'] },
  { id:'mycel', name:'Mother Mycel', title:'Spore Oracle', hp:64, color:'#c792ff', accent:'#8affd1',
    relic:'sporeLantern', desc:'A veil of living spores. Fragile, but her Bloom melts anything given three turns.',
    deck:['sporepuff','sporepuff','sporepuff','sporepuff','veil','veil','veil','veil','germinate','deepbreath'] },
];

// rarity: starter | common | uncommon | rare | curse
// target: enemy | all | self | none (none = plays instantly)
export const CARDS = {
  // ---- starters ----
  shear:      {name:'Pruning Shear', cost:1, type:'Attack', rarity:'starter', target:'enemy', dmg:6, icon:'shear', hue:150, flavor:'Snip. The garden approves.', up:{dmg:3}},
  kelpwrap:   {name:'Kelp Wrap', cost:1, type:'Skill', rarity:'starter', target:'self', block:5, icon:'leaf', hue:160, flavor:'Cold, wet, surprisingly reassuring.', up:{block:3}},
  seedshot:   {name:'Seedshot', cost:0, type:'Attack', rarity:'starter', target:'enemy', dmg:4, draw:1, icon:'seed', hue:95, flavor:'Plant it in something hostile.', up:{dmg:3}},
  tideturn:   {name:'Turn of Tide', cost:1, type:'Skill', rarity:'starter', target:'self', block:4, draw:1, icon:'wave', hue:195, flavor:'The sea lends, then collects.', up:{block:3,draw:1}},
  harpoon:    {name:'Harpoon', cost:1, type:'Attack', rarity:'starter', target:'enemy', dmg:7, icon:'harpoon', hue:18, flavor:'It always comes back. So does she.', up:{dmg:3}},
  plankguard: {name:'Plank Guard', cost:1, type:'Skill', rarity:'starter', target:'self', block:5, icon:'plank', hue:32, flavor:'Shipwreck chic.', up:{block:3}},
  broadside:  {name:'Broadside', cost:2, type:'Attack', rarity:'starter', target:'all', dmg:8, aoe:1, icon:'cannon', hue:8, flavor:'Every porthole, all at once.', up:{dmg:4}},
  rumration:  {name:'Rum Ration', cost:0, type:'Skill', rarity:'starter', target:'self', energy:1, exhaust:1, icon:'bottle', hue:42, flavor:'Medicinal. Probably.', up:{energy:1}},
  anchorDrop: {name:'Drop Anchor', cost:1, type:'Attack', rarity:'starter', target:'enemy', dmg:5, sap:1, icon:'anchor', hue:210, flavor:'Stay. Down.', up:{dmg:3,sap:1}},
  sporepuff:  {name:'Spore Puff', cost:1, type:'Attack', rarity:'starter', target:'enemy', dmg:3, bloom:3, icon:'spore', hue:275, flavor:'Breathe in the future.', up:{bloom:2}},
  veil:       {name:'Mycel Veil', cost:1, type:'Skill', rarity:'starter', target:'self', block:5, icon:'veil', hue:265, flavor:'A thousand tiny umbrellas.', up:{block:3}},
  germinate:  {name:'Germinate', cost:1, type:'Skill', rarity:'starter', target:'enemy', bloom:5, icon:'sprout', hue:130, flavor:'It only needs a warm ribcage.', up:{bloom:3}},
  deepbreath: {name:'Deep Breath', cost:0, type:'Skill', rarity:'starter', target:'self', draw:2, exhaust:1, icon:'bubble', hue:185, flavor:'The tank is a suggestion.', up:{draw:1}},

  // ---- common ----
  glassknife: {name:'Glass Knife', cost:1, type:'Attack', rarity:'common', target:'enemy', dmg:9, icon:'knife', hue:190, flavor:'Sea-glass, sharpened by regret.', up:{dmg:4}},
  coraljab:   {name:'Coral Jab', cost:1, type:'Attack', rarity:'common', target:'enemy', dmg:5, hits:2, icon:'coral', hue:350, flavor:'Two punctures, one lesson.', up:{dmg:2}},
  brinejet:   {name:'Brine Jet', cost:1, type:'Attack', rarity:'common', target:'enemy', dmg:6, sap:1, icon:'jet', hue:200, flavor:'Salt in every wound.', up:{dmg:3}},
  barnacle:   {name:'Barnacle Plate', cost:1, type:'Skill', rarity:'common', target:'self', block:8, icon:'shell', hue:45, flavor:'It chose you. Permanently.', up:{block:4}},
  undertow:   {name:'Undertow', cost:1, type:'Skill', rarity:'common', target:'enemy', exposed:2, icon:'spiral', hue:215, flavor:'The floor is leaving.', up:{exposed:1}},
  quickroots: {name:'Quick Roots', cost:0, type:'Skill', rarity:'common', target:'self', block:4, exhaust:1, icon:'roots', hue:120, flavor:'Hold fast, briefly.', up:{block:3}},
  saltlick:   {name:'Salt Lick', cost:1, type:'Skill', rarity:'common', target:'self', heal:4, exhaust:1, icon:'salt', hue:50, flavor:'Deer swear by it.', up:{heal:3}},
  lanternswing:{name:'Lantern Swing', cost:1, type:'Attack', rarity:'common', target:'enemy', dmg:7, draw:1, icon:'lantern', hue:48, flavor:'Light, delivered bluntly.', up:{dmg:3}},
  netcast:    {name:'Net Cast', cost:1, type:'Skill', rarity:'common', target:'all', sap:1, aoe:1, icon:'net', hue:170, flavor:'Everyone calms down.', up:{sap:1}},
  thorncoat:  {name:'Thorn Coat', cost:1, type:'Skill', rarity:'common', target:'self', block:5, thorns:2, icon:'thorn', hue:105, flavor:'Hug responsibly.', up:{thorns:2}},
  pocketwatch:{name:'Drowned Watch', cost:0, type:'Skill', rarity:'common', target:'self', draw:1, energy:1, exhaust:1, icon:'watch', hue:55, flavor:'It ticks backwards, helpfully.', up:{draw:1}},
  rustyhook:  {name:'Rusty Hook', cost:0, type:'Attack', rarity:'common', target:'enemy', dmg:5, icon:'hook', hue:25, flavor:'Tetanus is a status effect.', up:{dmg:3}},
  wavecrash:  {name:'Wave Crash', cost:2, type:'Attack', rarity:'common', target:'all', dmg:9, aoe:1, icon:'wave', hue:205, flavor:'The whole room gets wet.', up:{dmg:4}},
  photosynthesis:{name:'Photosynthesis', cost:1, type:'Skill', rarity:'common', target:'self', block:6, heal:2, icon:'sun', hue:80, flavor:'Standing in light, on purpose.', up:{block:3,heal:2}},
  leechseed:  {name:'Leech Seed', cost:1, type:'Attack', rarity:'common', target:'enemy', dmg:4, heal:3, icon:'seed', hue:140, flavor:'Yours now. Mine now.', up:{dmg:2,heal:2}},

  // ---- uncommon ----
  riptide:    {name:'Riptide Combo', cost:2, type:'Attack', rarity:'uncommon', target:'enemy', dmg:5, hits:3, icon:'spiral', hue:198, flavor:'Out, under, gone.', up:{dmg:2}},
  abyssalbloom:{name:'Abyssal Bloom', cost:1, type:'Skill', rarity:'uncommon', target:'all', bloom:4, aoe:1, icon:'flower', hue:300, flavor:'It flowers in the dark, for an audience.', up:{bloom:2}},
  pressurehull:{name:'Pressure Hull', cost:2, type:'Skill', rarity:'uncommon', target:'self', block:14, icon:'dome', hue:220, flavor:'Rated to four hundred fathoms.', up:{block:5}},
  adrenaline: {name:'Adrenal Surge', cost:0, type:'Skill', rarity:'uncommon', target:'self', energy:2, draw:1, exhaust:1, icon:'bolt', hue:52, flavor:'Borrowed from tomorrow.', up:{draw:1}},
  bloodkelp:  {name:'Blood Kelp', cost:1, type:'Attack', rarity:'uncommon', target:'enemy', dmg:12, self:3, icon:'kelp', hue:345, flavor:'It drinks from both ends.', up:{dmg:5}},
  mirrorreef: {name:'Mirror Reef', cost:1, type:'Power', rarity:'uncommon', target:'self', thorns:4, icon:'mirror', hue:185, flavor:'Every bite answers itself.', up:{thorns:2}},
  stormlantern:{name:'Storm Lantern', cost:1, type:'Power', rarity:'uncommon', target:'self', might:2, icon:'lantern', hue:40, flavor:'The light gets angrier.', up:{might:1}},
  sapspores:  {name:'Sap Spores', cost:1, type:'Skill', rarity:'uncommon', target:'all', sap:2, exposed:1, aoe:1, icon:'spore', hue:250, flavor:'A sneeze with consequences.', up:{sap:1}},
  whirlpool:  {name:'Whirlpool', cost:2, type:'Attack', rarity:'uncommon', target:'all', dmg:7, exposed:1, aoe:1, icon:'spiral', hue:208, flavor:'Down is a direction too.', up:{dmg:3}},
  secondwind: {name:'Second Wind', cost:1, type:'Skill', rarity:'uncommon', target:'self', draw:3, discardDraw:1, icon:'wind', hue:175, flavor:'Exhale the bad cards.', up:{draw:1}},
  gildednet:  {name:'Gilded Net', cost:1, type:'Attack', rarity:'uncommon', target:'enemy', dmg:6, gold:18, icon:'net', hue:48, flavor:'Salvage rights, asserted.', up:{dmg:3,gold:10}},
  rootwall:   {name:'Root Wall', cost:2, type:'Skill', rarity:'uncommon', target:'self', block:11, regen:2, icon:'roots', hue:115, flavor:'The garden holds the door.', up:{block:4,regen:1}},
  venomgraft: {name:'Venom Graft', cost:1, type:'Attack', rarity:'uncommon', target:'enemy', dmg:4, bloom:6, icon:'graft', hue:290, flavor:'A cutting, planted deep.', up:{bloom:3}},
  tidearmor:  {name:'Tide Armor', cost:1, type:'Power', rarity:'uncommon', target:'self', dex:2, icon:'armor', hue:195, flavor:'Worn by the whole shoreline.', up:{dex:1}},
  echo:       {name:'Echo Chamber', cost:1, type:'Skill', rarity:'uncommon', target:'self', copyHand:1, exhaust:1, icon:'echo', hue:230, flavor:'Say it again, louder.', up:{draw:1}},

  // ---- rare ----
  leviathan:  {name:'Leviathan Call', cost:3, type:'Attack', rarity:'rare', target:'all', dmg:18, aoe:1, icon:'whale', hue:215, flavor:'Something old answers.', up:{dmg:6}},
  heartofreef:{name:'Heart of the Reef', cost:2, type:'Power', rarity:'rare', target:'self', regen:4, block:8, icon:'heart', hue:340, flavor:'It beats for everyone.', up:{regen:2}},
  maelstrom:  {name:'Maelstrom', cost:2, type:'Attack', rarity:'rare', target:'enemy', dmg:4, randomHits:6, icon:'storm', hue:240, flavor:'Aim is a land habit.', up:{randomHits:3}},
  glasshouse: {name:'Glasshouse', cost:2, type:'Power', rarity:'rare', target:'self', block:10, draw:2, icon:'dome', hue:160, flavor:'Fragile outside, jungle inside.', up:{block:5,draw:1}},
  finalharvest:{name:'Final Harvest', cost:2, type:'Attack', rarity:'rare', target:'enemy', dmg:10, bloom:8, exhaust:1, icon:'scythe', hue:70, flavor:'Everything ripens eventually.', up:{dmg:4,bloom:4}},
  undertowking:{name:'Undertow King', cost:3, type:'Power', rarity:'rare', target:'self', might:4, dex:2, icon:'crown', hue:45, flavor:'Crowned by the current.', up:{might:2}},
  pearlstorm: {name:'Pearl Storm', cost:1, type:'Attack', rarity:'rare', target:'all', dmg:6, hits:2, aoe:1, icon:'pearl', hue:320, flavor:'Expensive weather.', up:{dmg:3}},
  timecapsule:{name:'Time Capsule', cost:0, type:'Skill', rarity:'rare', target:'self', energy:2, draw:2, exhaust:1, icon:'capsule', hue:200, flavor:'Past you was generous.', up:{draw:1}},
  curse_silt: {name:'Silt in the Lungs', cost:0, type:'Curse', rarity:'curse', target:'none', unplayable:1, icon:'silt', hue:35, flavor:'It rattles when you breathe.'},
  curse_bell: {name:'Sunken Bell', cost:0, type:'Curse', rarity:'curse', target:'none', unplayable:1, icon:'bell', hue:220, flavor:'It tolls for your draw pile.'},
};

export const RELICS = {
  pressedFern:  {name:'Pressed Fern', icon:'leaf', hue:140, desc:'Start each combat with 6 Block.'},
  brassCompass: {name:'Brass Compass', icon:'compass', hue:45, desc:'Gain 25% more gold from battles.'},
  sporeLantern: {name:'Spore Lantern', icon:'lantern', hue:275, desc:'Enemies start combat with 2 Bloom.'},
  tidePearl:    {name:'Tide Pearl', icon:'pearl', hue:200, desc:'+1 Energy on the first turn of combat.'},
  coralHeart:   {name:'Coral Heart', icon:'heart', hue:350, desc:'Heal 3 HP after every battle.'},
  ironKelp:     {name:'Iron Kelp', icon:'kelp', hue:150, desc:'+1 Might at the start of combat.'},
  glassSlipper: {name:'Glass Fin', icon:'fin', hue:190, desc:'Draw 1 extra card on turn one.'},
  anchorCharm:  {name:'Anchor Charm', icon:'anchor', hue:215, desc:'+2 Dexterity in elite and boss fights.'},
  saltCrystal:  {name:'Salt Crystal', icon:'salt', hue:55, desc:'Potions also heal 6 HP.'},
  drownedKey:   {name:'Drowned Key', icon:'key', hue:48, desc:'Shops are 20% cheaper.'},
  thornCrown:   {name:'Thorn Crown', icon:'crown', hue:110, desc:'Start combat with 3 Thorns.'},
  bottledStorm: {name:'Bottled Storm', icon:'storm', hue:240, desc:'Deal 8 damage to all enemies at combat start.'},
  seedVault:    {name:'Seed Vault', icon:'seed', hue:95, desc:'Rest sites also upgrade a random card.'},
  echoShell:    {name:'Echo Shell', icon:'shell', hue:320, desc:'Every 3rd card each turn draws 1.'},
  whaleOil:     {name:'Whale-Oil Lamp', icon:'lantern', hue:38, desc:'+8 max HP, heal 8 (on pickup).'},
  rustedBell:   {name:'Rusted Bell', icon:'bell', hue:25, desc:'Enemies start with 1 Sap.'},
  pearlNecklace:{name:'Pearl Necklace', icon:'pearl', hue:330, desc:'Card rewards offer 4 choices.'},
  captainsLog:  {name:"Captain's Log", icon:'book', hue:30, desc:'Gain 15 gold whenever you rest.'},
};

export const POTIONS = {
  brineTonic:  {name:'Brine Tonic', icon:'bottle', hue:190, desc:'Heal 14 HP.'},
  emberFlask:  {name:'Ember Flask', icon:'flask', hue:15, desc:'Deal 16 damage to an enemy.'},
  bloomBomb:   {name:'Bloom Bomb', icon:'flower', hue:300, desc:'Apply 8 Bloom to all enemies.'},
  stoneSkin:   {name:'Stoneskin Draught', icon:'shell', hue:45, desc:'Gain 14 Block.'},
  swiftCurrent:{name:'Swift Current', icon:'wave', hue:205, desc:'Gain 2 Energy and draw 2.'},
  mightElixir: {name:'Might Elixir', icon:'bolt', hue:52, desc:'Gain 3 Might this combat.'},
};

// kind drives the vector-art silhouette in art.js. moves: [weight, intent] patterns.
// intent kinds: atk (dmg), multi (dmg x hits), block, buff (might), debuff (sap/exposed), bloom, summon, heal
export const ENEMIES = {
  siltcrab:   {name:'Silt Crab', kind:'crab', hp:[26,32], hue:18, moves:[[3,{k:'atk',d:7}],[2,{k:'block',b:8}],[2,{k:'multi',d:3,h:2}]]},
  glassEel:   {name:'Glass Eel', kind:'eel', hp:[22,28], hue:185, moves:[[3,{k:'atk',d:8}],[2,{k:'debuff',sap:1}],[1,{k:'multi',d:4,h:2}]]},
  lanternJelly:{name:'Lantern Jelly', kind:'jelly', hp:[20,26], hue:315, moves:[[2,{k:'bloom',n:3}],[3,{k:'atk',d:6}],[2,{k:'block',b:7}]]},
  reefGolem:  {name:'Reef Golem', kind:'golem', hp:[42,50], hue:160, moves:[[3,{k:'atk',d:11}],[2,{k:'block',b:12}],[1,{k:'buff',m:2}]]},
  drownedSailor:{name:'Drowned Sailor', kind:'sailor', hp:[30,36], hue:215, moves:[[3,{k:'atk',d:8}],[2,{k:'debuff',exposed:1}],[2,{k:'atk',d:12}]]},
  sporeMoth:  {name:'Spore Moth', kind:'moth', hp:[18,24], hue:275, moves:[[3,{k:'bloom',n:2}],[2,{k:'multi',d:3,h:3}],[1,{k:'buff',m:1}]]},
  anglerNun:  {name:'Angler Nun', kind:'angler', hp:[34,40], hue:45, moves:[[2,{k:'atk',d:10}],[2,{k:'heal',n:8}],[2,{k:'debuff',sap:2}]]},
  tideWraith: {name:'Tide Wraith', kind:'wraith', hp:[28,34], hue:200, moves:[[3,{k:'multi',d:4,h:2}],[2,{k:'atk',d:9}],[1,{k:'block',b:10}]]},
  barnacleKnight:{name:'Barnacle Knight', kind:'knight', hp:[44,52], hue:35, moves:[[3,{k:'atk',d:12}],[2,{k:'block',b:14}],[1,{k:'buff',m:2}]]},
  kelpHydra:  {name:'Kelp Hydra', kind:'hydra', hp:[38,46], hue:130, moves:[[2,{k:'multi',d:4,h:3}],[2,{k:'bloom',n:3}],[2,{k:'atk',d:10}]]},
  // elites
  curatorHound:{name:"Curator's Hound", kind:'hound', hp:[78,88], hue:350, elite:1, moves:[[3,{k:'multi',d:5,h:2}],[2,{k:'atk',d:14}],[2,{k:'buff',m:2}],[1,{k:'debuff',exposed:2}]]},
  glassAbbess:{name:'The Glass Abbess', kind:'abbess', hp:[84,94], hue:190, elite:1, moves:[[2,{k:'atk',d:13}],[2,{k:'block',b:16}],[2,{k:'bloom',n:4}],[1,{k:'heal',n:12}]]},
  barnacleKing:{name:'Barnacle King', kind:'king', hp:[96,108], hue:42, elite:1, moves:[[3,{k:'atk',d:15}],[2,{k:'block',b:18}],[2,{k:'summon',who:'siltcrab'}],[1,{k:'buff',m:3}]]},
  // boss
  drownedCurator:{name:'THE DROWNED CURATOR', kind:'curator', hp:[210,210], hue:265, boss:1,
    moves:[[3,{k:'multi',d:6,h:2}],[2,{k:'atk',d:18}],[2,{k:'block',b:20}],[2,{k:'bloom',n:4}],[1,{k:'summon',who:'sporeMoth'}],[1,{k:'buff',m:2}]]},
};

export const ENCOUNTERS = {
  early: [['siltcrab'],['glassEel','lanternJelly'],['sporeMoth','sporeMoth'],['drownedSailor'],['siltcrab','glassEel']],
  mid:   [['reefGolem'],['anglerNun','lanternJelly'],['tideWraith','glassEel'],['kelpHydra'],['drownedSailor','sporeMoth'],['barnacleKnight']],
  late:  [['reefGolem','lanternJelly'],['kelpHydra','sporeMoth'],['barnacleKnight','tideWraith'],['anglerNun','anglerNun'],['tideWraith','tideWraith','glassEel']],
  elite: [['curatorHound'],['glassAbbess'],['barnacleKing']],
  boss:  [['drownedCurator']],
};

export const EVENTS = [
  {id:'fountain', title:'The Singing Fountain', art:'fountain', text:'A fountain of clear water sings in a drowned atrium. The statues around it are all mid-applause, forever.',
   choices:[{label:'Drink deep', sub:'Heal 18 HP', fx:{heal:18}},{label:'Bottle the song', sub:'Gain a random potion', fx:{potion:1}},{label:'Toss a coin', sub:'Pay 20 gold, gain a relic', fx:{gold:-20,relic:1}}]},
  {id:'gardener', title:'The Last Gardener', art:'gardener', text:'An old diver prunes roses that grow on a sunken piano. "Trade you a cutting for a memory," she says.',
   choices:[{label:'Trade a memory', sub:'Remove a card from your deck', fx:{remove:1}},{label:'Help her prune', sub:'Upgrade a random card', fx:{upgrade:1}},{label:'Ask about the Curator', sub:'Gain 40 gold in salvage tips', fx:{gold:40}}]},
  {id:'bell', title:'The Bell That Tolls Underwater', art:'bell', text:'Each toll shakes silt from the rafters and something loose in your chest.',
   choices:[{label:'Ring it thrice', sub:'Lose 6 HP, gain a rare card', fx:{self:6,rareCard:1}},{label:'Muffle it', sub:'Gain 12 Block next combat, +25 gold', fx:{gold:25,nextBlock:12}},{label:'Swim on', sub:'Nothing happens', fx:{}}]},
  {id:'market', title:'Ghost Market', art:'market', text:'Stalls of pearl and driftwood. The merchants have no reflections, but their prices are honest.',
   choices:[{label:'Buy a mystery crate', sub:'Pay 45 gold, gain 2 potions + a card', fx:{gold:-45,potion:2,card:1}},{label:'Sell your shadow', sub:'Gain 70 gold, add a Curse', fx:{gold:70,curse:1}},{label:'Browse only', sub:'Heal 6 HP', fx:{heal:6}}]},
  {id:'shrine', title:'Shrine of the Ninth Tide', art:'shrine', text:'Nine candles burn underwater. The ninth flame is the colour of your name.',
   choices:[{label:'Pray', sub:'+6 max HP', fx:{maxHp:6}},{label:'Offer blood', sub:'Lose 8 HP, gain a relic', fx:{self:8,relic:1}},{label:'Steal a candle', sub:'Gain 55 gold, add a Curse', fx:{gold:55,curse:1}}]},
  {id:'library', title:'The Flooded Library', art:'library', text:'Books drift like slow fish. One is open to a page describing this exact room.',
   choices:[{label:'Read your page', sub:'Upgrade 2 random cards', fx:{upgrade:2}},{label:'Take a first edition', sub:'Gain a random card', fx:{card:1}},{label:'Dry your gear', sub:'Heal 12 HP', fx:{heal:12}}]},
  {id:'whale', title:'A Whale, Dreaming', art:'whale', text:'It sleeps across the corridor, dreaming in sonar. Its dreams leak gold and weather.',
   choices:[{label:'Slip past quietly', sub:'Gain 35 gold', fx:{gold:35}},{label:'Sing it deeper', sub:'Heal 20 HP', fx:{heal:20}},{label:'Wake it (brave)', sub:'Fight an elite for a relic', fx:{eliteFight:1}}]},
  {id:'mirror', title:'The Mirror Pool', art:'mirror', text:'Your reflection is holding different cards, and winning.',
   choices:[{label:'Swap reflections', sub:'Transform a random card into a rare', fx:{transform:1}},{label:'Shatter it', sub:'Gain 50 gold, lose 4 HP', fx:{gold:50,self:4}},{label:'Study it', sub:'Remove a card', fx:{remove:1}}]},
];

export const NODE_INFO = {
  battle:  {icon:'sword', label:'Battle', hue:8},
  elite:   {icon:'skull', label:'Elite', hue:350},
  event:   {icon:'question', label:'Mystery', hue:275},
  rest:    {icon:'campfire', label:'Rest Site', hue:35},
  shop:    {icon:'coin', label:'Ghost Shop', hue:48},
  treasure:{icon:'chest', label:'Treasure', hue:52},
  boss:    {icon:'crown', label:'THE CURATOR', hue:265},
};
