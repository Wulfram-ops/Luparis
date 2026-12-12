# Luparis — Game rules

Source : https://luparis.fr/rules/en.html — text generated for AI assistants.

## Cheat sheet

#### Rolls

**d20 + bonus against a DC**: 10 easy, 15 medium, 20 hard, 25 very hard, 30 nearly impossible. Bonus = stat + skill, **+10 at most**.

Failure ≤ DC−4 · **grey** DC−3 to DC−1 · clean DC to DC+4 · brilliant DC+5 · feat on a natural 20 · **natural 1 = critical failure**, always.

#### Combat

**2 AP** per turn (3 from level 13). Attack 1 AP, basic spell 1 AP, area spell 2 AP. Infusion and Apex: 0 AP.

1 free reaction per round; each AP kept pays for one more. A grey hit deals **half damage**.

#### Defence

**Evasion** = 10 + Dexterity + Wisdom (armour reduces Dexterity).

**Armour** removes an amount **per die** of the attack. Light 0, medium 1 (Dex +2 max), heavy 2 (no Dex), great shield +1.

#### Damage and HP

**Damage** = Mastery dice + stat.

**HP** = Toughness × 10, + Toughness × 2 at each new tier. Toughness 2, 3 or 4.

#### Saves

d20 + the Resilience that fits the threat (Physical, Mental or Social), without your tier.

DC = 8 + the source's stat + its tier. [to confirm: 8 or 10]

#### Distances

1 tile = 5 ft (1.5 m). Tiles are counted in straight lines, never diagonally: a diagonal step costs 2 tiles, 10 ft (7 tiles along one axis and 2 along the other = 9 tiles, 45 ft); +5 ft per height level.

Luparis is played with a d20, without classes, with little to track: hit points, an Evasion, an armour, Mana or Stamina. When this book is silent, the GM decides, with D&D 5e as a guide.

**Status of the rules: new base of 10 December 2026, to be tested in play.** What is not marked is decided. [proposal]: idea not validated yet. [to finish]: open topic. The site's character sheet and Bestiary follow these rules (the Bestiary with the conversion proposed in chapter 10); the talents and Foundry still follow the old system until they are updated.

## 1. Stats

A character has **nine stats**, laid out as a matrix: a field (Physical, Mental, Social) crossed with a way of acting (Power, Finesse, Resilience). The situation picks the cell: lifting a portcullis is Physical Power; spotting a trap, Mental Finesse.

|  | Power | Finesse | Resilience |
|---|---|---|---|
| Physical | Strength | Dexterity, Evasion | Withstand poison, fatigue, a grip |
| Mental | Intelligence, knowledge | Wisdom, perception, investigation | Resist magic, fear |
| Social | Intimidation, authority | Persuasion, deception | Resist influence, charm |

The **Resilience** column is used for saving throws.

- **Creation**: 5 points to spread over the nine cells. [to finish: can a cell go below 0?]

- **Cap**: +5 per cell at the highest level. [proposal] +3 at Novice and Adept, +4 at Master and Legend, +5 at Myth.

### Casting path and martial path

Schools of magic are tied to no stat. At creation, each character picks **the cell they cast their spells with**, from who they are: the scholar with Mental Power, someone who prays to spirits or keeps a pact with Social Finesse, the druid who commands nature with Social Power. That cell is used for all their spells. A fighter does the same for their weapons (the brute with Physical Power, the duellist with Physical Finesse). A talent can change a path or add one.

## 2. Levels and advancement

There are no classes: mage, bruiser, tank or hybrid are ways of building a character. Levels go from **1 to 30**, in five tiers.

| Tier | Levels | Value |
|---|---|---|
| Novice | 1–6 | 1 |
| Adept | 7–12 | 2 |
| Master | 13–18 | 3 |
| Legend | 19–24 | 4 |
| Myth | 25–30 | 5 |

**Levelling up**: the GM announces it at the story's big moments. There is no XP to earn or spend. At each level, make **one choice**:

- +1 rank in a school of magic, a weapon or a martial gesture;

- +1 Mastery (one more damage die);

- a talent;

- +1 to a stat.

[proposal] A rank never exceeds the tier value; Mastery never exceeds tier + 1.

Learning through the story (a master, a grimoire, a pact) is still possible, as an event: the GM offers it.

### Toughness and hit points

**Toughness** says how much a character can take: 2 (frail, often the mage), 3 (hybrid), 4 (bruiser or tank; armour is what makes the tank).

**HP = Toughness × 10**, then **+ Toughness × 2** at each new tier (levels 7, 13, 19 and 25).

