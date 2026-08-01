# Assets

Top-down **16×16** pixel art for Bend Simulator. Keep tile size consistent so packs can mix.

## Layout

```
assets/
├── sources/          # Unmodified downloaded packs (zip extracts go here)
├── tiles/
│   ├── main-sheet.png              # Mini City Builder
│   ├── lo-bit-city-set.png         # Lo Bit City (magenta = transparent)
│   ├── kenney-tiny-town-packed.png # Kenney Tiny Town
│   ├── kenney-tiny-farm-packed.png # Kenney Tiny Farm
│   ├── terrain/                    # Sliced grass/water (optional)
│   └── roads/                      # Sliced asphalt/sidewalks (optional)
├── buildings/        # Civic anims + sliced building sprites
├── vehicles/         # Cars, trucks, buses
├── characters/       # Pedestrians / workers (optional)
├── ui/               # Buttons, icons, cursors, panels
├── audio/
│   ├── sfx/
│   └── music/
├── fonts/
└── ATTRIBUTIONS.md   # License credits — update when you add a pack
```

## Workflow

1. Download a pack into `sources/<pack-name>/` (keep originals intact).
2. Copy only what you use into the folders above (prefer sliced PNGs / named sprites).
3. Add a row to `ATTRIBUTIONS.md` with name, author, license, and URL.
4. Prefer **16×16** grid-aligned tiles. Note any exceptions in attributions.

## Recommended starter packs

| Pack | Role | License |
|------|------|---------|
| [Mini City Builder](https://qwaukstak.itch.io/mini-city-builder) | Core buildings, roads, UI | CC BY 4.0 |
| [Lo Bit City](https://greywyrd.itch.io/lo-bit-city) | Modular modern city | Free (credit) |
| [Kenney Tiny Town](https://kenney.nl/assets/tiny-town) | Town tiles (imported) | CC0 |
| [Kenney Tiny Farm](https://kenney.nl/assets/tiny-farm) | Rural / farm tiles (imported) | CC0 |
| [RareOnion City Asset Pack](https://rareonion.itch.io/city-asset-pack) | Full sim building set | See itch page |
| [LimeZu Modern Exteriors](https://limezu.itch.io/modernexteriors) | Polished streets (optional buy) | See itch page |
