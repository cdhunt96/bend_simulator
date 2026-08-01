import Phaser from "phaser";
import type { RunResult } from "../game/constants";

export class ResultsScene extends Phaser.Scene {
  constructor() {
    super("Results");
  }

  create(data: RunResult): void {
    const { width, height } = this.cameras.main;
    this.add.rectangle(0, 0, width, height, 0x142028).setOrigin(0);

    this.add
      .text(width / 2, height * 0.12, "RUN COMPLETE", {
        fontFamily: "monospace",
        fontSize: "16px",
        color: "#9bb0a0",
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, height * 0.22, data.nickname ?? "Needs a Map", {
        fontFamily: "Georgia, serif",
        fontSize: "32px",
        color: "#f4f7f2",
      })
      .setOrigin(0.5);

    const lines = [
      `Population:      ${data.population ?? 0}`,
      `Happiness:       ${data.happiness ?? 0}%  (peak ${data.peakHappiness ?? 0}%)`,
      `Cash left:       $${data.money ?? 0}`,
      `Trips served:    ${data.trips ?? 0}`,
      `Roads built:     ${data.roadsBuilt ?? 0}`,
      `Roundabouts:     ${data.roundabouts ?? 0}  (traffic tools)`,
    ].join("\n");

    this.add
      .text(width / 2, height * 0.48, lines, {
        fontFamily: "monospace",
        fontSize: "17px",
        color: "#d5e0d6",
        align: "left",
        lineSpacing: 8,
      })
      .setOrigin(0.5);

    const bx = width / 2;
    const by = height * 0.78;
    const hit = this.add
      .rectangle(bx, by, 260, 48, 0x7ec8a3)
      .setInteractive({ useHandCursor: true });
    this.add
      .text(bx, by, "PLAY AGAIN", {
        fontFamily: "monospace",
        fontSize: "18px",
        color: "#1a2330",
      })
      .setOrigin(0.5);

    hit.on("pointerover", () => hit.setFillStyle(0x9ee0bb));
    hit.on("pointerout", () => hit.setFillStyle(0x7ec8a3));
    hit.on("pointerdown", () => this.scene.start("Play"));

    const menu = this.add
      .text(width / 2, height * 0.88, "Back to menu", {
        fontFamily: "monospace",
        fontSize: "14px",
        color: "#9bb0a0",
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    menu.on("pointerdown", () => this.scene.start("Menu"));
  }
}
