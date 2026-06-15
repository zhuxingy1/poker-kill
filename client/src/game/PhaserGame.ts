import Phaser from 'phaser'
import { BootScene } from './scenes/BootScene'
import { BattleScene } from './scenes/BattleScene'

export function createPhaserGame(parent: string | HTMLElement): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: 800,
    height: 600,
    transparent: true,
    scene: [BootScene, BattleScene],
    physics: { default: 'arcade', arcade: { debug: false } },
  })
}
