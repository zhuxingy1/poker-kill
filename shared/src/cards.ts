import { Card, CardSuit, CardRank, CardEffect } from './types'

export const CARD_EFFECTS: Record<string, CardEffect> = {
  'A': { attack: 10 },
  '2': { defense: 30 },
  '3': { attack: 30 },
  '4': { defense: 60 },
  '5': { drawCards: 2 },
  '6': { defense: 90 },
  '7': { attack: 70 },
  '8': { defense: 120 },
  '9': { damageMultiplier: 1.5 },
  '10': { heal: 200 },
  'J': { steal: true },
  'Q': { preventSteal: true },
  'K': { attack: 100 },
  'RED_JOKER': { attack: 300, drawCards: 3 },
  'BLACK_JOKER': { attack: 300, drawCards: 3 },
}

const REGULAR_SUITS: CardSuit[] = ['hearts', 'diamonds', 'clubs', 'spades']
const REGULAR_RANKS: CardRank[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']

let cardIdCounter = 0

export function createDeck(): Card[] {
  const deck: Card[] = []
  for (const suit of REGULAR_SUITS) {
    for (const rank of REGULAR_RANKS) {
      deck.push({ id: `card-${++cardIdCounter}`, suit, rank })
    }
  }
  deck.push({ id: `card-${++cardIdCounter}`, suit: 'joker', rank: 'RED_JOKER' })
  deck.push({ id: `card-${++cardIdCounter}`, suit: 'joker', rank: 'BLACK_JOKER' })
  return deck
}

export function shuffleDeck(deck: Card[]): Card[] {
  const shuffled = [...deck]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  return shuffled
}

export function getCardEffect(card: Card): CardEffect {
  return CARD_EFFECTS[card.rank] || {}
}
