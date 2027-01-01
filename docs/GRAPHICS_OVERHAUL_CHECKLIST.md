# Complete graphics overhaul checklist

Tracks every current visual category, including unfinished art. Source catalogue: [graphics-inventory.json](graphics-inventory.json). Regenerate with `node scripts/audit-graphics.mjs`; verify with `--check`.

| Category | Status | Remaining work |
|---|---|---|
| Unit base artwork | present | play-scale faction/direction review |
| Unit animation | partial | 64 kinds, independent directions, work variants and dedicated death sheets |
| Elite unit visuals | partial | remaining Elite lines, independent directions, death sheets and Xbox acceptance; [production detail](ELITE_ART_PRODUCTION.md) |
| Building artwork | partial | faction architecture and dedicated age/construction/damage sheets (shared age fittings, staged reveals/scaffolds and native damage overlays now implemented) |
| Terrain and coasts | partial | biome-specific integration and repetition review |
| Natural resources | partial | tree/death states and physical Xbox resource/wildlife readability |
| Fish traps | partial | waterline/readability review on Xbox |
| Relics | partial | hardware readability and animated pickup/deposit presentation |
| Combat and world effects | partial | dedicated destruction/impact art and full effects acceptance (shared projectile families and building fire/smoke now implemented) |
| HUD, menus and command wheels | partial | complete icon set, scene backgrounds and Xbox readability review |
| Minimap and multiplayer presentation | partial | full match and large scene acceptance |
| Xbox Series S Edge image/performance | unverified | physical Xbox 50/75/100 percent picture presets and large land/naval benchmarks |

## Painted movement/activity roster

Lou Chuan, Catapult Galleon, Missionary, Fire Archer, Jian Swordsman, Sun Jian, Tiger Cavalry, Xianbei Raider, Cao Cao, White Feather Guard, War Chariot, Liu Bei, Hei Guang Cavalry, Traction Trebuchet, Liao Dao, Mounted Trebuchet, Iron Pagoda, Grenadier, Jarl, Hearth Troop, Jomsviking, Blackwood Archer, Ibirapema Warrior, Guecha Warrior, Temple Guard, Kona, Bolas Rider, Champi Scout, Eagle Scout, Karambit Warrior, Genitour, Camel Archer, Mounted Crossbowman, Fire Lancer, Rocket Cart, Varangian Guard, Clubman, Bowman, Slinger, Scout, Cavalry, Chariot, Chariot Archer, Camel Rider, War Elephant, Hoplite, Stone Thrower, Ballista, Scout Ship, Fire Galley, Catapult Trireme, Hoplite, Immortal (Spear), Immortal (Bow), Persian War Chariot, Strategos, Hippeus, Polemarch, Phalangite, Companion Cavalry, Rhomphaia Warrior, Sannahya War Elephant, Pattiyodha Longbowman, Lembos.

All 157 playable kinds have native painted or original procedural fallback artwork. Dedicated directional/work/death art still requires review across the full roster; an eight-frame sheet is not eight independent directions. New gameplay/DLC catalogue entries must also receive art and acceptance coverage.
