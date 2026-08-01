# Asset Attributions

List every third-party asset pack used in this project.  
Credit is required when the license asks for it; keep CC0 entries anyway for your own tracking.

**Style target:** top-down, 16-bit, 16×16 tiles.

---

## How to add an entry

Copy the block below for each new pack:

```md
### Pack Name
- **Author:** …
- **Source:** https://…
- **License:** CC0 / CC BY 4.0 / Custom (link license file)
- **Used for:** e.g. roads, residential buildings, UI icons
- **Local path:** `assets/sources/pack-name/`
- **Notes:** tile size, modifications, etc.
```

---

## Packs

### Mini City Builder 16x16 Asset Pack
- **Author:** QwaukStak
- **Source:** https://qwaukstak.itch.io/mini-city-builder
- **License:** CC BY 4.0 (credit appreciated; pack page says credit not required)
- **Used for:** buildings, roads, terrain, vehicles, UI icons/panels, selection markers, firehouse door anims
- **Local path:** `assets/sources/mini-city-builder/`
- **Game-ready copies:**
  - `assets/tiles/main-sheet.png` — buildings + roads + terrain (slice later)
  - `assets/buildings/` — firehouse door sheets/gifs
  - `assets/vehicles/car-sheet.png`
  - `assets/ui/ui-sheet.png`, `select-animation-sheet.png`, `select-animation.gif`
- **Notes:** Imported from `~/Downloads/Assets.zip` (2026-07-30). Main sheet is 544×304; cars 256×128; UI 368×320.

### Lo Bit City
- **Author:** Greywyrd
- **Source:** https://greywyrd.itch.io/lo-bit-city
- **License:** Free to use/modify in commercial & non-commercial projects; credit Greywyrd / https://greywyrd.itch.io/; do not resell or redistribute the tileset (see `assets/sources/lo-bit-city/LICENCE.txt`)
- **Used for:** modular roofs/buildings, pavement, grass/water, trees, street props (lamps, traffic lights, benches, fountain)
- **Local path:** `assets/sources/lo-bit-city/`
- **Game-ready copies:**
  - `assets/tiles/lo-bit-city-set.png` (960×540; magenta chroma key)
  - Source also includes `Lo_bit_city_set.aseprite`
- **Notes:** Imported from `~/Downloads/LO BIT CITY.zip` (2026-07-30). Treat bright magenta as transparent when importing.

### RPG Urban Pack (aka RPG Urban Kit)
- **Author:** Kenney
- **Source:** https://kenney.nl/assets/rpg-urban-pack · https://kenney-assets.itch.io/rpg-urban-kit
- **License:** CC0 1.0 (see `assets/sources/kenney-rpg-urban-kit/License.txt`)
- **Used for:** M1 map base — grass, water, pavement, trees, building destination tiles
- **Local path:** `assets/sources/kenney-rpg-urban-kit/`
- **Game-ready copies:** `public/assets/kenney/` (grass, water, pavement, tree, buildings, tilemap_packed.png)
- **Notes:** Imported from kenney.nl (2026-07-30). Tile size 16×16.

### Tiny Town
- **Author:** Kenney
- **Source:** https://kenney.nl/assets/tiny-town
- **License:** CC0 1.0 (see `assets/sources/kenney-tiny-town/License.txt`)
- **Used for:** town buildings, roads, trees, terrain tiles
- **Local path:** `assets/sources/kenney-tiny-town/`
- **Game-ready copies:**
  - `assets/tiles/kenney-tiny-town-packed.png` (192×176 packed sheet)
  - Individual tiles: `assets/sources/kenney-tiny-town/Tiles/` (132 × 16×16)
- **Notes:** Imported from `~/Downloads/kenney_tiny-town.zip` (2026-07-30). Sheet spacing 1px.

### Tiny Farm
- **Author:** Kenney
- **Source:** https://kenney.nl/assets/tiny-farm
- **License:** CC0 1.0 (see `assets/sources/kenney-tiny-farm/License.txt`)
- **Used for:** rural/farm buildings, crops, fields, fences — good for Bend outskirts
- **Local path:** `assets/sources/kenney-tiny-farm/`
- **Game-ready copies:**
  - `assets/tiles/kenney-tiny-farm-packed.png` (192×176 packed sheet)
  - Individual tiles: `assets/sources/kenney-tiny-farm/Tiles/` (132 × 16×16)
- **Notes:** Imported from `~/Downloads/kenney_tiny-farm.zip` (2026-07-30). Sheet spacing 1px.

### City Asset Pack (16x16)
- **Author:** RareOnion
- **Source:** https://rareonion.itch.io/city-asset-pack
- **License:** See pack page / included license
- **Used for:** _(not yet imported)_
- **Local path:** `assets/sources/rareonion-city-asset-pack/`
- **Notes:** Optional paid pack — civic buildings, roads, props

### Modern Exteriors
- **Author:** LimeZu
- **Source:** https://limezu.itch.io/modernexteriors
- **License:** See pack page / included license
- **Used for:** _(not yet imported)_
- **Local path:** `assets/sources/limezu-modern-exteriors/`
- **Notes:** Optional paid pack — large top-down street/building set

---

## Audio / fonts (add as needed)

_None yet._

---

## In-game credit string (optional)

When you ship, a short credits line can look like:

> Art: Mini City Builder (QwaukStak), Lo Bit City (Greywyrd), Tiny Town & Tiny Farm (Kenney.nl)