| Toughness | Novice | Adept | Master | Legend | Myth |
|---|---|---|---|---|---|
| 2 | 20 | 24 | 28 | 32 | 36 |
| 3 | 30 | 36 | 42 | 48 | 54 |
| 4 | 40 | 48 | 56 | 64 | 72 |

Rule of thumb: a mage falls after 2 attacks, a bruiser after 4, a tank after 6 at most.

Toughness is paid from the **5 ability points** of character creation: 2 is free, 3 costs 1 point, 4 costs 2 points. A sturdy mage is less gifted elsewhere.

### Gear and money

Four coins, each worth **100 of the previous one**: 100 copper pieces (cp) = 1 silver piece (sp), 100 sp = 1 gold piece (gp), 100 gp = 1 luparium (L). Prices are given in gp; merchants' prices follow the official rules (SRD): 1 Luparis gp = 1 SRD gp. The purse is kept on the sheet. **There is no encumbrance**: the weight of an armour is paid in Evasion.

## 3. Rolls

- A check: **d20 + stat + skill** against a DC. The total bonus never exceeds +10. Without pressure, you may **take 10** instead of rolling.

- An attack: **d20 + your path's stat + rank** in the weapon or school, against the target's Evasion. [proposal]

- Advantage and disadvantage: roll two d20s and keep the higher or the lower.

### The range of success

| Result | Roll | What happens |
|---|---|---|
| Critical failure | natural 1 | Always a failure, and things go wrong. |
| Failure | DC − 4 or less | Missed. |
| Grey success | DC − 3 to DC − 1 | Done, with a cost (the lock gives, but loudly). In combat: a hit, **half damage**. |
| Clean success | DC to DC + 4 | Done. |
| Brilliant success | DC + 5 and more | Done, with a little extra. |
| Feat | natural 20 | The best possible result. In combat: a critical hit, damage dice doubled. |

Chance of success, grey included: (24 + bonus − DC) ÷ 20. With +5 against DC 15: 70%.

### Saving throws

Roll **d20 + the Resilience that fits the threat**: breaking free of a grip, Physical Resilience; holding firm against an illusion, Mental Resilience. You do not add your tier. The DC is **8 + the source's fitting stat + its tier** (a monster's grapple: 8 + its Physical Power + its tier). [to confirm: base 8 or 10]

[proposal] Talent "Seasoned resilience": add your tier to the saves of one Resilience.

### Conditions

BlindedDisadvantage on its attacks, advantage against it.CharmedCan't attack the charmer.DeafenedCan't hear. Exhaustion−2 to d20s and −1 tile of movement per level; death at 6.FrightenedDisadvantage while it sees the source; can't approach it.GrappledCan't move. IncapacitatedNo AP and no reactions.InvisibleAdvantage on its attacks, disadvantage against it.ParalyzedIncapacitated; a melee hit is a critical. PetrifiedIncapacitated, resistance to all damage.PoisonedDisadvantage on attacks and checks.ProneCrawls; disadvantage on its attacks; advantage on melee against it. RestrainedCan't move; disadvantage on attacks and Physical saves; advantage against it.StunnedIncapacitated, fails Physical saves; advantage against it.UnconsciousIncapacitated, prone; a melee hit is a critical.

## 4. The combat turn

Everyone acts on their turn with **action points (AP)**. [to finish: initiative; meanwhile, d20 + Dexterity]

|  | AP per turn | Reactions |
|---|---|---|
| Hero, levels 1–12 | 2 | 1 |
| Hero, level 13 and up | 3 | 1 |
| Normal monster | 2 | 1 |
| Mini-boss | 3 | 1 |
| Boss | 4 | 2 |

- **Attack**: 1 AP. A second attack in the same turn deals **−5 damage** (not to hit). [proposal: half damage instead]

- **Basic spell**: 1 AP. **Area spell**: 2 AP. The greatest spells cost 3 AP.

- **Infusion and Apex**: 0 AP; they are already paid in Mana or Stamina.

- **Haste** and similar effects: +1 AP. [proposal: 4 AP at most]

- **Reaction**: one free per round (opportunity attack, parry, counterspell, stepping in). Each AP kept at the end of your turn pays for one more reaction until your next turn.

[proposal] Moving up to your speed (6 tiles): 1 AP. Taking guard: 1 AP, +2 Evasion until your next turn. Stepping in: take the blow instead of an adjacent ally, with your own armour.

### Distances and terrain

1 tile = 5 ft (1.5 m). Tiles are counted in straight lines, never diagonally: a diagonal step costs 2 tiles, 10 ft (7 tiles along one axis and 2 along the other = 9 tiles, 45 ft); +5 ft per height level.

On the battle map: +1 partial cover, +2 cover, +3 impassable obstacle; −1 difficult terrain, −2 impassable.

