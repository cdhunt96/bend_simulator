import Phaser from "phaser";
import { RUN_SECONDS, STARTING_HEARTS } from "../game/constants";
import { DIFFICULTIES, type DifficultyId } from "../game/difficulty";

export class MenuScene extends Phaser.Scene {
  private difficulty: DifficultyId = "normal";
  private diffButtons: Array<{
    id: DifficultyId;
    box: Phaser.GameObjects.Rectangle;
    label: Phaser.GameObjects.Text;
  }> = [];
  private diffBlurb!: Phaser.GameObjects.Text;

  constructor() {
    super("Menu");
  }

  create(): void {
    const { width, height } = this.cameras.main;
    this.difficulty = "normal";
    this.diffButtons = [];

    this.add.rectangle(0, 0, width, height, 0x1a2330).setOrigin(0);
    this.add
      .rectangle(width * 0.32, 0, 52, height, 0x3a7ca5, 0.35)
      .setOrigin(0.5, 0);

    this.add
      .text(width / 2, height * 0.08, "BEND CITY PLANNING", {
        fontFamily: "Georgia, serif",
        fontSize: "34px",
        color: "#f4f7f2",
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, height * 0.145, "Simulator", {
        fontFamily: "monospace",
        fontSize: "14px",
        color: "#9bb0a0",
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, height * 0.185, "version 1.1", {
        fontFamily: "monospace",
        fontSize: "12px",
        color: "#7a8a7c",
      })
      .setOrigin(0.5);

    const blurb = [
      "Bend's roads are already built. Place roundabouts as traffic grows.",
      "Add breweries, parks, and courts to keep residents happy.",
      `Start with ${STARTING_HEARTS} hearts — lose one each minute satisfaction is under 10%.`,
      "",
      `Timer: ${Math.round(RUN_SECONDS / 60)} minutes`,
      "Tap tools below in-game  ·  drag to pan  ·  pinch / ± zoom",
    ].join("\n");

    this.add
      .text(width / 2, height * 0.34, blurb, {
        fontFamily: "monospace",
        fontSize: "12px",
        color: "#d5e0d6",
        align: "center",
        lineSpacing: 4,
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, height * 0.48, "DIFFICULTY", {
        fontFamily: "monospace",
        fontSize: "13px",
        color: "#9bb0a0",
      })
      .setOrigin(0.5);

    const gap = Math.min(150, width * 0.3);
    const btnW = Math.min(130, width * 0.28);
    const startX = width / 2 - gap;
    DIFFICULTIES.forEach((d, i) => {
      const x = startX + i * gap;
      const y = height * 0.56;
      const box = this.add
        .rectangle(x, y, btnW, 44, 0x2a3a4a)
        .setStrokeStyle(2, 0x5a6a5c)
        .setInteractive({ useHandCursor: true });
      const label = this.add
        .text(x, y, d.label, {
          fontFamily: "monospace",
          fontSize: "16px",
          color: "#e8f0e8",
        })
        .setOrigin(0.5);

      const pick = () => {
        this.difficulty = d.id;
        this.refreshDiffButtons();
      };
      box.on("pointerdown", pick);
      label.setInteractive({ useHandCursor: true }).on("pointerdown", pick);
      this.diffButtons.push({ id: d.id, box, label });
    });

    this.diffBlurb = this.add
      .text(width / 2, height * 0.64, "", {
        fontFamily: "monospace",
        fontSize: "12px",
        color: "#b8c8ba",
      })
      .setOrigin(0.5);

    this.refreshDiffButtons();

    const bx = width / 2;
    const by = height * 0.78;
    const startW = Math.min(320, width - 40);
    const hit = this.add
      .rectangle(bx, by, startW, 52, 0x7ec8a3)
      .setInteractive({ useHandCursor: true });

    const startLabel = this.add
      .text(bx, by, "START PLANNING", {
        fontFamily: "monospace",
        fontSize: "20px",
        color: "#1a2330",
      })
      .setOrigin(0.5);

    const start = () =>
      this.scene.start("Play", { difficulty: this.difficulty });
    hit.on("pointerover", () => hit.setFillStyle(0x9ee0bb));
    hit.on("pointerout", () => hit.setFillStyle(0x7ec8a3));
    hit.on("pointerdown", start);
    startLabel.setInteractive({ useHandCursor: true }).on("pointerdown", start);

    this.input.keyboard?.once("keydown-ENTER", start);
    this.input.keyboard?.once("keydown-SPACE", start);

    this.input.keyboard?.on("keydown-LEFT", () => this.nudgeDiff(-1));
    this.input.keyboard?.on("keydown-RIGHT", () => this.nudgeDiff(1));

    this.add
      .text(
        width / 2,
        height * 0.9,
        "Tap a difficulty  ·  Tap Start (or Enter / Space)",
        {
          fontFamily: "monospace",
          fontSize: "12px",
          color: "#7a8a7c",
        },
      )
      .setOrigin(0.5);
  }

  private nudgeDiff(dir: number): void {
    const idx = DIFFICULTIES.findIndex((d) => d.id === this.difficulty);
    const next = (idx + dir + DIFFICULTIES.length) % DIFFICULTIES.length;
    this.difficulty = DIFFICULTIES[next].id;
    this.refreshDiffButtons();
  }

  private refreshDiffButtons(): void {
    for (const b of this.diffButtons) {
      const selected = b.id === this.difficulty;
      b.box.setFillStyle(selected ? 0x7ec8a3 : 0x2a3a4a);
      b.box.setStrokeStyle(2, selected ? 0x9ee0bb : 0x5a6a5c);
      b.label.setColor(selected ? "#1a2330" : "#e8f0e8");
    }
    const cfg = DIFFICULTIES.find((d) => d.id === this.difficulty)!;
    this.diffBlurb.setText(cfg.blurb);
  }
}
