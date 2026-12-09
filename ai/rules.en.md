# Luparis — Game rules

Source : https://luparis.fr/rules/en.html — text generated for AI assistants.

## Cheat sheet

#### Attacks and DCs

**Attack**: d20 + the Matrix cell that fits the situation, against Evasion (Tier is not added to hit). Damage: Tier dice of the weapon or magic school + the same Matrix cell. Natural 20: double the Mastery dice.

**DC**: 8 + mod + Mastery. 10 easy, 15 medium, 20 hard, 25 very hard, 30 nearly impossible.

**Save**: the threat sets the domain, the story sets the intent (Resilience by default).

#### Damage and boxes

Below Minor: 0 boxes, but the damage adds to wear (total ≥ Major: 1 box). Minor to Major: 1. Major or more: 2. There are only two thresholds.

At 0 boxes: unconscious, death saves. Resistance and vulnerability apply before thresholds.

#### Defense

**Evasion** = 10 + Physical Finesse (armor cap) + shield.

**Shield**: light, +1 or +2 Evasion; heavy, +2 or +3 armor value, caps Finesse like armor and allows Intercept.

#### Effects and maneuvers

Total value ≤ Tier. Paid in Mana (spell) or Stamina (weapon).

1: offset, movement, light control, heal (per box). 2: heavy control, persistence, extra target (each). 3: major control, area or whirlwind (successful save = half), extra action.

#### Rest

**Short (1 h)**: half the missing boxes, all Stamina, no Mana.

**Long (8 h)**: everything, and one less level of exhaustion.

#### Distance and terrain

1 tile = 5 ft (1.5 m). Count tiles in straight lines, never diagonally: a diagonal step costs 2 tiles, 10 ft (7 tiles along one axis and 2 along the other = 9 tiles, 45 ft); +5 ft per height level.

+1 half cover, +2 cover, +3 impassable; −1 difficult, −2 impassable.

#### Conditions

BlindedDisadvantage on its attacks, advantage against it.CharmedCan't attack the charmer.DeafenedCan't hear. Exhaustion−2 to d20s and −5 ft per level; death at 6.FrightenedDisadvantage while it sees the source; can't approach it.GrappledSpeed 0. IncapacitatedNo actions or reactions, so no Intercept.InvisibleAdvantage on its attacks, disadvantage against it.ParalyzedIncapacitated; a melee hit is a critical. PetrifiedIncapacitated, resistance to all damage.PoisonedDisadvantage on attacks and checks.ProneCrawls; disadvantage on its attacks; advantage on melee against it. RestrainedSpeed 0; disadvantage on attacks and Physical saves; advantage against it.StunnedIncapacitated, fails Physical saves; advantage against it.UnconsciousIncapacitated, prone; a melee hit is a critical.

Luparis plays with the D&D 5.5 rules. This book only describes what changes. Anything not written here stays the D&D rule.

## 1. The Matrix of Intents

The six D&D ability scores are replaced by nine cells: an intent (Power, Finesse, Resilience) applied to a domain (Physical, Mental, Social). Always name the intent with its domain: Physical Finesse, Mental Resilience. Each cell has a modifier, like a D&D ability. The context of the action picks the cell, never the school of magic.

**Six stats, nine cells.** You buy six stats: the three intents and the three domains. Each cell is the sum of its intent and its domain: Physical Power = Power + Physical. A stat starts at 0 and can drop to −1. Being bad at something is a choice: lowering a stat to −1 gives back 20 XP.

**Cap by level:** stats up to +3 until level 5, +5 until level 10, +7 until level 15, no cap beyond. XP stays the real limit: each +1 costs double the previous one.

|  | Physical | Mental | Social |
|---|---|---|---|
| Power | Strength | Intellect, offensive spells | Authority, intimidation |
| Finesse | Dexterity, Evasion | Perception, subtle spells | Persuasion, deception |
| Resilience | Constitution: thresholds, Stamina | Willpower: Mana, resisting magic | Composure: resisting influence |

Example: an Aegis mage who projects an imposing aura during a negotiation uses Social Power. If they forge a hammer of light to strike, they use Mental Power.

## 2. The character

There are no classes. Each character spends XP on the schools of magic, weapon masteries and stats they want. Their stats tell their life story, whatever their people: no race gives a bonus.

**Speed:** 6 tiles (30 ft) per turn. The Fleet-footed talent adds 2 tiles per rank (2 ranks, 40 XP each). Heavy armor costs 2 tiles.

### XP costs (v0.4)

Level equals XP earned divided by 100: 150 XP to create a level 1 character, 2,000 at level 20. The Character tab does all the math.