## 5. Defence: Evasion and armour

Dodging and taking a blow are two separate things. **Evasion** says whether you are hit; **armour** reduces what gets through.

**Evasion = 10 + Dexterity + Wisdom**: you read the attack (Wisdom) and move out of its way (Dexterity). Armour hinders moving, never reading: it reduces or removes Dexterity, Wisdom always counts. [provisional numbers]

| Armour | Reduction per die of the attack | Dexterity in Evasion |
|---|---|---|
| None or light | 0 | full |
| Medium | 1 | +2 at most |
| Heavy | 2 | none |
| Great shield (on top) | +1 |  |

An ogre hits a tank in heavy armour for 2d8 + 4 = 13. Two dice: the armour removes 4. The tank loses 9 HP.

- **Wearing heavy armour** takes training, taken as a talent. No heavy armour at creation. A tank pays for their sturdiness: you are not a tank and a heavy hitter at once.

- [proposal] A die reduced by armour always deals at least 1; the flat bonus is not reduced.

- **Small shields**: an Evasion bonus (buckler and round shield +1, heater +2). [provisional numbers]

- **Armour without training**: it protects, but costs −2 Evasion. [provisional number]

- [to finish] Enchanted heavy armours.

## 6. Damage, healing and rest

**Damage = Mastery dice + stat**. **Mastery** is the number of dice: it rises with levels, and an ally can raise it for a while. The die depends on the weapon or the gesture. [to finish: die sizes]

- Damage types are those of D&D (slashing, fire, necrotic…); resistance = half, vulnerability = double.

- Damage from several schools does not add up on one spell.

### At 0 HP

[to finish] Knock-out and death. Meanwhile: at 0 HP you fall unconscious and make death saves as in D&D.

### Healing and rest

[to finish] Meanwhile: a heal uses the closest D&D spell or potion, its dice adjusted to the tier (Novice as is, Adept ×¾, Master and above half the dice). Short rest (1 h): all Stamina. Long rest (8 h): all HP and Mana, and one level of exhaustion less.

## 7. Magic

Eight schools. Each has its own damage type.

| School | Damage | What it touches |
|---|---|---|
| **Surge** (Afflux) | Force | Currents of raw energy, without element. |
| **Prism** (Prisme) | Fire, cold, lightning, acid | The elements. |
| **Crucible** (Creuset) | Physical | Matter, transformed by magic. |
| **Aegis** (Égide) | Radiant (holy) | Protection and light. |
| **Eidolon** | Necrotic | The dead and souls. |
| **Mirage** | Psychic | Minds and illusions. |
| **Harmony** (Harmonie) | Thunder | Waves and vibrations. |
| **Horizon** | Space-time | Space and time. Nothing resists it, except creatures of time. |

### Casting a spell

- The player **describes the effect** they want; their **rank** in the school sets its limit. An effect costlier than the rank is impossible.

- The spell is cast with the character's **casting path** (chapter 1) and costs **Mana**.

- **Mana** comes from school ranks. [proposal: 2 × the sum of the ranks]

- **Infusion**: adds an effect or a damage type to an attack, never dice. Two infusions on one blow are allowed, at a higher cost. [to finish: the cost]

[to finish] The grid of effects per rank (damage, area, range, duration, Mana), with example spells. Meanwhile, the spells and Mana costs of the site's sheet are kept. For an unexpected effect, the GM looks for the closest D&D spell.

## 8. Weapons, gestures and Stamina

A fighter advances like a mage: they take **ranks** in their weapons and their **gestures** (strike, parry, throw, disarm…). Their techniques are paid in **Stamina**, which comes from their martial ranks, as Mana comes from schools. A hybrid has both.

- **Apex**: the fighter's great technique; it is paid in Stamina, never in Mana, and costs no AP.

- A fighter may also put everything into Mastery (more dice) instead of learning techniques.

[to finish] The grid of gestures and techniques at rank 1.

## 9. Talents

A talent is one of the choices offered at each level. The list is **shared and open**: everyone picks from it, with no class or class requirement. Examples already planned: training to wear medium or heavy armour, changing or adding a casting or martial path.

[to finish] The list of talents. Those still on the site's sheet belong to the old system (bought with XP).

## 10. GM chapter

[to finish] **Monster balance is in progress.** The figures below are the latest version tested in simulation, not a settled rule. The site's Bestiary already applies them, with the conversion proposed below.

### What is settled

- A monster's values depend on **its tier**, never on the group facing it.

- An ordinary fight lasts **about 3 rounds**; a boss, **6 to 8**.

- **Encounter budget in seats**: one hero = 1 seat. Minion ½, normal 1, mini-boss 2, boss 4.

