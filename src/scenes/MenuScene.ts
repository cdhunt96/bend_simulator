import Phaser from "phaser";
import {
  BRIDGE_COST,
  ROAD_COST,
  ROUNDABOUT_COST,
  RUN_SECONDS,
} from "../game/constants";

export class MenuScene extends Phaser.Scene {
  constructor() {
    super("Menu");
  }

  create(): void {
    const { width, height } = this.cameras.main;

    this.add.rectangle(0, 0, width, height, 0x1a2330).setOrigin(0);
    this.add
      .rectangle(width * 0.35, 0, 48, height, 0x3a7ca5, 0.35)
      .setOrigin(0.5, 0);

    this.add
      .text(width / 2, height * 0.14, "BEND CITY PLANNING", {
        fontFamily: "Georgia, serif",
        fontSize: "38px",
        color: "#f4f7f2",
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, height * 0.23, "Simulator — Milestone 1", {
        fontFamily: "monospace",
        fontSize: "14px",
        color: "#9bb0a0",
      })
      .setOrigin(0.5);

    const blurb = [
      "Bend starts quiet. Population grows. Traffic follows.",
      "Connect Downtown, Drake Park, Old Mill, and Phil's Trailhead.",
      "Keep residents happy — satisfaction pays the bills.",
      "Roundabouts are a traffic tool, not the score.",
      "",
      `Road $${ROAD_COST}  ·  Roundabout $${ROUNDABOUT_COST}  ·  Bridge $${BRIDGE_COST}`,
      `Timer: ${Math.round(RUN_SECONDS / 60)} minutes`,
      "",
      "Keys: 1 Road · 2 Roundabout · 3 Bridge",
      "Click / drag to build",
    ].join("\n");

    this.add
      .text(width / 2, height * 0.48, blurb, {
        fontFamily: "monospace",
        fontSize: "14px",
        color: "#d5e0d6",
        align: "center",
        lineSpacing: 5,
      })
      .setOrigin(0.5);

    const bx = width / 2;
    const by = height * 0.8;
    const hit = this.add
      .rectangle(bx, by, 320, 56, 0x7ec8a3)
      .setInteractive({ useHandCursor: true });

    const label = this.add
      .text(bx, by, "START PLANNING", {
        fontFamily: "monospace",
        fontSize: "20px",
        color: "#1a2330",
      })
      .setOrigin(0.5);

    const start = () => this.scene.start("Play");
    hit.on("pointerover", () => hit.setFillStyle(0x9ee0bb));
    hit.on("pointerout", () => hit.setFillStyle(0x7ec8a3));
    hit.on("pointerdown", start);
    label.setInteractive({ useHandCursor: true }).on("pointerdown", start);

    this.input.keyboard?.once("keydown-ENTER", start);
    this.input.keyboard?.once("keydown-SPACE", start);

    this.add
      .text(width / 2, height * 0.9, "or press Enter / Space", {
        fontFamily: "monospace",
        fontSize: "12px",
        color: "#7a8a7c",
      })
      .setOrigin(0.5);
  }
}