| Purchase | Cost of each step | Total |
|---|---|---|
| Stat (intent or domain), each +1 | 20, 40, 80, 160, 320… (−1 gives back 20) | +3: 140, +5: 620 |
| Talent (chapter 7), per rank | 40, 80, 160 (Expertise: 20, 40, 80) | — |
| Armor training: light, medium, heavy | 20, 40, 80 | 140 |
| Shield training | 40 | 40 |
| Tier in a discipline (school, weapon family or Apex), 1 to 5 | 40, 80, 160, 240, 320 | 840 |

**Armor and shield training:** like proficiencies in D&D. Wearing armor you are not trained for gives no armor value (your thresholds are those of an unarmored body) and −2 Evasion. A shield without training gives no bonus. Medium armor needs light training first, heavy armor needs medium.

**No multiclass surcharge:** every discipline (school, weapon family, Apex) costs its Tier price, whether it is your first or your fifth. At level 20 (2,000 XP), one discipline at Tier 5 and one at Tier 4 cost 1,360 XP and leave 640 XP for the matrix; you can also spread out, for example three disciplines at Tier 3 and two at Tier 2 for 1,080 XP.

**Tier gates:** Tier 2 from level 3, Tier 3 from 5, Tier 4 from 11, Tier 5 from 17, like D&D's major tiers.

## 3. Defense: Evasion and armor

Armor Class is gone. The attacker rolls d20 + bonus against the target's **Evasion**. On a hit, **armor** decides how much the blow costs.

**Evasion = 10 + Physical Finesse (capped by armor) + light shield + other bonuses.Armor value = the armor's base AC in D&D − 10, + heavy shield.** It adds to the Minor threshold, and so to the Major too.

| Armor | Category | Finesse in Evasion | Value |
|---|---|---|---|
| None | — | max +5 | 0 |
| Leather | Light | max +5 | 1 |
| Studded leather | Light | max +5 | 2 |
| Chain shirt | Medium | max +2 | 3 |
| Breastplate, scale mail | Medium | max +2 | 4 |
| Half plate | Medium | max +2 | 5 |
| Chain mail | Heavy | max +1 | 6 |
| Splint | Heavy | max +1 | 7 |
| Plate | Heavy | max +1 | 8 |

### Shields

A light shield adds its bonus to Evasion: it parries. A heavy shield adds its bonus to the armor value, so to both thresholds: it absorbs. Heavy shields also cap the Physical Finesse that counts toward Evasion, like armor (keep the lower of the two caps). Someone in heavy armor loses nothing: it is the armored tank's natural pick; the nimble duelist keeps a small shield.

| Shield | Bonus | Finesse cap | Special |
|---|---|---|---|
| Buckler (light) | +1 Evasion | — | Against melee only. Hand almost free: you can cast or hold an item |
| Small shield (light) | +1 Evasion | — | Light: no drawback, even to swim, climb or hide |
| Heater shield (light) | +2 Evasion | — | The standard shield |
| Large shield (heavy) | +2 armor | +2 | Intercept; disadvantage on Stealth |
| Tower shield (heavy) | +3 armor | +1 | Intercept; Plant it (bonus action): cover for you and one ally behind; speed −10 ft (3 m) while carried |

**Intercept (reaction):** when an adjacent ally is attacked, the attack targets your Evasion instead of theirs; if it hits, you take the blow. Once per round; each extra Intercept costs 1 Stamina.

## 4. Damage and Vitality

There are no more hit points to subtract. Compare a blow's damage to the target's thresholds:

| Damage of the blow | Boxes lost |
|---|---|
| Below the Minor threshold | 0, but the damage adds to wear |
| From Minor to Major | 1 |
| Major or more | 2 |

Two thresholds only, everything worked out in your head, with no hit die (decisions of 9 December 2026):

- **Minor threshold** = 6 + Physical Resilience + armor value

- **Major threshold** = 1.5 × Minor (rounded down)

- **Vitality boxes** = 2 + Physical Resilience + level ÷ 3 (rounded down)

| Example | Minor | Major | Boxes |
|---|---|---|---|
| Mage, level 1, Physical Resilience 0, no armor | 6 | 9 | 2 |
| Duelist, level 5, Physical Resilience +2, studded leather | 10 | 15 | 5 |
| Tank, level 10, Physical Resilience +5, plate | 19 | 28 | 10 |

**Wear:** a blow below the Minor threshold costs no box, but its damage adds up on a wear track. Each time the total reaches the Major threshold, you lose 1 box and take the Major off the total. The track goes back to zero at the end of the fight. Example: Minor 19, Major 28, blows of 12, 9 and 10 make 31: 1 box, 3 left over. Nobody is invincible against numbers.

**At 0 boxes:** the character falls unconscious and makes death saving throws, as in D&D.

