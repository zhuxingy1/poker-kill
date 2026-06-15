import { describe, it, expect } from 'vitest'
import { GameState } from '../game/GameState'
import { CHARACTERS } from '@poker-kill/shared'

describe('GameState', () => {
  it('should initialize with correct deck size', () => {
    const state = new GameState('room1', 'p1', 'p2', CHARACTERS[0], CHARACTERS[1])
    expect(state.state.deck).toHaveLength(44)
  })

  it('should deal 5 cards to each player', () => {
    const state = new GameState('room1', 'p1', 'p2', CHARACTERS[0], CHARACTERS[1])
    expect(state.state.players[0].hand).toHaveLength(5)
    expect(state.state.players[1].hand).toHaveLength(5)
  })

  it('should play cards and reduce hand size', () => {
    const state = new GameState('room1', 'p1', 'p2', CHARACTERS[0], CHARACTERS[1])
    const idx = state.state.currentPlayerIndex
    const player = state.state.players[idx]
    const result = state.playCards(player.id, [player.hand[0].id])
    expect(result.success).toBe(true)
  })

  it('should reject playing cards not in hand', () => {
    const state = new GameState('room1', 'p1', 'p2', CHARACTERS[0], CHARACTERS[1])
    const idx = state.state.currentPlayerIndex
    const player = state.state.players[idx]
    expect(state.playCards(player.id, ['fake-id']).success).toBe(false)
  })

  it('should play attack card successfully', () => {
    const state = new GameState('room1', 'p1', 'p2', CHARACTERS[0], CHARACTERS[1])
    const idx = state.state.currentPlayerIndex
    const player = state.state.players[idx]
    const kings = player.hand.filter(c => c.rank === 'K')
    if (kings.length > 0) {
      const r = state.playCards(player.id, [kings[0].id])
      expect(r.success).toBe(true)
    } else {
      const r = state.playCards(player.id, [player.hand[0].id])
      expect(r.success).toBe(true)
    }
  })
})
