import { describe, it, expect } from 'vitest'
import { createDeck, shuffleDeck, CARD_EFFECTS } from '../cards'

describe('Card definitions', () => {
  it('should create a 54-card deck', () => {
    const deck = createDeck()
    expect(deck).toHaveLength(54)
  })
  it('should have correct attack values', () => {
    expect(CARD_EFFECTS['A'].attack).toBe(10)
    expect(CARD_EFFECTS['3'].attack).toBe(30)
    expect(CARD_EFFECTS['7'].attack).toBe(70)
    expect(CARD_EFFECTS['K'].attack).toBe(100)
  })
  it('should have correct defense values', () => {
    expect(CARD_EFFECTS['2'].defense).toBe(30)
    expect(CARD_EFFECTS['4'].defense).toBe(60)
    expect(CARD_EFFECTS['6'].defense).toBe(90)
    expect(CARD_EFFECTS['8'].defense).toBe(120)
  })
  it('should have correct special effects', () => {
    expect(CARD_EFFECTS['5'].drawCards).toBe(2)
    expect(CARD_EFFECTS['9'].damageMultiplier).toBe(1.5)
    expect(CARD_EFFECTS['10'].heal).toBe(200)
    expect(CARD_EFFECTS['J'].steal).toBe(true)
    expect(CARD_EFFECTS['Q'].preventSteal).toBe(true)
  })
  it('joker should have attack and draw options', () => {
    expect(CARD_EFFECTS['RED_JOKER'].attack).toBe(300)
    expect(CARD_EFFECTS['RED_JOKER'].drawCards).toBe(3)
  })
  it('deck should be shuffled', () => {
    const deck1 = createDeck()
    const deck2 = shuffleDeck([...deck1])
    expect(deck1.map(c => c.id).join()).not.toBe(deck2.map(c => c.id).join())
  })
})