Calibration (simulation of 9 December, evening, monster CR equal to level): a mage goes down after about as many blows as in D&D; so does a duelist from level 5, though much sturdier at level 1, where small monsters' blows fall under their Minor; a tank in heavy armor takes 2 to 3 times as many blows as a D&D barbarian (even more at level 1).

## 5. Mastery and magic

Spells and weapons follow the same rule. Your **Mastery** in a school or a weapon is your Tier, from 1 to 5. It sets how many dice you roll; what you use sets the die type.

1. **Basic attack, free.** Weapon: Mastery × weapon die + the Matrix cell rolled for the attack. School's basic spell: Mastery × the school's die + the cell rolled for the spell, usually Mental Power (see the table of schools).

1. **Effects.** Each effect is worth 1 to 5. The total costs that much Mana and cannot exceed your Tier in the school.

1. **Circumstances.** A bonus or a penalty changes Mastery by ±1: an inspiring ally, Rage, a weakened or blinded target.

### The schools

Magic acts on the Web (la Toile), which binds matter and energy, the Crucible (the physical plane, home of bodies) and the Dreams (the spiritual plane, where souls dwell). Each school is a **way of acting on the Web**, not a family of elements. Every school rolls the d8 (basic spell and infusion). What sets them apart is their **affinity**: a small edge true to their fantasy. Everything else is open to every school; the story says how each one does it. No school requires another: you can learn Horizon without ever touching Surge. The most complex spells sometimes need several schools (a stable portal: Horizon and Surge; a true resurrection: Alchemy and Eidolon); their rules are still to be written.

| School | Die | Affinity | Domain |
|---|---|---|---|
| Surge | d8 | Its spells ignore 2 points of armor value | Channels energy from the Dreams into the Crucible: destruction, like evocation |
| Mirage | d8 | Heavy control 1, major control 2 | Acts on the imprint of thought in the Web (perception, mental processes): psychic damage, illusions, fear and charm |
| Eidolon | d8 | Persistence 1 | Acts on the threads that anchor the soul to its vessel: curses and purification |
| Aegis | d8 | Aegis ward 1 | Condenses energy until it takes on solid properties: shields, summoned weapons |
| Alchemy | d8 | Heal: 2 boxes per point | Reshapes the form, appearance and make-up of matter: transmutation and healing |
| Horizon | d8 | Offset 0 (free); the only school that can teleport | Warps the geometry of the Web without tying knots: teleportation, portals, slowing time |
| Harmony | d8 | Multiply 1 per target | Creates and spreads waves and resonances through the Web: bards, shaping the battlefield |

### Weapon masteries

You buy one mastery per weapon family; it covers every weapon of that family. The weapon's size sets the die. Each school's basic spell uses its own die (table below). Sweep, Weak point and Armor break are free and active from Tier 1 of their family.

| Family | Examples | Special |
|---|---|---|
| Cutting weapons | Sword, axe, sabre, scimitar | **Sweep:** once per turn on a hit, a second enemy adjacent to the target and within reach may take half the weapon damage (rounded down), if the same attack also meets its Evasion. Infusions and maneuvers are not duplicated. |
| Thrusting weapons | Rapier, dagger, shortsword, estoc | **Weak point:** if your attack exceeds the target’s Evasion by at least 5, add your Tier in the family to damage (+1 at Tier 1, +5 at Tier 5). This bonus is not doubled on a critical hit. |
| Blunt weapons | Mace, hammer, flail, staff | **Armor break:** ignore up to 2 armor value, to a minimum of 0. Reduce the Minor and Major thresholds by that amount for this strike only. |
| Polearms | Spear, halberd, glaive, pike | Proposal: reach, strikes at 10 ft (3 m) |
| Ranged and thrown weapons | Bow, crossbow, javelin, sling | Ranged attacks |
| Martial arts | Fists, feet, knees, elbows | No set cell: the gesture picks it (Physical Power to hit hard, Physical Finesse to aim). d6 with one hand busy, d8 with both hands free. Proposal: cannot be disarmed, and grabbing or tripping needs no weapon |
| Natural weapons | Claws, fangs, horns, tail | No set cell: the gesture picks it, as for martial arts. The die depends on the natural weapon's size, not on hands: small d6, medium d8, large d10, huge d12. Cannot be disarmed; tied to the people or a transformation |

| Size | Die |
|---|---|
| One-handed weapon | d6 |
| Versatile weapon held in one hand | d8 |
| Versatile weapon held in two hands | d10 |
| Two-handed weapon | d12 |

A versatile weapon is added once on the sheet: it gets two lines by default, one hand (d8) and two hands (d10).

### Spell effects

