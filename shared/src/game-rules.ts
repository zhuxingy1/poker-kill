import { Card, CardEffect, Player, GameState } from './types'
import { getCardEffect } from './cards'

export function countQuadSets(cards: Card[]): number {
  const rankCounts: Record<string, number> = {}
  for (const card of cards) {
    rankCounts[card.rank] = (rankCounts[card.rank] || 0) + 1
  }
  return Object.values(rankCounts).filter(count => count >= 4).length
}

export function calculateDamage(
  attackCards: Card[],
  characterAttack: number,
  characterDefense: number,
  defenseCards: Card[] = [],
  cardAttackOverride?: number,
  cardDefenseOverride?: number,
  disableQuad?: boolean,
): number {
  let totalDefense = characterDefense
  let multiplier = 1

  const rankCounts: Record<string, number> = {}
  for (const card of attackCards) {
    rankCounts[card.rank] = (rankCounts[card.rank] || 0) + 1
  }

  const hasQuadNines = (rankCounts['9'] || 0) >= 4

  let totalAttack = characterAttack

  const processedRanks = new Set<string>()
  for (const card of attackCards) {
    if (processedRanks.has(card.rank)) continue
    processedRanks.add(card.rank)

    const effect = getCardEffect(card)
    const count = rankCounts[card.rank]
    const isQuad = count >= 4

    if (card.rank === '9') {
      if (hasQuadNines) {
        multiplier *= 2
      } else if (effect.damageMultiplier) {
        multiplier *= Math.pow(effect.damageMultiplier, count)
      }
    } else if (effect.attack) {
      if (isQuad && !disableQuad) {
        totalAttack += (cardAttackOverride ?? effect.attack) * count * 5
      } else {
        totalAttack += (cardAttackOverride ?? effect.attack) * count
      }
    }
  }

  for (const card of defenseCards) {
    const effect = getCardEffect(card)
    if (effect.defense) totalDefense += cardDefenseOverride ?? effect.defense
  }

  const rawDamage = totalAttack - totalDefense
  return Math.max(0, Math.floor(rawDamage * multiplier))
}

export function resolveCardEffects(
  cards: Card[],
  player: Player,
  deck: Card[],
): {
  drawnCards: Card[]
  healAmount: number
  stealAttempt: boolean
  preventSteal: boolean
} {
  let healAmount = 0
  let stealAttempt = false
  let preventSteal = false
  let drawCount = 0

  for (const card of cards) {
    const effect = getCardEffect(card)
    if (effect.heal) healAmount += effect.heal
    if (effect.steal) stealAttempt = true
    if (effect.preventSteal) preventSteal = true
    if (effect.drawCards) drawCount += effect.drawCards
  }

  const drawnCards = deck.splice(0, Math.min(drawCount, deck.length))

  return { drawnCards, healAmount, stealAttempt, preventSteal }
}

export function canPlayCards(player: Player, cards: Card[]): boolean {
  if (cards.length === 0) return false
  const handIds = new Set(player.hand.map(c => c.id))
  return cards.every(c => handIds.has(c.id))
}

export function isGameOver(players: [Player, Player]): string | null {
  for (const player of players) {
    if (player.hp <= 0) player.alive = false
  }
  if (!players[0].alive) return players[1].id
  if (!players[1].alive) return players[0].id
  return null
}
