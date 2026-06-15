import Phaser from 'phaser'
import { DamageNumber } from '../objects/DamageNumber'

export class BattleScene extends Phaser.Scene {
  constructor() { super('BattleScene') }

  create() {
    this.events.on('show_damage', (data: { x: number; y: number; value: number; type: 'damage' | 'heal' }) => {
      new DamageNumber(this, data.x, data.y, data.value, data.type)
    })

    this.events.on('card_played', (data: { x: number; y: number; targetX: number; targetY: number }) => {
      const card = this.add.graphics()
      card.fillStyle(0xffffff)
      card.fillRoundedRect(-25, -35, 50, 70, 6)
      card.setPosition(data.x, data.y)
      this.tweens.add({
        targets: card, x: data.targetX, y: data.targetY, alpha: 0,
        duration: 500, ease: 'Power2', onComplete: () => card.destroy(),
      })
    })
  }
}