| Effect | Value |
|---|---|
| Offset: cast from another point | 1 |
| Non-instant movement of yourself or a target (flight, a push…) | 1 |
| Horizon only: teleporting yourself or a willing target (an ally); Multiply for each extra person, as when opening a portal | 2 |
| Horizon only: teleporting an enemy target, which makes a saving throw | 3 |
| Split: one more target | 2 per target |
| Light control: push, slow | 1 |
| Heavy control: pin, restrain, blind | 2 |
| Major control: stun, paralyze | 3 |
| Reflex shield (reaction): +2 Evasion per point until your next turn | 1 per +2 |
| Persistence or wall: the effect lasts 1 minute | 2 |
| Area: every creature within 20 ft (6 m); as in D&D, a successful save takes half damage | 3 |

Example: a Tier 2 Alchemy mage casts their earth spike for free: with Mental Power +3, it deals 2d8 + 3. Pinning the target under rock is a value 2 effect: it costs 2 Mana. Pin + Area (2 + 3 = 5) needs Tier 5.

### Reflex shield

**Reaction, paid in Mana:** when an attack hits you, you raise a shield. Each point of Mana gives +2 Evasion until the start of your next turn, against this attack too: if your Evasion now beats the roll, the attack misses. At most your Tier in the school in points, one reaction per round. No roll.

Each school raises it its own way: Surge deflects the blow with a discharge, Aegis condenses a shield of light, Alchemy hardens the skin into stone, Horizon slows the incoming blow, Mirage makes it strike a double, Harmony makes the air ring to turn the blade, Eidolon pulls on the weapon's thread. **Aegis** makes it its specialty: +3 per point, and it can raise it on an ally within 30 ft (9 m).

### Mana

Mana comes from the Tiers bought in schools: each school adds Mana by its Tier, and schools add up. A martial character who dabbles in one school only gets 2 to 6 points. Recovery is covered in the Healing and rest chapter.

| Tier in the school | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| Mana gained (total) | 2 | 6 | 14 | 24 | 36 |

**Mental Resilience bonus:** + modifier × half your highest Tier in magic, rounded down.

Benchmarks for a pure mage: level 1, 2 Mana; level 5 (Tiers 3 and 1), 16; level 10 (Tiers 3, 3 and 2), 34; level 20 (Tiers 5, 4 and 3), 74. That is a D&D wizard's day, within 15%.

## 6. Stamina

Stamina is the body's exhaustion, as Mana is the mind's. It refills completely on a short rest.

**Pool = the Stamina gained from each weapon family you master + Physical Resilience modifier.** A pure mage only has their modifier.

| Tier in the family | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| Stamina gained (total) | 1 | 3 | 7 | 12 | 18 |

**Stamina pays for:** martial maneuvers, Intercepts beyond the first, and an extra action on your turn (3 Stamina, for everyone). **It never pays** for spell effects.

| Maneuver | Value |
|---|---|
| Cleave: one more adjacent enemy | 2 per target |
| Charge or leap: move before striking | 1 |
| Throw or reach: strike farther | 1 |
| Shove, guard break | 1 |
| Disarm, trip, grapple | 2 |
| Held stance: an effect kept for 1 minute | 2 |
| Whirlwind: every adjacent enemy | 3 |
| Extra Intercept this round | 1 |
| Extra action this turn | 3 |

At level 5, a fighter at Tier 3 in cutting weapons and Tier 1 in ranged weapons, with +3 Physical Resilience, has 11 Stamina per fight, 33 over a day with two short rests. A mage has 19 Mana for the whole day: the mage hits hard once, the fighter goes the distance.

### Apex

The Apex is abnormal physical power: it is not magic, but it is not normal either. It is a martial discipline, listed with the weapon families on the sheet: it is bought by Tier like them (same XP costs and Tier gates) and paid in Breath.

- **Breath:** each Apex Tier adds Breath exactly like a weapon family (1, 3, 7, 12, 18 cumulative).

- **Natural armor = 2 × Apex Tier** (2 to 10). It does not stack with worn armor: keep the better value. Natural armor never limits Evasion.

- **Infusion:** the Apex can infuse a weapon strike (see below); each point costs 1 Breath and adds the die of the weapon used (d6 to d12), shown on the sheet.

### Infusion (v0.3)

A character who masters both a weapon family and a source of power can infuse the strike: the strike deals extra damage. The infusion has a value from 1 up to your Tier in the source, and **each point costs 1 Mana** (a school) **or 1 Breath** (the Apex) and adds **one die**: the school's damage die (d8) for a school, the weapon's die for the Apex. Paid when the attack is declared, even on a miss; the extra dice are added to that strike's damage. The source is a magic school (an alchemist sharpens or densifies a cutting blade, an Aegis adept wraps a mace in solidified energy) or the Apex (a blow struck with outrageous strength). **Up to two infusions per strike**, from two different sources (two schools, or a school and the Apex), each paid separately.

