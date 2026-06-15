import Phaser from 'phaser'

export class CardSprite extends Phaser.GameObjects.Container {
  private cardBg: Phaser.GameObjects.Graphics
  private rankText: Phaser.GameObjects.Text
  private suitText: Phaser.GameObjects.Text
  private cardId: string
  private isFaceUp: boolean

  constructor(scene: Phaser.Scene, x: number, y: number, cardData: { id: string; rank: string; suit: string }) {
    super(scene, x, y)
    this.cardId = cardData.id
    this.isFaceUp = cardData.rank !== 'hidden'

    this.cardBg = scene.add.graphics()
    this.rankText = scene.add.text(0, -10, '', { fontSize: '24px', fontFamily: 'Arial', color: '#fff' }).setOrigin(0.5)
    this.suitText = scene.add.text(0, 15, '', { fontSize: '18px', fontFamily: 'Arial', color: '#fff' }).setOrigin(0.5)

    this.add([this.cardBg, this.rankText, this.suitText])
    this.setSize(70, 100)
    this.setInteractive()
    this.drawCard(cardData)
    scene.add.existing(this)
  }

  private drawCard(data: { rank: string; suit: string }) {
    this.cardBg.clear()
    if (!this.isFaceUp) {
      this.cardBg.fillStyle(0x2d3436)
      this.cardBg.fillRoundedRect(-35, -50, 70, 100, 8)
      this.cardBg.lineStyle(2, 0x636e72)
      this.cardBg.strokeRoundedRect(-35, -50, 70, 100, 8)
      this.rankText.setText('')
      this.suitText.setText('')
      return
    }
    this.cardBg.fillStyle(0xffffff)
    this.cardBg.fillRoundedRect(-35, -50, 70, 100, 8)
    this.cardBg.lineStyle(2, 0x444444)
    this.cardBg.strokeRoundedRect(-35, -50, 70, 100, 8)
    const suitSymbols: Record<string, string> = { hearts: '♥', diamonds: '♦', clubs: '♣', spades: '♠', joker: '★' }
    const isRed = data.suit === 'hearts' || data.suit === 'diamonds' || data.suit === 'joker'
    const color = isRed ? '#e94560' : '#333'
    this.rankText.setText(data.rank).setColor(color)
    this.suitText.setText(suitSymbols[data.suit] || '').setColor(color)
  }

  playAttackAnimation(targetX: number, targetY: number): Promise<void> {
    return new Promise((resolve) => {
      this.scene.tweens.add({
        targets: this, x: targetX, y: targetY, scaleX: 1.2, scaleY: 1.2,
        duration: 300, ease: 'Power2', yoyo: true, onComplete: () => resolve(),
      })
    })
  }

  playHealAnimation(): Promise<void> {
    return new Promise((resolve) => {
      this.scene.tweens.add({
        targets: this, y: this.y - 30, duration: 300, ease: 'Power2', yoyo: true,
        onComplete: () => resolve(),
      })
    })
  }

  getCardId(): string { return this.cardId }
}
