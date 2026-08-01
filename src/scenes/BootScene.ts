import Phaser from "phaser";

export class BootScene extends Phaser.Scene {
  constructor() {
    super("Boot");
  }

  preload(): void {
    const w = this.cameras.main.width;
    const h = this.cameras.main.height;
    this.add.rectangle(w / 2, h / 2, 240, 16, 0x2a3a4a).setOrigin(0.5);
    const fill = this.add
      .rectangle(w / 2 - 118, h / 2, 4, 12, 0x7ec8a3)
      .setOrigin(0, 0.5);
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

    this.load.image("grass", "assets/kenney/grass.png");
    this.load.image("water", "assets/kenney/water.png");
    this.load.image("pavement", "assets/kenney/pavement.png");
    this.load.image("tree", "assets/kenney/tree.png");
    this.load.image("building_a", "assets/kenney/building_a.png");
    this.load.image("building_b", "assets/kenney/building_b.png");
    this.load.image("building_c", "assets/kenney/building_c.png");
    this.load.image("building_d", "assets/kenney/building_d.png");

    const v = Date.now();
    const landmarks = [
      "lm_shevlin",
      "lm_nw_crossing",
      "lm_riley",
      "lm_pine_nursery",
      "lm_pilot_butte",
      "lm_pavilion",
      "lm_amphitheater",
      "lm_drake",
      "lm_downtown",
      "lm_box_factory",
      "lm_old_mill",
      "lm_phils",
      "lm_bachelor",
      "lm_museum",
    ];
    for (const key of landmarks) {
      this.load.image(key, `assets/game/landmarks/${key}.png?v=${v}`);
    }

    // Autotiled road pieces (N/E/S/W bitmask 00–15)
    for (let mask = 0; mask < 16; mask++) {
      const key = `road_${mask.toString().padStart(2, "0")}`;
      this.load.image(key, `assets/game/roads/${key}.png?v=${v}`);
    }
    this.load.image("road", `assets/game/roads/road_10.png?v=${v}`); // fallback EW
    this.load.image("roundabout", `assets/game/roundabout.png?v=${v}`);
    this.load.image("bridge", `assets/game/bridge.png?v=${v}`);
    this.load.image("brewery", `assets/game/brewery.png?v=${v}`);
    this.load.image("dog_park", `assets/game/dog_park.png?v=${v}`);
    this.load.image("pickleball", `assets/game/pickleball.png?v=${v}`);
    this.load.image("volleyball", `assets/game/volleyball.png?v=${v}`);
    this.load.image("gear_store", `assets/game/gear_store.png?v=${v}`);
    this.load.image("dog", `assets/game/dog.png?v=${v}`);

    // Custom top-down traffic cars (clear vehicle silhouettes)
    const cars = [
      "traffic_car_0",
      "traffic_car_1",
      "traffic_car_2",
      "traffic_car_3",
      "traffic_car_4",
      "traffic_car_5",
      "traffic_car_6",
      "traffic_car_7",
    ];
    for (const key of cars) {
      this.load.image(key, `assets/vehicles/${key}.png?v=${v}`);
    }
    this.load.image("car", `assets/vehicles/traffic_car_0.png?v=${v}`);
    this.load.spritesheet("cars_atlas", `assets/vehicles/traffic-cars.png?v=${v}`, {
      frameWidth: 16,
      frameHeight: 16,
    });
  }

  create(): void {
    this.scene.start("Menu");
  }
}
