import type { Card, Player } from '@poker-kill/shared'
import type { LocalGameState } from './localGame'
import { CARD_EFFECTS } from '@poker-kill/shared'

const RANK_ORDER = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']

export function aiTryInventorMod(state: LocalGameState): void {
  const aiPlayer = state.players[1]
  if (aiPlayer.character.id !== 'inventor') return
  if (state._inventorModifiedCardId) return
  if (aiPlayer.hand.length === 0) return

  // Prefer weak cards to upgrade (2→3, 3→4, 4→5 are good draws/defense)
  const priorities = ['2', '3', '4', 'A', '5', '6', '7', '8', '9', '10']
  for (const rank of priorities) {
    const card = aiPlayer.hand.find(c => c.rank === rank)
    if (card) {
      state._inventorModifiedCardId = card.id
      const idx = RANK_ORDER.indexOf(card.rank)
      const newRank = idx !== -1 && idx < RANK_ORDER.length - 1 ? RANK_ORDER[idx + 1] : '?'
      state.messages.push({ type: 'info', text: `电脑 改造了 ${card.rank} → ${newRank}`, timestamp: Date.now() })
      return
    }
  }
}

export function aiTryPlant(state: LocalGameState): void {
  const aiPlayer = state.players[1]
  if (aiPlayer.character.id !== 'farmer') return
  if (state._plantCooldown > 0) return
  if (aiPlayer.hand.length === 0) return

  // Plant a low-value card (prefer non-attack cards)
  const priorities = ['Q', '2', '4', '6', '8', 'J', '10', '5', 'A', '3', '7', 'K', '9']
  for (const rank of priorities) {
    const card = aiPlayer.hand.find(c => c.rank === rank && c.rank !== 'RED_JOKER' && c.rank !== 'BLACK_JOKER')
    if (card) {
      state._plantedCardId = card.id
      state._plantCooldown = 2
      state.messages.push({ type: 'info', text: `电脑 亮出一张牌【播种】，下回合可当5`, timestamp: Date.now() })
      return
    }
  }
  // Fallback: plant first non-joker card
  const fallback = aiPlayer.hand.find(c => c.rank !== 'RED_JOKER' && c.rank !== 'BLACK_JOKER')
  if (fallback) {
    state._plantedCardId = fallback.id
    state._plantCooldown = 2
    state.messages.push({ type: 'info', text: `电脑 亮出 ${fallback.rank}【播种】，下回合可当5`, timestamp: Date.now() })
  }
}

export function aiDecideCards(hand: Card[], opponent: Player, self: Player): Card[] {
  const selected: Card[] = []
  const usedIds = new Set<string>()

  const add = (card: Card) => {
    if (!usedIds.has(card.id)) {
      selected.push(card)
      usedIds.add(card.id)
    }
  }

  const getCards = (rank: string) => hand.filter(c => c.rank === rank && !usedIds.has(c.id))
  const getAttackCards = () => hand.filter(c => {
    if (usedIds.has(c.id)) return false
    const e = CARD_EFFECTS[c.rank]
    return e?.attack && e.attack > 0
  }).sort((a, b) => {
    const va = CARD_EFFECTS[a.rank]?.attack || 0
    const vb = CARD_EFFECTS[b.rank]?.attack || 0
    return vb - va
  })

  const hpRatio = self.hp / self.maxHp
  const opponentHpRatio = opponent.hp / opponent.maxHp

  const jokers = hand.filter(c => c.rank === 'RED_JOKER' || c.rank === 'BLACK_JOKER')
  if (jokers.length > 0) {
    if (opponentHpRatio < 0.5) {
      add(jokers[0])
    } else if (hpRatio < 0.5 || hand.length <= 3) {
      add(jokers[0])
    } else {
      add(jokers[0])
    }
  }

  const nines = getCards('9')
  const realAttacks = getAttackCards()
  if (nines.length >= 4 && realAttacks.length >= 1) {
    nines.slice(0, 4).forEach(add)
    realAttacks.slice(0, 2).forEach(add)
    return selected
  }

  if (hpRatio < 0.25) {
    getCards('10').forEach(add)
  }

  if (opponentHpRatio < 0.15) {
    const allAttacks = getAttackCards()
    allAttacks.slice(0, 4).forEach(add)
    return selected
  }

  const steals = getCards('J')
  if (steals.length > 0 && opponent.hand.length > 0) {
    steals.forEach(add)
  }

  const attacks = getAttackCards()
  if (opponentHpRatio < 0.4 && attacks.length >= 2) {
    attacks.slice(0, 3).forEach(add)
    const n = getCards('9')
    if (n.length > 0) n.slice(0, 1).forEach(add)
  } else if (attacks.length > 0) {
    attacks.slice(0, 2).forEach(add)
    const n = getCards('9')
    if (n.length > 0 && attacks.length >= 2) n.slice(0, 1).forEach(add)
  }

  if (hpRatio < 0.5 && selected.length === 0) {
    getCards('5').forEach(add)
  }

  if (selected.length === 0 && hand.length > 0) {
    const playable = hand.filter(c => c.rank !== 'Q' && !usedIds.has(c.id))
    const priority = ['5', '10', 'K', 'A', '7', '3']
    for (const rank of priority) {
      const cards = playable.filter(c => c.rank === rank)
      if (cards.length > 0) { add(cards[0]); break }
    }
    if (selected.length === 0 && playable.length > 0) add(playable[0])
  }

  return selected
}

export function aiJokerChoice(self: Player, opponent: Player): 'attack' | 'draw' {
  const opponentHpRatio = opponent.hp / opponent.maxHp
  const handRatio = self.hand.length / self.handLimit

  if (opponentHpRatio < 0.3) return 'attack'
  if (opponentHpRatio > 0.6 && self.hp < self.maxHp * 0.4) return 'draw'
  if (handRatio < 0.4) return 'draw'
  if (self.hp < opponent.hp) return 'attack'
  return Math.random() < 0.5 ? 'attack' : 'draw'
}
