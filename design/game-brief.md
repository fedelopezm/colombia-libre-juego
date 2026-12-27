# Game Brief: Colombia Libre

## In your words
- "Creame un repo donde vamos a crear un juego de pelea entre los idigenas colombianos y los españoles."
- 1. Idea: "Quiero que sea tipo rpg, como assasins creed, the witcher 3, resident evil"
- Approval of this brief: "Si hazlo asi"
- Models: "Estos son los blender que ya tengo por si se puede reusar" (a Muisca family: güecha warrior, woman, boy, old woman, old man)
- Base: "chequea este que ya tiene xomo una base que se puede usar, aunque los muñecos se mueven muy todcos" (their page "Aldea muisca")

**Pitch:** En 1538, un güecha, guerrero muisca, se infiltra de noche en su propia aldea, tomada por los españoles, para liberar a su familia. *(provisional: moved to the Muisca to fit their models)*

**Genre:** action RPG seen from behind the hero with stealth and scarce supplies *(inferred (strong))*

**Controls:** WASD to move, mouse to look, wheel to zoom, V to change the camera, Shift to run, C to crouch, G to whistle, left click (or J) light attack, R (or K) heavy attack, hold right click (or L) to defend, hold F to aim a dart and release to throw, Space to dodge, E to interact, Q to heal, P to pause, M to mute. On a phone: stick and buttons, always drawn in landscape.

**Question:** ¿Es divertido infiltrarse, pelear con poco y decidir a quién salvar en una misión corta? *(guessed)*

**Hooks:** How you free the prisoners changes the final fight: free everyone and the alarm sounds, but they fight beside you; leave with a few and you face the captain alone and unseen. *(provisional)*

**Intent:**

## Look and references
- Look: stylised low-poly 3D Andean savanna at night, blue moonlight and mist, warm torch pools that mean danger; gold marks what matters (allies, items, goals); offering stones with a golden tunjo are the refuges; every figure drawn, no emoji, no plain circles. *(provisional)*
- Their own models and village: the five Muisca characters, the round thatched houses, maize, frailejones and lagoon of "Aldea muisca".
- Movement: fluid and weighty, feet planted on the ground, never stiff.
- References: Assassin's Creed (hiding in undergrowth, studying patrols, the strike from behind), The Witcher 3 (dodging melee, levels, a choice with consequences), Resident Evil (close camera, few supplies, small bag, tension).
- View: 3D · Camera: orbit, behind and above the hero, with a higher and a closer view; over the shoulder only while aiming.

## First minute
The old man, who escaped, gives the mission beside an offering stone. The path leads into tall undergrowth, where crouching hides the hero. A lone guard walks a short route by a torch, his sight drawn on the ground. The hero strikes him from behind and finds the first supplies on him *(provisional)*.

## Challenge
The first real fight can come at the camp's edge, about two minutes in, when a guard sees the hero. Darts and herbs are few, so open fights cost health. A loss returns the hero to the last offering stone with what they had there. The captain is the hardest fight and gets faster at half health *(provisional)*.

## Core loop
- Watch a patrol, then sneak past, strike from behind or fight.
- Search bodies and crates for darts, herbs and the key.
- Gain experience, level up and pick one improvement.
- Rest at an offering stone, then push deeper; a death goes back to it.
- Leads: stealth leads guards, sight and alarm; action RPG leads fights, levels; survival horror leads supplies and the bag; action adventure leads the place and the key.

## Goal & fail state
- Win: free prisoners, beat the captain and escape across the lagoon on a raft. Fail: health reaches zero, back to the last offering stone. *(provisional)*

## Features
- [x] Stealth: undergrowth hides you, guards walk routes with sight drawn on the ground, suspicion builds, a strike from behind takes a guard down
- [x] Fights: combos of light and heavy attacks (kick, spin, leap, charge), a guard with a timed parry and counter, a short dodge, finishers, and few darts aimed by hand
- [x] 3 enemy kinds, each attacking differently: swordsman with shield, crossbowman, war dog
- [x] Few supplies in a small bag: darts, healing herbs, the prisoners' key
- [x] Experience and levels, with a choice of improvement at each level
- [x] The prisoners' choice: free everyone and raise the alarm, or leave quietly with a few; it changes the last fight and the ending
- [x] A final fight with the captain, and offering stones that heal and save the hero's place

## Avoid
- Assassin's Creed, The Witcher and Resident Evil names, art, characters and UI
- Gore, and caricature of either people

## Out of scope
- An open world and several missions: grow it
- Horses: add it as a feature
- Free climbing: add it as a feature
- Playing on the Spanish side: grow it
- Online play: needs a server: not built yet

## Build order
1. The whole mission from the old man to the lagoon: stealth, fights, supplies, one level choice, the prisoners' choice, the captain, with win and loss.

---
**Kill condition:** if sneaking and fighting still feel clumsy after two tuning rounds. *(guessed)*

**Who it's for / what they feel:** players who like story action games and want to feel cunning and brave against a stronger force. *(guessed)*

**Games you love / don't:** Love Assassin's Creed, The Witcher 3, Resident Evil.

**History:** the Spanish reached Muisca land in 1537. Güechas were the Muisca's warriors. The hero, the captain and this mission are invented.
