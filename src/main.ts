import Phaser from "phaser";
import { BootScene } from "./scenes/BootScene";
import { MenuScene } from "./scenes/MenuScene";
import { PlayScene } from "./scenes/PlayScene";
import { ResultsScene } from "./scenes/ResultsScene";

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: "game",
  backgroundColor: "#1a2330",
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: 960,
    height: 640,
    expandParent: true,
  },
  input: {
    activePointers: 3,
  },
  pixelArt: true,
  scene: [BootScene, MenuScene, PlayScene, ResultsScene],
};

declare global {
  interface Window {
    __BEND_GAME__?: Phaser.Game;
  }
}

window.__BEND_GAME__?.destroy(true);
const game = new Phaser.Game(config);
window.__BEND_GAME__ = game;

if (import.meta.hot) {
  import.meta.hot.accept(() => {
    window.__BEND_GAME__?.destroy(true);
    window.__BEND_GAME__ = new Phaser.Game(config);
  });
}