**Damage types come from the story.** At character creation, the player and the GM agree on what the character's school can produce: Aegis, being solidified energy, will hardly deal anything but force, bludgeoning or physical damage; a Surge adept may deal force, fire or radiant damage, depending on their lore and what they know how to do. The scene can tighten or widen those limits.

## 7. Talents

Talents are the class features of D&D, sold à la carte. Buy them with XP like everything else, as many as you like, as long as the story follows: a Rage needs a reason to rage, a Companion needs to be met. Rank 2 is open from level 5, rank 3 from level 11. Unless noted, a talent costs 40, 80 then 160 XP per rank.

### Martial

| Talent | Effect | XP per rank |
|---|---|---|
| **Sneak strike** | **Rank 1:** Once per turn, when you hit with Physical Finesse a target you have advantage against, or that an ally threatens in melee: +1 Mastery die.**Rank 2:** +2 Mastery dice instead.**Rank 3:** +3 Mastery dice instead. | 40, 80, 160 |
| **Second wind** | **Rank 1:** Bonus action, once per short rest: regain 1 box and 2 Stamina.**Rank 2:** 2 boxes and 4 Stamina, twice per short rest.*Requires: Resilience +3* | 40, 80 |
| **Uncanny dodge** | Reaction when a hit you can see lands, 2 Stamina: its damage is halved before the thresholds. Once per round.*Requires: Finesse +3* | 80 |
| **Fleet-footed** | **Rank 1:** +2 tiles of movement.**Rank 2:** +4 tiles of movement in total. | 40, 40 |

### Bonds and pacts

| Talent | Effect | XP per rank |
|---|---|---|
| **Companion** | **Rank 1:** A beast bound to you (Bestiary, CR 1/4 or less). It acts on your initiative when you command it (bonus action); otherwise it only defends itself. If it dies, a new one answers an 8-hour ritual.**Rank 2:** CR 1 or less; you share its senses as an action.**Rank 3:** CR 3 or less; it acts on its own without a command. | 40, 80, 160 |
| **Pact** | **Rank 1:** You are bound to an entity met in the story. Favors: rank + 1 per long rest. Spend a Favor to pay 2 Mana or 2 Stamina of a cost, to gain +1 Mastery on a roll (before rolling), or to call on a gift of your entity. Each Favor spent adds 1 Debt. Rank 1 gift of your entity.**Rank 2:** Rank 2 gift of your entity.**Rank 3:** Rank 3 gift of your entity; your Debt threshold rises by 2. | 40, 80, 160 |

**Debt.** Each Favor spent adds 1 Debt. The GM may spend 1 Debt at any time for a complication: a vision, an order, a visible mark, a rival who smells the pact. When Debt reaches 3 × your rank (+2 at rank 3), the entity calls it in: a service to perform. Until it is done, you have no Favors; once it is done, Debt goes back to 0. Refusing breaks the pact: the talent is lost, the XP with it, and the entity remembers.

| Entity | Rank 1 | Rank 2 | Rank 3 |
|---|---|---|---|
| **Fiend***Infernal bargains, fire and ambition.* | When you drop an enemy to 0 boxes, regain 2 Stamina or 2 Mana. | Resistance to fire. | 1 Favor when you hit: the blow costs 1 more box (once per round). |
| **Archfey***Whims, glamour and old oaths.* | 1 Favor: light control (pushed or slowed) on a creature you see, no roll to hit, Mental save against your DC. | Advantage against charmed; you cannot be put to sleep by magic. | Reaction, 1 Favor, when you lose a box: you become invisible until the end of your next turn. |
| **Great Old One***Whispers from beyond the stars.* | Telepathy with any creature within 30 ft that speaks a language. | Advantage against charmed and frightened; resistance to psychic damage. | 1 Favor: a creature you see is frightened or charmed until the end of its next turn (Mental Resilience against your DC). |
| **Celestial***A bright and demanding light.* | 1 Favor, bonus action: an ally within 30 ft regains 1 box. | Resistance to radiant damage; you shed light at will. | 2 Favors, action: an ally at 0 boxes within 30 ft gets up with 2 boxes. |
| **The Dead***Ghosts, liches and forgotten tombs.* | You see spirits and can ask a corpse three questions once per long rest. | Resistance to necrotic damage; advantage against poisoned. | Once per long rest, when you drop to 0 boxes, you stay up with 1 box until the end of your next turn, then fall. |
| **Elder dragon***A wyrm older than kingdoms.* | Draconic scales: natural armor 2 (keep the better of natural and worn armor). | 1 Favor, action: breath in a 15 ft cone, your rank × d8 damage of your dragon's element, Physical Finesse save for half. | 2 Favors, bonus action: wings for 1 minute (flight at your speed). |

The entity is yours to name: Asmodeus, the Queen of Thorns, a drowned god of Luparis. The table gives its kind.

### Expertise

