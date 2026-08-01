import Phaser from "phaser";

export class BootScene extends Phaser.Scene {
  constructor() {
    super("Boot");
  }

  preload(): void {
    const w = this.cameras.main.width;
    const h = this.cameras.main.height;
    this.add.rectangle(w / 2, h / 2, 240, 16, 0x2a3a4a).setOrigin(0.5);
    const fill = this.add.rectangle(w / 2 - 118, h / 2, 4, 12, 0x7ec8a3).setOrigin(0, 0.5);
    this.add
      .text(w / 2, h / 2 - 36, "Loading Bend…", {
        fontFamily: "monospace",
        fontSize: "18px",
        color: "#e8f0e8",
      })
      .setOrigin(0.5);

    this.load.on("progress", (p: number) => {
      fill.width = 4 + p * 232;
    });

    // Kenney RPG Urban Pack (game-ready copies)
    this.load.image("grass", "assets/kenney/grass.png");
    this.load.image("water", "assets/kenney/water.png");
    this.load.image("pavement", "assets/kenney/pavement.png");
    this.load.image("tree", "assets/kenney/tree.png");
    this.load.image("building_a", "assets/kenney/building_a.png");
    this.load.image("building_b", "assets/kenney/building_b.png");
    this.load.image("building_c", "assets/kenney/building_c.png");
    this.load.image("building_d", "assets/kenney/building_d.png");

    // Custom / kitbashed gameplay tiles (cache-bust when iterating art)
    const v = Date.now();
    this.load.image("road", `assets/game/road.png?v=${v}`);
    this.load.image("roundabout", `assets/game/roundabout.png?v=${v}`);
    this.load.image("butte", `assets/game/butte.png?v=${v}`);
    this.load.image("bridge", `assets/game/bridge.png?v=${v}`);

    // Vehicle (Mini City Builder car crop — works with Kenney map scale)
    this.load.image("car", "assets/kenney/car.png");
  }

  create(): void {
    this.scene.start("Menu");
  }
}
