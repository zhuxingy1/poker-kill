import { describe, it, expect } from 'vitest'
import { calculateDamage, countQuadSets, resolveCardEffects, canPlayCards, isGameOver } from '../game-rules'
import { Card, Player } from '../types'

function makeCard(rank: string, suit: string = 'hearts'): Card {
  return { id: `${suit}-${rank}`, suit: suit as any, rank: rank as any }
}

function makePlayer(overrides: Partial<Player> = {}): Player {
  return {
    id: 'p1', name: 'Test',
    character: { id: 'test', name: 'Test', tier: 'C', stats: { hp: 500, attack: 0, defense: 0, handLimit: 7, healPerTurn: 0 }, passives: [] },
    hp: 500, maxHp: 500, attack: 0, defense: 0, handLimit: 7, hand: [], alive: true,
    ...overrides,
  }
}

describe('Game Rules', () => {
  describe('calculateDamage', () => {
    it('should calculate basic attack damage', () => {
      expect(calculateDamage([makeCard('A'), makeCard('3')], 0, 0)).toBe(40)
    })
    it('should subtract defense from damage', () => {
      expect(calculateDamage([makeCard('A'), makeCard('7')], 0, 0, [makeCard('2')])).toBe(50)
    })
    it('should not go below 0 damage', () => {
      expect(calculateDamage([makeCard('A')], 0, 0, [makeCard('8')])).toBe(0)
    })
    it('should apply 9 multiplier after defense', () => {
      expect(calculateDamage([makeCard('K'), makeCard('9')], 0, 0)).toBe(150)
    })
    it('should apply quad 9s as x2 not x5', () => {
      expect(calculateDamage([makeCard('K'), makeCard('9'), makeCard('9'), makeCard('9'), makeCard('9')], 0, 0)).toBe(200)
    })
    it('should apply quad same rank as x5', () => {
      expect(calculateDamage([makeCard('A'), makeCard('A'), makeCard('A'), makeCard('A'), makeCard('3')], 0, 0)).toBe(230)
    })
    it('should add character attack bonus', () => {
      expect(calculateDamage([makeCard('A')], 50, 0)).toBe(60)
    })
  })

  describe('countQuadSets', () => {
    it('should detect quad sets', () => {
      expect(countQuadSets([makeCard('A'), makeCard('A'), makeCard('A'), makeCard('A')])).toBe(1)
    })
    it('should return 0 for no quads', () => {
      expect(countQuadSets([makeCard('A'), makeCard('A'), makeCard('A')])).toBe(0)
    })
  })

  describe('canPlayCards', () => {
    it('should allow playing cards from hand', () => {
      const player = makePlayer({ hand: [makeCard('A'), makeCard('3')] })
      expect(canPlayCards(player, [makeCard('A')])).toBe(true)
    })
    it('should reject cards not in hand', () => {
      const player = makePlayer({ hand: [makeCard('A')] })
      expect(canPlayCards(player, [makeCard('3')])).toBe(false)
    })
    it('should reject empty selection', () => {
      expect(canPlayCards(makePlayer({ hand: [makeCard('A')] }), [])).toBe(false)
    })
  })

  describe('resolveCardEffects', () => {
    it('should draw cards from 5', () => {
      const player = makePlayer()
      const deck = [makeCard('A'), makeCard('3'), makeCard('7')]
      const result = resolveCardEffects([makeCard('5')], player, deck)
      expect(result.drawnCards).toHaveLength(2)
    })
    it('should heal from 10', () => {
      const result = resolveCardEffects([makeCard('10')], makePlayer({ hp: 300 }), [])
      expect(result.healAmount).toBe(200)
    })
    it('should detect steal from J', () => {
      expect(resolveCardEffects([makeCard('J')], makePlayer(), []).stealAttempt).toBe(true)
    })
    it('should detect prevent steal from Q', () => {
      expect(resolveCardEffects([makeCard('Q')], makePlayer(), []).preventSteal).toBe(true)
    })
  })

  describe('isGameOver', () => {
    it('should detect winner when opponent hp <= 0', () => {
      const players = [makePlayer({ id: 'p1', hp: 100 }), makePlayer({ id: 'p2', hp: 0, alive: false })] as [Player, Player]
      expect(isGameOver(players)).toBe('p1')
    })
    it('should return null when both alive', () => {
      const players = [makePlayer({ id: 'p1', hp: 100 }), makePlayer({ id: 'p2', hp: 100 })] as [Player, Player]
      expect(isGameOver(players)).toBeNull()
    })
  })
})