Pick a precise field: lockpicking, tracking, herbalism, the history of Luparis, sailing… Your checks in that field add +2, +4 then +6 (ranks 1 to 3, for 20, 40 then 80 XP). Buy it for as many fields as you like. It is the answer to "how good is my character at this", outside combat. **At creation, two Expertise fields at rank 1 are free** (like the two skills of a D&D background): their 40 XP are not counted.

## 8. Rolls, DCs and conditions

- **Attack roll** = d20 + cell modifier, against Evasion. **Damage** = Mastery dice + the modifier of that same cell. The weapon family suggests a default cell, such as Physical Power for cutting or Physical Finesse for thrusting; martial arts and natural weapons suggest none. With the GM's agreement, a feint can use Mental Finesse and an intimidating charge can use Social Power. On a natural 20, double the Mastery dice.

- **Spell or maneuver DC** = 8 + modifier of the cell used + Tier.

- **DC of an effect left on the ground** (flames, acid, ice, webs…) = 10 + its author's Resilience, in the domain the story points to (physical, mental or social). On the map, set the DC next to the Effect tool.

- **Elevation on the battle map:** a tile at elevation 1 is difficult terrain; elevation 2 needs a jump or a climb; elevation 3 needs a high jump (only characters strong enough), flight or a climbing check. A jump uses Physical Power, a climb Physical Power or Finesse, DC set by the GM.

- **Resistance and vulnerability** halve or double damage before comparing it to thresholds.

### Saving throws

| D&D save | Luparis domain |
|---|---|
| Strength, Dexterity, Constitution | Physical |
| Intelligence, Wisdom | Mental |
| Charisma | Social |

**The intent comes from the story.** The threat sets the domain; how the player describes their reaction sets the intent. Resilience is the default. Diving away from an explosion: Physical Finesse. Holding firm against a shove: Physical Power. Enduring a poison: Physical Resilience. Seeing through an illusion: Mental Finesse. The GM confirms the description fits the situation.

### Difficulty

| DC | Difficulty |
|---|---|
| 10 | Easy |
| 15 | Medium |
| 20 | Hard |
| 25 | Very hard |
| 30 | Nearly impossible |

### Control effects

A condition lasts until the end of the target's next turn. With Persistence, the target repeats its save at the end of each of its turns.

| Effect | Value | Possible conditions |
|---|---|---|
| Light control | 1 | Pushed 10 ft (3 m), or slowed (−10 ft speed) |
| Heavy control | 2 | Prone, grappled, restrained, blinded, deafened, frightened, charmed |
| Major control | 3 | Stunned, paralyzed |

**No damage over time:** burning, bleeding or gnawing poison become a single hit, or the poisoned condition.

### Conditions

| Condition | Effect |
|---|---|
| Blinded | Fails anything that needs sight. Disadvantage on its attacks, advantage on attacks against it. |
| Charmed | Can't attack the charmer, who has advantage on social checks against it. |
| Deafened | Can't hear; fails anything that needs hearing. |
| Exhaustion | Levels 1 to 6: each level gives −2 to every d20 and −5 ft speed. Level 6 is death. A long rest removes one level. |
| Frightened | Disadvantage on its rolls while it sees the source; can't willingly move closer to it. |
| Grappled | Speed 0. Disadvantage on attacks against anyone but the grappler. Escape: action, Physical check against the DC. |
| Incapacitated | No action, bonus action or reaction, so it can't Intercept. |
| Invisible | Advantage on its attacks, disadvantage on attacks against it, as long as it isn't located. |
| Paralyzed | Incapacitated, speed 0. Fails Physical saves; advantage against it, and a melee hit is a critical. |
| Petrified | Turned to stone and incapacitated; resistance to all damage. |
| Poisoned | Disadvantage on attack rolls and checks. |
| Prone | Crawls; standing up costs half its movement. Disadvantage on its attacks. Advantage on melee attacks against it, disadvantage at range. |
| Restrained | Speed 0. Disadvantage on its attacks and Physical saves; advantage on attacks against it. |
| Stunned | Incapacitated. Fails Physical saves; advantage on attacks against it. |
| Unconscious | Incapacitated and prone, drops what it holds. Fails Physical saves; advantage against it, and a melee hit is a critical. |

## 9. Healing and rest

You recover in three ways: rest, consumables and magic. D&D hit dice are gone: Physical Resilience and level set thresholds and boxes.

### Rest

| Rest | Duration | Vitality boxes | Mana | Stamina |
|---|---|---|---|---|
| Short | 1 hour | Half the missing boxes (rounded up) | None (Mana only comes back on a long rest) | All |
| Long | 8 hours | All | All | All, and one less level of exhaustion |

### Consumables

