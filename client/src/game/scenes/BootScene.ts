import Phaser from 'phaser'

export class BootScene extends Phaser.Scene {
  constructor() { super('BootScene') }

  preload() {
    this.createCardTextures()
  }

  create() {
    this.scene.start('BattleScene')
  }

  private createCardTextures() {
    const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']
    const suits = ['hearts', 'diamonds', 'clubs', 'spades']

    for (const suit of suits) {
      for (const rank of ranks) {
        const key = `card-${suit}-${rank}`
        const g = new Phaser.GameObjects.Graphics(this)
        g.fillStyle(0xffffff)
        g.fillRoundedRect(0, 0, 70, 100, 8)
        g.lineStyle(2, 0x444444)
        g.strokeRoundedRect(0, 0, 70, 100, 8)
        g.generateTexture(key, 70, 100)
        g.destroy()
      }
    }

    for (const color of ['red', 'black']) {
      const key = `card-joker-${color}`
      const g = new Phaser.GameObjects.Graphics(this)
      g.fillStyle(color === 'red' ? 0xe94560 : 0x333333)
      g.fillRoundedRect(0, 0, 70, 100, 8)
      g.generateTexture(key, 70, 100)
      g.destroy()
    }
  }
}
