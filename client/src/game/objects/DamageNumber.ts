import Phaser from 'phaser'

export class DamageNumber extends Phaser.GameObjects.Text {
  constructor(scene: Phaser.Scene, x: number, y: number, value: number, type: 'damage' | 'heal') {
    const color = type === 'damage' ? '#e94560' : '#6ab04c'
    const prefix = type === 'damage' ? '-' : '+'
    super(scene, x, y, `${prefix}${value}`, {
      fontSize: '32px', fontFamily: 'Arial', color, fontStyle: 'bold',
      stroke: '#000', strokeThickness: 3,
    })
    this.setOrigin(0.5)
    scene.add.existing(this)
    this.playAnimation()
  }

  private playAnimation() {
    this.scene.tweens.add({
      targets: this, y: this.y - 60, alpha: 0, duration: 1000, ease: 'Power2',
      onComplete: () => this.destroy(),
    })
  }
}