| Consumable | Effect |
|---|---|
| Potion of healing | 1 box |
| Potion of greater healing | 2 boxes |
| Potion of superior healing | 3 boxes |
| Potion of supreme healing | 5 boxes |
| Hot meal (during a short rest) | 1 more box than the rest gives |
| Vigor tonic | 3 Stamina (proposal) |
| Mana elixir | 2, 6 or 14 Mana by quality (to be confirmed) |

### Healing magic

Alchemy heals by closing the flesh; Harmony makes natural regeneration resonate. Healing is an effect like any other, paid in Mana and capped by Tier.

| Effect | Value | Schools |
|---|---|---|
| Stabilize a creature at 0 boxes | 0 | Alchemy, Harmony (basic spell) |
| Heal: the target regains 1 box | 1 per box | Alchemy, Harmony |
| Resting song: during a short rest, the party regains 1 more box | 1 | Harmony, out of combat |

Healing combines with other effects: Heal + Offset to heal at range, Heal + Area to heal the whole party (value 4). A creature at 0 boxes that regains a box wakes up.

The Aegis protects rather than heals. Aegis shield, value 2: until your next turn, an ally reduces the damage they take by 1 (boxes / Vitality points).

## 10. Game Master's chapter

### Converting a D&D monster

Evasion = the monster's AC. Thresholds, boxes and Mastery follow its CR smoothly, with no jumps between tiers. The Bestiary on this site does the math automatically.

- **Minor** = 0 (no armor value); **Major** = 7 + CR (rounded).

- **Boxes** = HP ÷ (4 + CR), rounded, at least 1.

- **Mastery Tier of its attacks** = 1 + CR ÷ 4.5, rounded, between 1 and 5 (CR 1: 1, CR 5: 2, CR 10: 3, CR 15: 4, CR 17+: 5).

Example: an ogre (CR 2, 59 HP): Major 9, 10 boxes, Tier 1. A young red dragon (CR 10, 178 HP): Major 17, 13 boxes, Tier 3.

### The rest of the stat block

- **Abilities**: Physical Power = STR, Physical Finesse = DEX, Physical Resilience = CON; Mental Power = INT, Mental Finesse = average of INT and WIS, Mental Resilience = WIS; Social Power and Finesse = CHA, Social Resilience = average of WIS and CHA (modifiers). The monster then has **6 stats like a player**: Power, Finesse and Resilience as rows, Physical, Mental and Social as columns; each cell of its matrix = its row + its column. The six are picked to match these nine values as closely as possible, favouring the Physical column and the cells it attacks with.

- **Proficient saves**: STR, DEX, CON give the Physical domain; INT, WIS the Mental; CHA the Social. Add the Tier.

- **Attacks and DCs**: like characters, a monster hits with its modifier only (the D&D proficiency bonus is dropped); DC = 8 + modifier + Tier. Weapon damage: Tier dice of the weapon die + the Matrix cell used to hit (the same modifier as the attack).

- **Breaths and recharge abilities**: the GM chooses the recharge, 1 to 3 turns. Damage = Tier dice per turn of recharge: every turn, 1 × Tier dice; with 3 turns of recharge (as in D&D), 3 × Tier dice. A Tier 5 dragon breathes 5d6 every turn, or 15d6 every 3 turns. The recharge drops by one turn at the start of each of its turns.

- **Other damage** (auras, poisons, extra damage on a hit) keeps its D&D dice. Compared to thresholds, it costs at most 2 boxes.

- **Distances** in tiles (5 ft = 1 tile); **healing and hit points** in boxes (HP ÷ (4 + CR)).

- A condition "for 1 minute, save again each turn" becomes a **persistent** condition.

- In Luparis, **every dragon is chaotic neutral**.

### Spellcasting

A monster that casts spells uses the same rules as a character: its **Mental Power** is the spell modifier. Each school it knows has a Tier; its basic strike is d20 + Mental Power and deals the school Tier in d8 dice + its Mental Power, and the DC of its effects is 8 + Mental Power + the school Tier. Mana and the shared repertoire effects follow chapter 5. A monster's innate spell attack follows this rule too.

### Ruling an unexpected effect

Find the D&D spell closest to the player's idea. Its level gives the value: levels 1 to 3, same value; 4 and 5, value 4; 6 and up, value 5.

### Terrain

On the tactical map: +1 half cover, +2 cover, +3 impassable obstacle; −1 difficult terrain, −2 impassable.

### Money

Four coins, each worth **100 of the previous one**: 100 copper pieces (cp) = 1 silver piece (sp), 100 sp = 1 gold piece (gp), 100 gp = 1 luparium (L). Prices in the rules and the world are given in gp. Suggested merchant prices follow the official rules (SRD): 1 Luparis gp = 1 SRD gp, so 1 SRD sp = 10 sp and 1 SRD cp = 1 sp; armours, more finely graded in Luparis, are priced in order of protection. A character's purse is kept on their sheet; there is no weight or encumbrance.

