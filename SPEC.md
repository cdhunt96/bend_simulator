# Bend City Planning Simulator — Spec

**Working title:** Bend City Planning Simulator  
**Pitch:** A web city planner set in Bend, Oregon. The city starts plain and simple; as population grows, so does traffic. Build roads, roundabouts, parks, breweries, and outdoor amenities to keep residents happy — and earn money from that satisfaction so you can keep building.

**Stack:** [Phaser 3](https://phaser.io/) (TypeScript), browser  
**Session target:** Population / satisfaction–driven run with a clear win / lose / score screen (tune length in playtests; ~15 minutes is a reasonable default)  
**Art:** Top-down **16×16** pixel tiles (mix packs; keep grid consistent). Build an **original tilemap** inspired by a landmark reference — do **not** paste the reference art into the game.

---

## 1. Vision

You are Bend’s transportation and livability czar. The town begins quiet — a simple, readable Bend laid out from local landmarks. People keep moving in. More residents mean more cars on the network. Your job is to keep **traffic flowing** (high throughput, low wait times) and **residents happy** by placing roads, roundabouts, parks, microbreweries, and outdoor activities. Happy residents pay the bills; satisfaction is the engine of your budget.

Tone: playful, local, slightly absurd — not a hard SimCity clone.

### Design pillars

1. **Satisfaction funds the city.** Resident happiness drives income. Keep people content or the budget collapses.
2. **Population growth creates pressure.** The city starts plain; growth brings traffic. Infrastructure and amenities are how you absorb that pressure.
3. **Roundabouts are a tool, not the score.** Use them to keep flow high and wait times low — one lever among roads and amenities for livability.
4. **Our Bend, their landmarks.** Use the landmark reference for *what* and *roughly where*; author an original 16×16 map — never ship the reference image as the playfield.
5. **Bend flavor.** River, butte, outdoor culture, beer, dogs — readable in the first minute.
6. **Spend for vibes.** Lifestyle purchases (gear / IPA / dogs) remain first-class rewards, not afterthoughts.
7. **Vertical slices.** Each milestone ships a complete playable loop with win/lose or score, then deepens systems.

---

## 2. Core loop (full game)

```
City starts simple on our authored Bend tilemap
  → Population grows over time
  → More residents → more traffic on the road network
  → Place roads, roundabouts, parks, breweries, outdoor amenities
  → Keep traffic flow high / wait times low and residents happy
  → Earn money from resident satisfaction
  → Spend on more civic builds OR lifestyle loot
  → Absorb the next wave of growth
  → Until timer / budget / happiness ends the run
```

### Primary goal

**Keep residents happy as Bend grows** — manage traffic and place amenities so satisfaction (and income) stay healthy through the run.

### Secondary goals (score multipliers / flavor)

| Action | Role |
|--------|------|
| Road / bridge | Connect the network so trips can complete |
| Roundabout | Traffic tool: improves flow / cuts wait at busy junctions |
| Microbrewery | Demand sink + Bend identity + happiness / income |
| Park | Happiness / dog walking demand |
| Pickleball court | Peak Bend amenity; generates trips + happiness |
| Beach volleyball court | Summer / river-adjacent demand + happiness |
| Outdoor equipment | Lifestyle spend; boosts outdoor-trip value |
| IPA beers | Lifestyle spend; boosts brewery-related score |
| Dogs | Lifestyle spend; boosts park demand & “Bend authenticity” meter |

### Economy (simple)

- **Income:** primarily from **resident satisfaction** (happy, connected population pays taxes / “vibes revenue”). Completed trips and building placement can contribute as secondary sources.
- **Costs:** road tiles, roundabouts (premium traffic fix), amenities, lifestyle purchases.
- **Pressure:** population grows → trip demand rises → congestion lowers happiness if the network isn’t upgraded.
- **Soft fail:** happiness / authenticity too low → residents unhappy → income dries up → can’t afford upgrades.
- **Hard end:** session timer (if used), or bankruptcy (can’t place anything and no income).

### Map fantasy (Bend)

Author an **original top-down tilemap** inspired by `assets/map/reference-bend-landmarks.png`. That file is **layout / landmark reference only** — do not use it as a game underlay, background, or texture.

**Geography to recreate (relative, not GIS-accurate):**

- **Deschutes River** as the main north–south spine (water tiles; bridges cost extra)
- **Tumalo Creek** branching northwest off the river
- West = forest / trails / mountain energy; east = town / butte / museum
- Sparse starter roads (or none) — player builds the network on top of terrain + landmark seeds

**Landmark seeds (care about these — place as readable destinations / terrain props):**

| Landmark | Rough placement (from reference) | Game role |
|----------|----------------------------------|-----------|
| Shevlin Park | Far NW, forested | Park / outdoor happiness |
| Riley Ranch | North-central on river | Nature / outdoor demand |
| Northwest Crossing | West of river, mid-north | Neighborhood / commercial pod |
| The Pavilion | West of river, mid | Civic / recreation trips |
| Phil’s Trailhead | West / SW | Trail / bike outdoor demand |
| Mt. Bachelor | Far SW (skyline / edge) | Landmark flavor; optional distant trips |
| Amphitheater | River west bank, mid | Culture / evening demand |
| Old Mill | On river, center-south (smokestacks silhouette) | Major destination + identity |
| Drake Park | River bend, center | Park + footbridge vibe |
| Downtown | East of Drake Park | Primary commercial hub |
| Pine Nursery Park | NE | Pickleball / park amenity seed |
| Pilot Butte | Far east / NE hill | Impassable or expensive elevation; landmark |
| Box Factory | Near Old Mill / downtown | Brewery / IPA identity |
| Roundabouts corridor | South-center | Natural place for early traffic tools |
| High Desert Museum | Far SE | Destination + authenticity |

M1 can ship a **subset** (e.g. Downtown, Drake Park, Old Mill, Phil’s Trailhead, Pilot Butte + river). Expand toward the full set by M2–M3.

---

## 3. Player-facing systems

### 3.1 Network (Mini Metro–inspired)

- Click-drag or click-to-place **road segments** on the authored Bend tile grid (over terrain + landmarks).
- **Roundabout** = special intersection tile (or 2×2) that **improves flow** through connected arms (lower wait, higher throughput) — scored as infrastructure quality / traffic relief, not as the win condition.
- Landmark destinations and growing residential demand generate trips when connected by a continuous road path.
- Visual: simple vehicle sprites hop along paths (juice, not deep traffic AI); density should *feel* like it scales with population.

### 3.2 Build menu

| Category | Items |
|----------|--------|
| Transport | Road, Roundabout, Bridge |
| Civic / fun | Microbrewery, Park, Pickleball, Beach volleyball |
| Lifestyle | Outdoor equipment, IPA pack, Dog |

Lifestyle items may be inventory/score cosmetics + buffs rather than map buildings (e.g. dog appears as wandering sprites; IPA stacks in HUD; gear unlocks a trailhead bonus).

### 3.3 HUD

- Timer (if session-timed) or population / growth stage
- Money
- Population
- Happiness / satisfaction (primary meter)
- Traffic health (simple: congestion / wait — optional until traffic systems deepen)
- Lifestyle inventory counts (gear, IPAs, dogs)

### 3.4 End screen

Show: final population, average / peak satisfaction, money earned from happiness, amenities placed, roundabouts used as traffic tools, lifestyle spend, letter grade or Bend nickname (“Livability Legend”, “Still Stuck on Greenwood”, etc.).

---

## 4. Pixel art assets

Prefer **16×16 top-down**. Kenney is the **prototype starter**; Mini City Builder + Lo Bit City fill buildings/UI; optional packs if gaps appear. The playable Bend is an **authored tilemap** (terrain + landmark props), not a photo / illustration underlay.

### 4.1 Primary packs (use these)

| Pack | Role in Bend City Planning Simulator | Link | Status in repo |
|------|--------------------------------------|------|----------------|
| **Kenney – RPG Urban Kit** | **Starting kit:** roads, intersections, vehicles, characters, basic buildings for M1 network prototype | https://kenney-assets.itch.io/rpg-urban-kit | In `assets/sources/kenney-rpg-urban-kit/` |
| **Mini City Builder 16×16** | Buildings, roads, terrain, cars, UI panels/icons, selection cursor, firehouse anims (reuse for civic juice) | https://qwaukstak.itch.io/mini-city-builder | Imported → `assets/tiles/main-sheet.png`, `assets/vehicles/`, `assets/ui/`, `assets/buildings/` |
| **Lo Bit City** | Modular modern roofs, pavement, grass/water, trees, street props (lamps, benches, fountain) — Bend street polish | https://greywyrd.itch.io/lo-bit-city | Imported → `assets/tiles/lo-bit-city-set.png` |
| **Bend landmark reference** | Layout / POI inspiration only — **not** in-game art | Local | `assets/map/reference-bend-landmarks.png` |

### 4.2 Optional / fill gaps

| Pack | When to pull | Link |
|------|--------------|------|
| **Kenney – Pico-8 City** | Only if you want an ultra-minimal alt style for prototypes (not default look) | https://kenney-assets.itch.io/pico-8-city |
| **RareOnion City Asset Pack** | Civic variety (police/hospital/mall-like stand-ins → retheme as brewery/rec) | https://rareonion.itch.io/city-asset-pack |
| **LimeZu Modern Exteriors** | High-polish streets if free packs feel thin for marketing screenshots | https://limezu.itch.io/modernexteriors |

### 4.3 Local paths (game-ready)

See also `assets/README.md` and `assets/ATTRIBUTIONS.md`.

```
assets/
├── tiles/main-sheet.png          # Mini City Builder
├── tiles/lo-bit-city-set.png     # Lo Bit City (magenta = transparent)
├── map/
│   └── reference-bend-landmarks.png  # inspiration only — do not blit into Phaser
├── vehicles/car-sheet.png
├── ui/ui-sheet.png
├── ui/select-animation-sheet.png
├── buildings/firehouse-*         # animation juice
└── sources/kenney-rpg-urban-kit/ # roads/vehicles for M1
```

### 4.4 Asset mapping (game → art)

| Game content | Suggested art source |
|--------------|----------------------|
| Bend playfield | Authored tilemap from pack tiles (grass, water, trees, hills) — layout from reference |
| Landmark seeds | Kitbash buildings/props (Old Mill stacks, downtown strip, park bridge, butte hill) |
| Roads / intersections | Kenney RPG Urban Kit + Mini City Builder roads |
| Roundabout | Compose from road ring + center island (grass/fountain from Lo Bit City); custom 2×2 if needed |
| River / creek / trees | Lo Bit City + Mini City terrain |
| Microbrewery / Box Factory | Shop / industrial / restaurant tiles; beer-adjacent signage later |
| Park | Grass + trees + fountain/bench props (Lo Bit City) |
| Pickleball / volleyball | Court = flat colored tiles + prop kitbash; balls/players optional from Kenney characters |
| Vehicles | Kenney + `car-sheet.png` |
| UI | `ui-sheet.png` + select animation |
| Dogs / pedestrians | Kenney RPG Urban Kit characters (dog may need simple custom 16×16 if missing) |
| Outdoor gear / IPA icons | UI sheet icons or simple custom HUD icons |

**License note:** Credit Greywyrd (Lo Bit City) and follow each pack’s terms; Kenney RPG Urban Kit is CC0. Keep `ATTRIBUTIONS.md` updated. The landmark reference PNG is design reference only — do not redistribute as game art unless you have rights / credit for that illustration.

---

## 5. Milestones (each must be playable end-to-end)

Every milestone is a **vertical slice**: bootable web build, place stuff, earn/spend something, end a run with a score. Later milestones deepen the same loop — they do not replace “toy” builds with unrelated demos.

### Milestone 1 — “Growing pains” (network + growth slice)

**Playable fantasy:** Our own simple Bend tilemap (river + a few landmark seeds). Population grows; connect destinations with roads and use roundabouts to keep traffic moving; finish a short run scored on satisfaction / survival under growth.

**Must ship**

- Phaser boot + tilemap camera (pan/zoom optional but nice)
- **Authored Bend tilemap** from pack tiles — layout guided by `assets/map/reference-bend-landmarks.png` (do **not** display that PNG in-game)
- Terrain: Deschutes River spine + grass/trees; Pilot Butte as a hill mass if space allows
- Landmark seeds (minimum 3–4 labeled destinations), e.g. **Downtown**, **Drake Park**, **Old Mill**, **Phil’s Trailhead**
- Render roads + at least one vehicle (Kenney RPG Urban Kit / existing sheets)
- Place **roads** and **roundabouts** (roundabout costs money; improves local flow, does **not** increment a “circles score”)
- Simple path connectivity: if A connected to B, generate trips
- **Population growth** over the run that increases trip demand
- Income tied at least partly to **satisfaction** (even a stub formula is fine in M1)
- Starting budget; can’t place without funds
- HUD: money, population, happiness, timer (**5–8 min** for M1 is OK if full session feels empty)
- End screen: population reached, satisfaction, money leftover

**Out of scope for M1**

- Lifestyle shop, full landmark roster, amenities beyond seeds, deep congestion model, audio polish
- Using the reference illustration as a sprite / background

**Exit criteria**

- Fresh player recognizes “this is Bend-ish” (river + named landmarks) and the loop “population grows → traffic → build to keep people happy → earn money” within 60 seconds  
- A full run completable without console errors  

---

### Milestone 2 — “Brewery, park, pickleball” (town slice)

**Playable fantasy:** Same growth + network loop, plus place Bend amenities so happiness has more levers; default session length tuned toward a full run (~**15 minutes** if that still feels right).

**Must ship**

- Buildables: **microbrewery, park, pickleball court, beach volleyball court**
- Amenities become destinations and **boost resident happiness** when connected / in reach
- Roundabouts clearly feel like a **traffic tool** (busy junctions improve when one is placed)
- Income tuning so satisfaction revenue supports roads + amenities under rising population
- Happiness / authenticity meter (parks + amenities up; congestion / isolation down — keep rules few)
- Use Mini City Builder + Lo Bit City for building/terrain variety (Kenney still fine for roads/vehicles)
- Selection cursor / UI from `assets/ui/`
- Soft fail: meter empty → income penalty → run effectively over

**Out of scope for M2**

- Lifestyle purchases (gear / IPA / dogs), deep traffic microsimulation

**Exit criteria**

- Player can earn a “decent” grade by balancing network, roundabouts, and amenities under growth  
- Each amenity type is visually distinct on the map  

---

### Milestone 3 — “Dogs & IPAs” (lifestyle + shippable slice)

**Playable fantasy:** Full loop — growth, traffic tools, amenities, lifestyle spends, Bend nickname endcard. Ship-quality vertical slice.

**Must ship**

- Lifestyle spend: **outdoor equipment, IPA beers, dogs** (costs money; grants buffs + end-score flair)
  - Gear → outdoor/trail trips worth more / outdoor happiness up  
  - IPA → brewery trips / brewery happiness–income up  
  - Dogs → park demand up + wandering dog sprites
- Buffs visible in HUD
- Full run with win/lose/grade and shareable summary (“12k residents, 4 dogs, 9 IPAs, traffic mostly chill”)
- Juice: vehicle motion scaling with population, place SFX placeholders, roundabout place feedback
- Credits string for art packs (reference map stays out of the ship build unless licensed)
- Basic responsive canvas (desktop-first; playable in browser)

**Stretch (nice, not required)**

- Local storage high scores  
- One alternate growth scenario (e.g. “Smoke week” happiness drain)  
- Custom roundabout tile art  

**Exit criteria**

- Feels like the game on the box: growing Bend + traffic tools + amenities + dumb lifestyle economy  
- Friend can play unattended for a full session and laugh once  

---

## 6. Technical requirements

| Item | Requirement |
|------|-------------|
| Runtime | Desktop Chrome/Firefox/Safari latest |
| Language | TypeScript + Vite (recommended) + Phaser 3 |
| Resolution | Integer scale from 16×16 tiles (e.g. 16px tiles × zoom) |
| Map | Authored Phaser tilemap (terrain + landmarks); reference PNG is design-only |
| Persistence | Optional; M3 stretch only |
| Repo layout | `src/` game code, `assets/` art (existing), `SPEC.md` this doc |
| Attribution | Ship credits; keep `assets/ATTRIBUTIONS.md` authoritative |

### Suggested early architecture

- `Boot` / `Menu` / `Play` / `Results` scenes  
- Grid model: tile types, landmark nodes, graph of road connectivity  
- Data: landmark catalog keyed to reference layout (id, grid cell, type, label)  
- Systems: `BuildSystem`, `PopulationSystem`, `TripSystem`, `TrafficFlow`, `Economy`, `Satisfaction`  
- Data-driven build catalog (cost, happiness effect, traffic effect, income)

---

## 7. Balancing targets (starting points — tune in playtests)

| Knob | M1 | M2–M3 |
|------|----|-------|
| Run length | 5–8 min | ~15 min (tune to growth curve) |
| Starting money | High enough for first roads + one roundabout | Same, then tune |
| Population ramp | Gentle early; sharp mid-run | Same shape, higher peak |
| Roundabout cost | Premium vs road; worth it at busy junctions | Remains premium traffic fix |
| Amenity cost | — | Mid; happiness ROI clear |
| Lifestyle cost | — | Tempting dump of spare cash |
| Win fantasy | Survive growth with decent happiness | High satisfaction at peak pop + mixed amenities + some lifestyle |

---

## 8. Non-goals (for these three milestones)

- Multiplayer / MMO  
- True GIS accuracy or full traffic microsimulation  
- Using the watercolor / illustrated reference as the in-game map  
- 3D / isometric  
- Zoning simulation (RCI), utilities, progressive tax code  
- Mobile-first touch UX (mouse/keyboard first)  
- Roundabout count as the primary score

---

## 9. Open implementation notes

1. **Map from reference:** Translate `assets/map/reference-bend-landmarks.png` into a hand-authored tile layer + landmark node list. Match relative positions (river spine, west trails, east downtown/butte) — not pixel-for-pixel art.
2. **Landmark silhouettes:** Old Mill (three stacks), Pilot Butte (brown hill), Downtown strip, and Drake Park bridge are the highest-priority “you are in Bend” reads.
3. **Roundabout art:** No pack guarantees a perfect roundabout — kitbash a ring road + green center (Lo Bit fountain optional). South-center of the map is a natural early hotspot.
4. **Pickleball / volleyball:** Likely kitbash courts from flat tiles + props; Pine Nursery Park is the natural pickleball seed.
5. **Satisfaction formula:** Keep M1 stubby (e.g. connected demand served − congestion penalty); deepen in M2 with amenities.

---

## 10. Milestone checklist (summary)

| Milestone | Playable deliverable | Assets focus |
|-----------|----------------------|--------------|
| **M1** | Authored Bend tilemap + landmark seeds + roads + roundabouts-as-tools + population growth + satisfaction income | Kenney / Mini City / Lo Bit terrain + buildings; reference PNG for layout only |
| **M2** | + fuller landmark set + amenities + happiness levers under traffic pressure | Mini City Builder + Lo Bit City buildings/props |
| **M3** | + lifestyle (gear / IPA / dogs) + endcard + credits | Best-fit mix; custom icons if needed |

When M3 exits criteria are met, the project is a complete demo of the game — not a tech prototype waiting for a rewrite.