- Monsters' breaths, spells and heals: the D&D dice, adjusted to the tier (Novice as is, Adept ×¾, Master and above half the dice). Weapon attacks do not change.

### Monster values [to finish]

| Tier | Evasion, normal | Mini-boss | Agile boss | Armoured boss | To hit, normal | To hit, mini-boss and boss | HP, normal |
|---|---|---|---|---|---|---|---|
| Novice | 13 | 14 | 16 | 14 | +3 | +4 | 40 |
| Adept | 14 | 15 | 17 | 15 | +3 | +4 | 48 |
| Master | 16 | 17 | 19 | 17 | +4 | +5 | 56 |
| Legend | 17 | 18 | 20 | 18 | +4 | +5 | 64 |
| Myth | 19 | 20 | 22 | 20 | +5 | +6 | 72 |

- HP: minion ¼ of a normal, mini-boss 2.5 times, **boss 9 times**; a boss makes at most 2 attacks per turn, its other AP move, defend and use its abilities. The armoured boss reduces 2 per die.

- Difficulty: easy 0.5 to 0.75 times the number of heroes in seats, normal 1, hard 1.25, deadly 1.5. A lone boss counts as 5 seats. One tier of difference: ×1.5 or ÷1.5.

### Converting a D&D monster [proposal]

- Level = 1.5 × CR, which gives its tier. HP, dice and Multiattack unchanged; Evasion and to hit: the table above. A creature with legendary actions counts as a boss; the GM can change the role.

- The to-hit value is also added to the damage, like a hero's ability: *D&D dice + to hit*.

- Three values, Physical, Mental and Social: the best D&D modifier of each, at most the to-hit value. Saves and checks: d20 + the value that fits. DC of its powers: 8 + best value + tier.

- Breaths, spells and healing (in HP): the D&D dice ×1, ×¾ or ×½ by tier; the recharge stays the D&D one (d6).

- Armour: AC − 10 − Dex. From 0 to 2, none; 3 to 5, 1 per die; 6 and more, 2 per die.

- One-line sheet: *Name — tier, level (CR) — HP — Evasion — armour per die — to hit: dice + flat (× attacks) — AP — special*.

- In Luparis, **all dragons are chaotic neutral**.

The Bestiary's monsters come from the System Reference Document 5.1 by Wizards of the Coast, under the CC BY 4.0 licence, converted for Luparis.

## 11. Adventurers' Guild

### Affiliation agreement

A company registers with a Guild office or branch. The register records the company's name, members, representative, home branch and rank. It pays a **10 GP company filing fee** on registration and whenever its membership changes or it joins another company. Each filing incurs one payment per affected company. Filing fees are one-off charges.

A company may review commissions at its rank or below, negotiate their terms and ask the Guild to arbitrate. It agrees to honor the terms it accepts, report new dangers and failures, and declare mission-related revenue and expenses.

The Guild posts its rate at each office or branch. **The place where the company signs its affiliation agreement sets the Guild share** for the life of the agreement, including for commissions carried out elsewhere. Suggested rates for the GM are **10%** for a basic waystation, **20%** for a branch managing commissions and **30%** for an office providing substantial support.

### Ranks and rewards

A new company starts at Rank D. The level suggests how experienced the group should be, and danger describes the risk of the mission. Each amount is the **gross reward for the whole company**. The GM adjusts it for the local economy, mission length and expected expenses. They may raise a reward that would barely cover essential expenses.

| Rank | Suggested level | Gross reward | Danger |
|---|---|---|---|
| D | 1–3 | 10–50 GP | Low |
| C | 4–6 | 50–200 GP | Moderate |
| B | 7–12 (Adept) | 200–1,000 GP | High |
| A | 13–18 (Master) | 1,000–5,000 GP | Deadly |
| S | 19–24 (Legend) | 5,000–25,000 GP | Catastrophic |
| SS | 25–30 (Myth) | Negotiated | Existential threat |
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

A character's level is given by the campaign GM.

If the same character is changed on two devices, **the online version wins**: your version is kept as a "local copy". Nothing is ever deleted silently.

The **players' journal** (Compendium › Journal) is shared by the whole campaign: every member, player or GM, can add, edit or delete a note. Each note keeps its history, and a deleted note goes to the bin, where anyone can restore it.

## 13. To finish

- Base of the save DC (8 or 10) and the second attack (−5 or half damage)

- Initiative and movement in AP

- Character creation on one page

- Knock-out, death, healing and rest

- Weapon and gesture die sizes

- Grid of magic effects and martial techniques per rank; cost of infusions

- List of talents

- Monster balance and a few monsters ready to play