## 11. Adventurers' Guild

### Affiliation agreement

A company registers with a Guild office or branch. The register records the company's name, members, representative, home branch and rank. It pays a **10 GP company filing fee** on registration and whenever its membership changes or it joins another company. Each filing incurs one payment per affected company. Filing fees are one-off charges.

A company may review commissions at its rank or below, negotiate their terms and ask the Guild to arbitrate. It agrees to honor the terms it accepts, report new dangers and failures, and declare mission-related revenue and expenses.

The Guild posts its rate at each office or branch. **The place where the company signs its affiliation agreement sets the Guild share** for the life of the agreement, including for commissions carried out elsewhere. Suggested rates for the GM are **10%** for a basic waystation, **20%** for a branch managing commissions and **30%** for an office providing substantial support.

### Ranks and rewards

A new company starts at Rank D. The level suggests how experienced the group should be, and danger describes the risk of the mission. Each amount is the **gross reward for the whole company**. The GM adjusts it for the local economy, mission length and expected expenses. They may raise a reward that would barely cover essential expenses.

| Rank | Suggested level | Gross reward | Danger |
|---|---|---|---|
| D | 1–2 | 10–50 GP | Low |
| C | 3–4 | 50–200 GP | Moderate |
| B | 5–8 | 200–1,000 GP | High |
| A | 9–12 | 1,000–5,000 GP | Deadly |
| S | 13–16 | 5,000–25,000 GP | Catastrophic |
| SS | 17–20 | Negotiated | Existential threat |
| SSS | Outside the scale | Unique, negotiated | Beyond the scale |

The company may apply for the next rank after three approved commissions at its current rank. The Guild reviews its reports, reliability and ability to handle the dangers of the higher rank. The GM may require a trial commission. **SSS — Unique** is an exceptional distinction for legendary adventurers outside ordinary advancement. The GM sets the terms for awarding it and negotiates each SSS commission individually.

### Accepting and completing a commission

1. **Before departure**, the branch where the company accepts the commission records the objective, deadline, required evidence and reward. It confirms the rate in the signed affiliation agreement.

1. **On return**, the representative submits the report and agreed evidence. The branch approves the mission, records a failure or accepts partial completion under the contract. Payment follows approval.

1. **At settlement**, net profit is the actual revenue from the commission (the reward and any agreed additional proceeds), less agreed and documented direct expenses. The branch applies the affiliation rate to positive net profit. The company keeps the balance. A break-even mission or loss yields no Guild share.

Private work carries no Guild share. If the company wants Guild services for private work, it agrees to the terms in writing before using them.

A company affiliated at 20% carries out a commission in a region where the local rate is 10%. It receives 40 GP and documents 10 GP in expenses. Net profit is 30 GP. The Guild collects 6 GP at the signed rate, leaving 24 GP in profit for the company to share.

### Sanctions and withdrawal

A good-faith report of failure is reviewed under the signed terms. Fraud, unjustified abandonment or concealed revenue may result in a warning, restitution, suspension or, for serious or repeated violations, expulsion. The company may make its case to the Guild office before a decision. It may also withdraw by notifying its home branch and settling outstanding commissions and payments.

### First Rank D commissions

- The **escort (20 GP)** takes a cart to the waystation and brings back a signed receipt.

- The **gathering commission (15 GP)** calls for three intact bundles of plants delivered to the herbalist.

- The **investigation (25 GP)** calls for finding out who is stealing from the granary and presenting a verifiable clue.

- For the **rescue (40 GP)**, bring back a messenger stranded by a flood and notify the waystation.

- For the **extermination (30 GP)**, rid a mill of giant rats and have someone verify the grain can be reached again.

## 12. Accounts and campaigns

No account is needed to play: the site works locally, in your browser. An account keeps your characters online, so you can find them on another computer.

The site owner creates the campaigns. Each campaign member has a role, chosen by the owner: **GM** or **player**.

You join a campaign by an **invitation**: a single-use link, valid for 14 days. Once it has been used, the link is done.

Each online character is in **one campaign at a time** (or none). The player picks that campaign on the character's full sheet.

A character's XP is given by the campaign GM.

If the same character is changed on two devices, **the online version wins**: your version is kept as a "local copy". Nothing is ever deleted silently.

The **players' journal** (Compendium › Journal) is shared by the whole campaign: every member, player or GM, can add, edit or delete a note. Each note keeps its history, and a deleted note goes to the bin, where anyone can restore it.

## 13. Coming next

- Balancing the XP costs after the first tests

- Out-of-combat utility magic (Tier 0)

- More talents after the first sessions

- Simulating light armor, two-weapon and archer builds
