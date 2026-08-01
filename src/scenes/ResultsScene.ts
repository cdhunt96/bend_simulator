import Phaser from "phaser";
import type { RunResult } from "../game/constants";
import type { DifficultyId } from "../game/difficulty";

export class ResultsScene extends Phaser.Scene {
  private lastDifficulty: DifficultyId = "normal";

  constructor() {
    super("Results");
  }

  create(data: RunResult): void {
    const { width, height } = this.cameras.main;
    this.add.rectangle(0, 0, width, height, 0x142028).setOrigin(0);

    this.lastDifficulty = (data.difficulty as DifficultyId) || "normal";

    const header = data.outOfLives ? "OUT OF LIVES" : "RUN COMPLETE";
    this.add
      .text(width / 2, height * 0.07, header, {
        fontFamily: "monospace",
        fontSize: "16px",
        color: data.outOfLives ? "#e07070" : "#9bb0a0",
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, height * 0.15, data.nickname ?? "Needs a Map", {
        fontFamily: "Georgia, serif",
        fontSize: "28px",
        color: "#f4f7f2",
      })
      .setOrigin(0.5);

    this.add
      .text(
        width / 2,
        height * 0.22,
        `Grade ${data.grade ?? "C"}  ·  ${data.difficulty ?? "normal"}`,
        {
          fontFamily: "monospace",
          fontSize: "18px",
          color: "#7ec8a3",
        },
      )
      .setOrigin(0.5);

    const ls = data.lifestyle ?? { gear: 0, dogs: 0 };
    const lines = [
      `Hearts left:     ${data.heartsLeft ?? 0}  (lost ${data.heartsLost ?? 0})`,
      `Population:      ${data.population ?? 0}`,
      `Happiness:       ${data.happiness ?? 0}%  (avg ${Math.round(data.avgHappiness ?? 0)}%, peak ${data.peakHappiness ?? 0}%)`,
      `Cash left:       $${data.money ?? 0}`,
      `Trips served:    ${data.trips ?? 0}`,
      `Breweries:       ${data.breweries ?? 0}`,
      `Dog parks:       ${data.dogParks ?? 0}`,
      `Roundabouts:     ${data.roundabouts ?? 0}  (traffic tools)`,
      `Purchases:       ${ls.gear} gear store · ${ls.dogs} dog shelter`,
    ].join("\n");

    this.add
      .text(width / 2, height * 0.48, lines, {
        fontFamily: "monospace",
        fontSize: "14px",
        color: "#d5e0d6",
        align: "left",
        lineSpacing: 5,
      })
      .setOrigin(0.5);

    const bx = width / 2;
    const by = height * 0.78;
    const hit = this.add
      .rectangle(bx, by, 280, 48, 0x7ec8a3)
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
    hit.on("pointerdown", () =>
      this.scene.start("Play", { difficulty: this.lastDifficulty }),
    );

    const menu = this.add
      .text(width / 2, height * 0.9, "Back to menu", {
        fontFamily: "monospace",
        fontSize: "14px",
        color: "#9bb0a0",
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    menu.on("pointerdown", () => this.scene.start("Menu"));

    this.add
      .text(
        width / 2,
        height * 0.96,
        "Art: Kenney · Mini City Builder · Lo Bit City",
        {
          fontFamily: "monospace",
          fontSize: "10px",
          color: "#5a6a5c",
        },
      )
      .setOrigin(0.5);
  }
}
