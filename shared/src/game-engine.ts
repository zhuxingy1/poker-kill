import {
  Card, Player, Character, GameState, CardRank,
} from './types'
import {
  calculateDamage,
  resolveCardEffects, canPlayCards, isGameOver,
} from './game-rules'
import { createDeck, shuffleDeck, getCardEffect } from './cards'

export interface LocalGameState extends GameState {
  responsePhase: boolean
  jokerChoicePhase: boolean
  stealPhase: boolean
  discardPhase: boolean
  pendingAttack: {
    attackerId: string
    attackCards: Card[]
    characterAttack: number
  } | null
  pendingJoker: {
    playerId: string
    jokerCards: Card[]
  } | null
  pendingSteal: {
    attackerId: string
    stealCards: Card[]
  } | null
  pendingDiscard: {
    playerIdx: number
    excessCount: number
  } | null
  mageShieldUsed: boolean
  attackPlayedThisTurn: boolean
  weapons: { playerIdx: number; attack: number; defense: number }[]
  _jokerAttackDmg: number
  _lastJokerCards: Card[]
  _deferredCards: Card[] | null
  _deferredJokerDmg: number
  _deferredAssassinNineCount: number
  _hunterKillBonus: number
  _taoistNoAttackLastTurn: boolean
  _taoistCounterBoost: boolean
  _werewolfTurnCounter: number
  _demonSoldierCooldown: number
  _leopardUsedShuffle: boolean
  _dragonlingBuffAtk: number
  _dragonlingBuffDef: number
  _skeletonPermanentAtk: number
  _plantedCardId: string | null
  _plantCooldown: number
  _inventorModifiedCardId: string | null
}

const SUIT_SYMBOLS: Record<string, string> = { hearts: '♥', diamonds: '♦', clubs: '♣', spades: '♠' }
const RANK_NAMES: Record<string, string> = { RED_JOKER: '大王', BLACK_JOKER: '小王' }
const RANK_ORDER = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']

export function cardDisplayName(card: Card): string {
  if (card.suit === 'joker') return RANK_NAMES[card.rank] || card.rank
  return `${card.rank}${SUIT_SYMBOLS[card.suit] || ''}`
}

export function cardListDisplay(cards: Card[]): string {
  return cards.map(c => cardDisplayName(c)).join(', ')
}

export function removeFromHand(player: Player, cards: Card[]): void {
  for (const card of cards) {
    const idx = player.hand.findIndex(c => c.id === card.id)
    if (idx !== -1) player.hand.splice(idx, 1)
  }
}

export function discardFromPlayer(state: LocalGameState, cards: Card[], sourcePlayerId: string): void {
  if (cards.length === 0) return
  const scavenger = state.players.find(p => p.id !== sourcePlayerId && p.character.id === 'scavenger' && p.alive)
  if (scavenger) {
    scavenger.hand.push(...cards)
    state.messages.push({ type: 'draw', text: `${scavenger.name} 触发【拾荒】，获得 ${cards.length} 张牌！`, value: cards.length, timestamp: Date.now() })
  } else {
    state.discardPile.push(...cards)
  }
}

export function ensureDeck(state: LocalGameState, minCards: number): void {
  if (state.deck.length >= minCards) return
  const added = shuffleDeck(createDeck())
  state.deck.push(...added)
  state.messages.push({ type: 'info', text: `牌库不足，已补充 ${added.length} 张新牌`, timestamp: Date.now() })
}

export function getPlayerWeaponLimit(character: Character): number {
  return character.id === 'crusader' ? 2 : 1
}

export function cardScore(card: Card): number {
  const e = getCardEffect(card)
  if (card.rank === 'RED_JOKER' || card.rank === 'BLACK_JOKER') return 1000
  let score = e.attack || 0
  if (e.defense) score = Math.max(score, e.defense / 2)
  if (e.heal) score = Math.max(score, e.heal / 2)
  if (e.drawCards) score = Math.max(score, 30)
  if (e.damageMultiplier) score = Math.max(score, 60)
  if (e.steal) score = Math.max(score, 35)
  if (e.preventSteal) score = Math.max(score, 30)
  return score
}

export function recalcWarriorAttack(state: LocalGameState): void {
  for (const player of state.players) {
    if (player.character.id === 'warrior') {
      const excess = Math.max(0, player.hand.length - player.handLimit)
      player.attack = player.character.stats.attack + excess * 40
    }
    if (player.character.id === 'sentry' && player.hand.length < 2) {
      const needed = 2 - player.hand.length
      ensureDeck(state, needed)
      const drawn = state.deck.splice(0, Math.min(needed, state.deck.length))
      player.hand.push(...drawn)
      state.messages.push({ type: 'draw', text: `${player.name} 触发【保留】，补充 ${drawn.length} 张牌`, value: drawn.length, timestamp: Date.now() })
    }
  }
}

export function createLocalGame(char1: Character, char2: Character, player1Id = 'human', player2Id = 'ai', player1Name = '你', player2Name = '电脑'): LocalGameState {
  const deck = shuffleDeck(createDeck())

  const player1: Player = {
    id: player1Id, name: player1Name, character: char1,
    hp: char1.stats.hp, maxHp: char1.stats.hp,
    attack: char1.stats.attack, defense: char1.stats.defense,
    handLimit: char1.stats.handLimit, hand: [], alive: true,
  }
  const player2: Player = {
    id: player2Id, name: player2Name, character: char2,
    hp: char2.stats.hp, maxHp: char2.stats.hp,
    attack: char2.stats.attack, defense: char2.stats.defense,
    handLimit: char2.stats.handLimit, hand: [], alive: true,
  }

  player1.hand = deck.splice(0, 5)
  player2.hand = deck.splice(0, 5)
  for (const p of [player1, player2]) {
    if (p.character.id === 'pope' && p.hand.length < 7) {
      const extra = deck.splice(0, Math.min(2, deck.length))
      p.hand.push(...extra)
    }
  }

  const result: LocalGameState = {
    roomId: 'local',
    players: [player1, player2],
    deck,
    discardPile: [],
    currentTurn: 0,
    currentPlayerIndex: 0,
    phase: 'playing',
    turnNumber: 1,
    lastPlayedCards: [],
    messages: [{ type: 'info', text: '游戏开始！', timestamp: Date.now() }],
    responsePhase: false,
    jokerChoicePhase: false,
    stealPhase: false,
    discardPhase: false,
    pendingAttack: null,
    pendingJoker: null,
    pendingSteal: null,
    pendingDiscard: null,
    mageShieldUsed: false,
    attackPlayedThisTurn: false,
    weapons: [],
    _jokerAttackDmg: 0,
    _lastJokerCards: [],
    _deferredCards: null,
    _deferredJokerDmg: 0,
    _deferredAssassinNineCount: 0,
    _hunterKillBonus: 0,
    _taoistNoAttackLastTurn: false,
    _taoistCounterBoost: false,
    _werewolfTurnCounter: 0,
    _demonSoldierCooldown: 0,
    _leopardUsedShuffle: false,
    _dragonlingBuffAtk: 0,
    _dragonlingBuffDef: 0,
    _skeletonPermanentAtk: 0,
    _plantedCardId: null,
    _plantCooldown: 0,
    _inventorModifiedCardId: null,
  }

  if (player1.character.id === 'blacksmith') {
    result.weapons.push({ playerIdx: 0, attack: 80, defense: 0 })
  }
  if (player2.character.id === 'blacksmith') {
    result.weapons.push({ playerIdx: 1, attack: 80, defense: 0 })
  }

  return result
}

export function playLocalCards(
  state: LocalGameState,
  playerId: string,
  cards: Card[],
  jokerOption?: 'attack' | 'draw',
): { success: boolean; message?: string; needResponse?: boolean; needJokerChoice?: boolean; needStealResponse?: boolean } {
  if (state._deferredJokerDmg > 0) {
    state._jokerAttackDmg += state._deferredJokerDmg
    state._deferredJokerDmg = 0
  }
  if (state._deferredAssassinNineCount > 0) {
    state._jokerAttackDmg += state._deferredAssassinNineCount * 180
    state._deferredAssassinNineCount = 0
  }
  const player = state.players.find(p => p.id === playerId)
  if (!player) return { success: false, message: 'Player not found' }
  if (state.responsePhase || state.jokerChoicePhase || state.stealPhase)
    return { success: false, message: 'Cannot play during response' }
  const playerIdx = playerId === state.players[0].id ? 0 : 1
  if (state.currentPlayerIndex !== playerIdx)
    return { success: false, message: 'Not your turn' }
  if (!canPlayCards(player, cards)) return { success: false, message: 'Invalid cards' }

  const jokerCards = cards.filter(c => c.rank === 'RED_JOKER' || c.rank === 'BLACK_JOKER')
  const otherCards = cards.filter(c => c.rank !== 'RED_JOKER' && c.rank !== 'BLACK_JOKER')
  if (jokerCards.length === 0) state._lastJokerCards = []

  if (jokerCards.length > 0 && !jokerOption) {
    state.pendingJoker = { playerId, jokerCards }
    state.jokerChoicePhase = true
    state.messages.push({ type: 'info', text: `${player.name} 使用了 ${cardListDisplay(jokerCards)}！选择攻击或摸牌`, timestamp: Date.now() })
    return { success: true, needJokerChoice: true }
  }

  if (jokerCards.length > 0 && jokerOption) {
    if (jokerOption === 'attack' && state.attackPlayedThisTurn) {
      return { success: false, message: '本回合已出过攻击牌' }
    }
    removeFromHand(player, jokerCards)
    discardFromPlayer(state, jokerCards, playerId)
    if (jokerOption === 'attack') {
      state.attackPlayedThisTurn = true
      const perJokerDmg = player.character.id === 'prince' ? 450 : 300
      const jokerDmg = perJokerDmg * jokerCards.length
      state._jokerAttackDmg = jokerDmg
      if (player.character.id === 'ironman') {
        state.messages.push({ type: 'info', text: `铁人免疫王效果！`, timestamp: Date.now() })
        state._jokerAttackDmg = 0
      }
      state._lastJokerCards = [...jokerCards]
      state.messages.push({ type: 'damage', text: `${player.name} 使用 ${cardListDisplay(jokerCards)} 攻击（${jokerDmg}）`, value: jokerDmg, timestamp: Date.now() })
      if (player.character.id === 'goblin') {
        ensureDeck(state, 2)
        const goblinDrawn = state.deck.splice(0, Math.min(2, state.deck.length))
        player.hand.push(...goblinDrawn)
        state.messages.push({ type: 'draw', text: `${player.name} 触发【猛攻】，摸2张牌`, value: 2, timestamp: Date.now() })
      }
    } else {
      state._lastJokerCards = []
      const perJokerDraw = player.character.id === 'prince' ? 5 : 3
      const jokerDraw = perJokerDraw * jokerCards.length
      ensureDeck(state, jokerDraw)
      const drawn = state.deck.splice(0, Math.min(jokerDraw, state.deck.length))
      player.hand.push(...drawn)
      state.messages.push({ type: 'draw', text: `${player.name} 使用 ${cardListDisplay(jokerCards)} 摸了 ${drawn.length} 张牌`, value: drawn.length, timestamp: Date.now() })
    }
    state.pendingJoker = null
    state.jokerChoicePhase = false

    const winner = isGameOver(state.players)
    if (winner) {
      for (const p of state.players) {
        if (!p.alive) {
          const other = state.players.find(o => o.alive)
          if (other && other.character.id === 'hunter' && state._hunterKillBonus < 150) {
            state._hunterKillBonus += 50
            state.messages.push({ type: 'info', text: `${other.name} 触发【杀戮本能】，攻击+50（当前+${state._hunterKillBonus}）`, timestamp: Date.now() })
          }
        }
      }
      for (const p of state.players) {
        if (!p.alive) {
          const other = state.players.find(o => o.alive)
          if (other && other.character.id === 'imp') {
            other.hand.push(...p.hand)
            p.hand = []
            state.messages.push({ type: 'info', text: `${other.name} 触发【收尸】，获得 ${p.name} 的所有手牌`, timestamp: Date.now() })
          }
        }
      }
      state.phase = 'game_over'
      state.winner = winner
      return { success: true }
    }
  }

  if (state._plantedCardId) {
    for (const card of otherCards) {
      if (card.id === state._plantedCardId) {
        card.rank = '5' as CardRank
        state._plantedCardId = null
        state.messages.push({ type: 'info', text: `${player.name} 使用播种牌（视为5），摸2张牌`, timestamp: Date.now() })
        break
      }
    }
  }

  if (state._inventorModifiedCardId) {
    for (const card of otherCards) {
      if (card.id === state._inventorModifiedCardId) {
        const idx = RANK_ORDER.indexOf(card.rank)
        if (idx !== -1 && idx < RANK_ORDER.length - 1) {
          card.rank = RANK_ORDER[idx + 1] as CardRank
        }
        state._inventorModifiedCardId = null
        break
      }
    }
  }

  if (player.character.id === 'imp-demon') {
    for (const card of otherCards) {
      if (card.rank === '7') {
        card.rank = 'K' as CardRank
      }
    }
  }

  const assassinNines = player.character.id === 'assassin'
    ? otherCards.filter(c => c.rank === '9').slice(0, 1)
    : []

  const attackCards = otherCards.filter(c => {
    if (assassinNines.includes(c)) return false
    const e = getCardEffect(c)
    return !!e.attack
  })
  const multiplierCards = otherCards.filter(c => {
    if (assassinNines.includes(c)) return false
    const e = getCardEffect(c)
    return !e.attack && !!e.damageMultiplier
  })
  const nonAttackCards = otherCards.filter(c => {
    if (assassinNines.includes(c)) return false
    const e = getCardEffect(c)
    return !e.attack && !e.damageMultiplier
  })

  const hasBomb = multiplierCards.length >= 4 && new Set(multiplierCards.map(c => c.rank)).size === 1

  if (attackCards.length === 0 && multiplierCards.length > 0 && !state._jokerAttackDmg && !hasBomb) {
    return { success: false, message: '乘数牌(9)需要配合攻击牌使用' }
  }

  if (attackCards.length > 0 && state.attackPlayedThisTurn && !state._jokerAttackDmg) {
    return { success: false, message: '本回合已出过攻击牌' }
  }

  removeFromHand(player, nonAttackCards)
  discardFromPlayer(state, nonAttackCards, playerId)
  removeFromHand(player, assassinNines)
  discardFromPlayer(state, assassinNines, playerId)

  const effectDrawCount = nonAttackCards.reduce((sum, c) => sum + (getCardEffect(c).drawCards || 0), 0)
  ensureDeck(state, effectDrawCount)
  const effects = resolveCardEffects(nonAttackCards, player, state.deck)

  if (effects.healAmount > 0) {
    if (player.character.id === 'ironman') {
      state.messages.push({ type: 'info', text: `${player.name} 是铁人，无法用10回血`, timestamp: Date.now() })
    } else {
      const healBonus = player.character.id === 'doctor' ? nonAttackCards.filter(c => c.rank === '10').length * 50 : 0
      const treantHeal = player.character.id === 'treant' && nonAttackCards.length > 0 ? 50 : 0
      const totalHeal = effects.healAmount + healBonus + treantHeal
      player.hp = Math.min(player.maxHp, player.hp + totalHeal)
      state.messages.push({ type: 'heal', text: `${player.name} 回复 ${totalHeal} 血量`, value: totalHeal, timestamp: Date.now() })
    }
  }
  if (effects.drawnCards.length > 0) {
    player.hand.push(...effects.drawnCards)
    state.messages.push({ type: 'draw', text: `${player.name} 摸了 ${effects.drawnCards.length} 张牌`, value: effects.drawnCards.length, timestamp: Date.now() })
  }

  const hasSteal = nonAttackCards.some(c => c.rank === 'J')
  if (hasSteal) {
    state.pendingSteal = { attackerId: playerId, stealCards: nonAttackCards.filter(c => c.rank === 'J') }
    state.stealPhase = true
    state.messages.push({ type: 'info', text: `${player.name} 使用 ${cardListDisplay(nonAttackCards.filter(c => c.rank === 'J'))} 尝试偷牌！`, timestamp: Date.now() })
    if (attackCards.length > 0 || state._jokerAttackDmg > 0 || assassinNines.length > 0) {
      state._deferredCards = [...attackCards, ...multiplierCards]
      state._deferredJokerDmg = state._jokerAttackDmg
      state._jokerAttackDmg = 0
      state._deferredAssassinNineCount = assassinNines.length
      state.messages.push({ type: 'info', text: `${player.name} 还有攻击牌待出`, timestamp: Date.now() })
      return { success: true, needStealResponse: true }
    }
  }

  if (player.character.id === 'blacksmith' && nonAttackCards.some(c => c.rank === 'Q' || c.rank === 'J')) {
    destroyWeapon(state, playerId)
  }

  const allOffensive = [...attackCards, ...multiplierCards]
  removeFromHand(player, allOffensive)
  discardFromPlayer(state, allOffensive, playerId)

  if (attackCards.length > 0 || hasBomb || assassinNines.length > 0) {
    state.attackPlayedThisTurn = true
    if (player.character.id === 'hunter' && attackCards.some(c => c.rank === 'K')) {
      ensureDeck(state, 1)
      const drawn = state.deck.splice(0, Math.min(1, state.deck.length))
      player.hand.push(...drawn)
      state.messages.push({ type: 'draw', text: `${player.name} 触发【连击】，摸1张牌`, value: 1, timestamp: Date.now() })
    }
    const playerIdx2 = playerId === state.players[0].id ? 0 : 1
    const playerWeapons = state.weapons.filter(w => w.playerIdx === playerIdx2)
    const weaponAtk = playerWeapons.reduce((s, w) => s + w.attack, 0)
    let charAttack = player.attack + weaponAtk + state._jokerAttackDmg + assassinNines.length * 180 + state._hunterKillBonus
    state._jokerAttackDmg = 0
    if (player.character.id === 'crossbowman') charAttack += 50
    if (player.character.id === 'taoist' && state._taoistCounterBoost) charAttack += 60
    if (player.character.id === 'werewolf' && state._werewolfTurnCounter % 3 === 1) charAttack += 100
    if (player.character.id === 'sentry') {
      const opponentIdx2 = playerIdx2 === 0 ? 1 : 0
      if (state.players[opponentIdx2].hand.length === 0) charAttack += 100
    }
    if (player.character.id === 'viper' && allOffensive.length === 5) {
      charAttack = 300
      state.messages.push({ type: 'info', text: `${player.name} 触发【致命一击】，5张牌造成300伤害！`, timestamp: Date.now() })
    }
    const allOffensiveCards = [...allOffensive, ...state._lastJokerCards]
    state._lastJokerCards = []
    state.pendingAttack = {
      attackerId: playerId,
      attackCards: allOffensiveCards,
      characterAttack: charAttack,
    }
    state.responsePhase = true
    state.messages.push({ type: 'info', text: `${player.name} 出了 ${cardListDisplay(allOffensiveCards)}，等待对手响应...`, timestamp: Date.now() })
    recalcWarriorAttack(state)
    return { success: true, needResponse: true }
  }

  if (state._jokerAttackDmg > 0) {
    let jokerDmg = state._jokerAttackDmg
    state._jokerAttackDmg = 0
    if (player.character.id === 'crossbowman') jokerDmg += 50
    if (player.character.id === 'hunter') {
      ensureDeck(state, 1)
      const drawn = state.deck.splice(0, Math.min(1, state.deck.length))
      player.hand.push(...drawn)
      state.messages.push({ type: 'draw', text: `${player.name} 触发【连击】，摸1张牌`, value: 1, timestamp: Date.now() })
    }
    if (player.character.id === 'sentry') {
      const opponentIdx2 = playerId === state.players[0].id ? 1 : 0
      if (state.players[opponentIdx2].hand.length === 0) jokerDmg += 100
    }
    state.pendingAttack = {
      attackerId: playerId,
      attackCards: [...allOffensive, ...state._lastJokerCards],
      characterAttack: jokerDmg,
    }
    state._lastJokerCards = []
    state.responsePhase = true
    state.messages.push({ type: 'info', text: `等待对手响应...`, timestamp: Date.now() })
    recalcWarriorAttack(state)
    return { success: true, needResponse: true }
  }

  if (hasSteal) {
    return { success: true, needStealResponse: true }
  }

  recalcWarriorAttack(state)
  return { success: true }
}

export function respondWithDefense(
  state: LocalGameState,
  playerId: string,
  defenseCards: Card[],
): { success: boolean; message?: string; needStealResponse?: boolean } {
  if (!state.responsePhase || !state.pendingAttack) return { success: false, message: 'No pending attack' }

  const responder = state.players.find(p => p.id === playerId)
  if (!responder) return { success: false, message: 'Player not found' }

  const isRespondingToAI = state.currentPlayerIndex === 0 && playerId === 'ai'
  const isRespondingToHuman = state.currentPlayerIndex === 1 && playerId === 'human'
  if (!isRespondingToAI && !isRespondingToHuman) {
    // For online play, check attacker/responder relationship differently
    const responderIdx = playerId === state.players[0].id ? 0 : 1
    const attackerId2 = state.pendingAttack.attackerId
    const attackerIdx2 = attackerId2 === state.players[0].id ? 0 : 1
    // Responder must be the one being attacked (not the attacker)
    if (responderIdx === attackerIdx2) return { success: false, message: 'Not your response' }
  }

  const validDefense = defenseCards.filter(c => getCardEffect(c).defense)
  const finalDefense = responder.character.id === 'tiger' ? validDefense.slice(0, 4) : validDefense
  if (finalDefense.length > 0 && !canPlayCards(responder, finalDefense)) {
    return { success: false, message: 'Invalid defense cards' }
  }

  removeFromHand(responder, finalDefense)
  discardFromPlayer(state, finalDefense, responder.id)
  recalcWarriorAttack(state)

  const attacker = state.players.find(p => p.id === state.pendingAttack!.attackerId)!
  const { attackCards, characterAttack } = state.pendingAttack
  const atkOverride = attacker.character.id === 'cloth-mage' ? 60 : undefined
  const defOverride = responder.character.id === 'cloth-mage' ? 80 : undefined
  const disableQuad = true
  const responderIdx2 = responder.id === state.players[0].id ? 0 : 1
  const weaponDef = state.weapons.filter(w => w.playerIdx === responderIdx2).reduce((s, w) => s + w.defense, 0)
  const taoistDefBonus = responder.character.id === 'taoist' && state._taoistNoAttackLastTurn ? 60 : 0
  const hasJoker = attackCards.some(c => c.rank === 'RED_JOKER' || c.rank === 'BLACK_JOKER')
  const isWraithEffect = hasJoker && (attacker.character.id === 'wraith' || responder.character.id === 'wraith')
  let effectiveDefCards = finalDefense
  if (!isWraithEffect && attacker.character.id === 'imp-demon' && attacker.hand.length > 0 && effectiveDefCards.length > 0) {
    const discardMe = attacker.hand[attacker.hand.length - 1]
    removeFromHand(attacker, [discardMe])
    discardFromPlayer(state, [discardMe], attacker.id)
    const canceled = effectiveDefCards[effectiveDefCards.length - 1]
    effectiveDefCards = effectiveDefCards.filter(c => c !== canceled)
    state.messages.push({ type: 'info', text: `${attacker.name} 触发【强攻】，弃${cardListDisplay([discardMe])}抵消${responder.name}的${cardListDisplay([canceled])}`, timestamp: Date.now() })
  }
  const treantDefBonus = responder.character.id === 'treant' ? effectiveDefCards.filter(c => c.rank === '2').length * 60 : 0
  const attackCardsForCalc = attackCards.filter(c => c.rank !== 'RED_JOKER' && c.rank !== 'BLACK_JOKER')
  let effectiveCharAttack = characterAttack
  if (responder.character.id === 'ironman') {
    const attackJokers = attackCards.filter(c => c.rank === 'RED_JOKER' || c.rank === 'BLACK_JOKER')
    if (attackJokers.length > 0) {
      const perJokerDmg = attacker.character.id === 'prince' ? 450 : 300
      const jokerDmg = perJokerDmg * attackJokers.length
      effectiveCharAttack = Math.max(0, characterAttack - jokerDmg)
      state.messages.push({ type: 'info', text: `铁人免疫王伤害（${jokerDmg}）`, timestamp: Date.now() })
    }
  }
  const charDef = isWraithEffect ? 0 : (responder.defense + weaponDef + taoistDefBonus + treantDefBonus)
  const defCards = isWraithEffect ? [] : effectiveDefCards
  if (isWraithEffect) {
    state.messages.push({ type: 'info', text: `【同生共死】触发，王攻击无视防御`, timestamp: Date.now() })
  }
  const damage = calculateDamage(attackCardsForCalc, effectiveCharAttack, charDef, defCards, atkOverride, defOverride, disableQuad)
  const dr = responder.character.stats.damageReduction || 0
  const finalDamage = dr > 0 ? Math.floor(damage * (100 - dr) / 100) : damage

  if (effectiveDefCards.length > 0) {
    state.messages.push({ type: 'info', text: `${responder.name} 出了 ${cardListDisplay(effectiveDefCards)} 进行防御`, timestamp: Date.now() })
  } else if (!isWraithEffect) {
    state.messages.push({ type: 'info', text: `${responder.name} 没有防御牌`, timestamp: Date.now() })
  }

  if (finalDamage > 0) {
    responder.hp = Math.max(0, responder.hp - finalDamage)
    state.messages.push({ type: 'damage', text: `${attacker.name} 造成 ${finalDamage} 点伤害`, value: finalDamage, timestamp: Date.now() })
  } else {
    state.messages.push({ type: 'info', text: `伤害被完全抵消！`, timestamp: Date.now() })
  }

  if (responder.character.id === 'bat' && finalDamage > 0) {
    attacker.hp = Math.max(0, attacker.hp - 80)
    state.messages.push({ type: 'damage', text: `${responder.name} 触发【反击】，对 ${attacker.name} 造成 80 点伤害`, value: 80, timestamp: Date.now() })
  }

  if (responder.character.id === 'taoist') state._taoistCounterBoost = true

  if (responder.hp === 0 && responder.character.id === 'follower') {
    ensureDeck(state, 3)
    const dyingDraw = state.deck.splice(0, Math.min(3, state.deck.length))
    responder.hand.push(...dyingDraw)
    state.messages.push({ type: 'draw', text: `${responder.name} 触发【死亡契约】，摸了 ${dyingDraw.length} 张牌`, value: dyingDraw.length, timestamp: Date.now() })
  }

  if (responder.hp === 0 && (responder.character.id === 'doctor' || responder.character.id === 'follower')) {
    const tens = responder.hand.filter(c => c.rank === '10')
    if (tens.length > 0) {
      const ten = tens[0]
      removeFromHand(responder, [ten])
      discardFromPlayer(state, [ten], responder.id)
      const baseHeal = getCardEffect(ten).heal || 200
      const healBonus = responder.character.id === 'doctor' ? 50 : 0
      const healAmount = baseHeal + healBonus
      responder.hp = Math.min(responder.maxHp, responder.hp + healAmount)
      state.messages.push({ type: 'heal', text: `${responder.name} 濒死时使用10，回复 ${healAmount} 血量！`, value: healAmount, timestamp: Date.now() })
    }
  }

  if (attacker.character.id === 'barbarian' && finalDamage > 0) {
    attacker.hp = Math.min(attacker.maxHp, attacker.hp + 50)
    state.messages.push({ type: 'heal', text: `${attacker.name} 触发【嗜血】，回血50`, value: 50, timestamp: Date.now() })
  }

  state.responsePhase = false
  state.pendingAttack = null

  const winner = isGameOver(state.players)
  if (winner) {
    for (const p of state.players) {
      if (!p.alive) {
        const other = state.players.find(o => o.alive)
        if (other && other.character.id === 'hunter' && state._hunterKillBonus < 150) {
          state._hunterKillBonus += 50
          state.messages.push({ type: 'info', text: `${other.name} 触发【杀戮本能】，攻击+50（当前+${state._hunterKillBonus}）`, timestamp: Date.now() })
        }
      }
    }
    state.phase = 'game_over'
    state.winner = winner
    return { success: true }
  }

  if (state.stealPhase) {
    return { success: true, needStealResponse: true }
  }

  return { success: true }
}

export function respondToSteal(
  state: LocalGameState,
  qCount: number,
): { success: boolean } {
  if (!state.stealPhase || !state.pendingSteal) return { success: false }

  const attacker = state.players.find(p => p.id === state.pendingSteal!.attackerId)!
  const opponentIdx = state.players[0].id === attacker.id ? 1 : 0
  const opponent = state.players[opponentIdx]
  const stealCount = state.pendingSteal.stealCards.length
  const qToUse = Math.min(qCount, opponent.hand.filter(c => c.rank === 'Q').length, stealCount)

  if (qToUse > 0) {
    const qCards = opponent.hand.filter(c => c.rank === 'Q').slice(0, qToUse)
    removeFromHand(opponent, qCards)
    discardFromPlayer(state, qCards, opponent.id)
    state.messages.push({ type: 'info', text: `${opponent.name} 使用 ${cardListDisplay(qCards)} 阻止了偷牌`, timestamp: Date.now() })
  }

  const remainingSteals = stealCount - qToUse
  for (let i = 0; i < remainingSteals; i++) {
    if (opponent.hand.length > 0) {
      const idx = Math.floor(Math.random() * opponent.hand.length)
      const stolen = opponent.hand.splice(idx, 1)[0]
      attacker.hand.push(stolen)
      state.messages.push({ type: 'steal', text: `${attacker.name} 偷取了 ${opponent.name} 的 ${cardDisplayName(stolen)}`, timestamp: Date.now() })
    } else {
      state.messages.push({ type: 'info', text: `${attacker.name} 偷牌失败：对方手牌不足`, timestamp: Date.now() })
    }
  }

  state.stealPhase = false
  state.pendingSteal = null
  state._deferredCards = null
  recalcWarriorAttack(state)

  const winner = isGameOver(state.players)
  if (winner) {
    for (const p of state.players) {
      if (!p.alive) {
        const other = state.players.find(o => o.alive)
        if (other && other.character.id === 'hunter' && state._hunterKillBonus < 150) {
          state._hunterKillBonus += 50
          state.messages.push({ type: 'info', text: `${other.name} 触发【杀戮本能】，攻击+50（当前+${state._hunterKillBonus}）`, timestamp: Date.now() })
        }
      }
    }
    state.phase = 'game_over'
    state.winner = winner
    return { success: true }
  }

  return { success: true }
}

export function resolveJokerChoice(
  state: LocalGameState,
  option: 'attack' | 'draw',
): { success: boolean; message?: string; needResponse?: boolean; needStealResponse?: boolean } {
  if (!state.jokerChoicePhase || !state.pendingJoker) return { success: false, message: 'No pending joker' }

  const player = state.players.find(p => p.id === state.pendingJoker!.playerId)!
  const jokerCards = state.pendingJoker.jokerCards

  removeFromHand(player, jokerCards)
  discardFromPlayer(state, jokerCards, player.id)

  if (option === 'attack') {
    const perJokerDmg = player.character.id === 'prince' ? 450 : 300
    const jokerDmg = perJokerDmg * jokerCards.length
    state._jokerAttackDmg = jokerDmg
    state.attackPlayedThisTurn = true
    state.pendingJoker = null
    state.jokerChoicePhase = false
    state.messages.push({ type: 'damage', text: `${player.name} 使用 ${cardListDisplay(jokerCards)} 攻击（${jokerDmg}）`, value: jokerDmg, timestamp: Date.now() })
    return { success: true }
  }

  const perJokerDraw = player.character.id === 'prince' ? 5 : 3
  const jokerDraw = perJokerDraw * jokerCards.length
  ensureDeck(state, jokerDraw)
  const drawn = state.deck.splice(0, Math.min(jokerDraw, state.deck.length))
  player.hand.push(...drawn)
  state.messages.push({ type: 'draw', text: `${player.name} 使用 ${cardListDisplay(jokerCards)} 摸了 ${drawn.length} 张牌`, value: drawn.length, timestamp: Date.now() })
  recalcWarriorAttack(state)

  state.jokerChoicePhase = false
  state.pendingJoker = null

  const winner = isGameOver(state.players)
  if (winner) {
    for (const p of state.players) {
      if (!p.alive) {
        const other = state.players.find(o => o.alive)
        if (other && other.character.id === 'hunter' && state._hunterKillBonus < 150) {
          state._hunterKillBonus += 50
          state.messages.push({ type: 'info', text: `${other.name} 触发【杀戮本能】，攻击+50（当前+${state._hunterKillBonus}）`, timestamp: Date.now() })
        }
      }
    }
    state.phase = 'game_over'
    state.winner = winner
    return { success: true }
  }

  return { success: true }
}

export function endTurn(state: LocalGameState): void {
  const prevIdx = state.currentPlayerIndex
  const prevPlayer = state.players[prevIdx]

  if (prevPlayer.character.id === 'taoist') {
    state._taoistNoAttackLastTurn = !state.attackPlayedThisTurn
    state._taoistCounterBoost = false
  }
  state._leopardUsedShuffle = false
  state.attackPlayedThisTurn = false
  if (state._demonSoldierCooldown > 0) state._demonSoldierCooldown--
  if (state._plantCooldown > 0) state._plantCooldown--
  state._inventorModifiedCardId = null
  if (prevPlayer.character.id === 'werewolf') state._werewolfTurnCounter++

  if (prevPlayer.hand.length > prevPlayer.handLimit) {
    state.discardPhase = true
    state.pendingDiscard = {
      playerIdx: prevIdx,
      excessCount: prevPlayer.hand.length - prevPlayer.handLimit,
    }
    return
  }

  const opponentIdx = prevIdx === 0 ? 1 : 0
  state.currentPlayerIndex = opponentIdx
  drawForCurrentPlayer(state)

  // No auto-enforce for PvP — let the player manually discard
  state.turnNumber++
}

export function enforceHandLimit(state: LocalGameState): void {
  const player = state.players[state.currentPlayerIndex]
  if (player.hand.length <= player.handLimit) return

  const excess = player.hand.length - player.handLimit
  const sorted = [...player.hand].sort((a, b) => cardScore(b) - cardScore(a))
  const keep = sorted.slice(0, player.handLimit)
  const discard = sorted.slice(player.handLimit)

  player.hand.length = 0
  player.hand.push(...keep)
  if (state._plantedCardId && !player.hand.some(c => c.id === state._plantedCardId)) {
    state._plantedCardId = null
  }
  discardFromPlayer(state, discard, player.id)
  recalcWarriorAttack(state)
  state.messages.push({
    type: 'info',
    text: `${player.name} 弃掉了 ${excess} 张牌（手牌上限 ${player.handLimit}）`,
    timestamp: Date.now(),
  })
}

export function drawForCurrentPlayer(state: LocalGameState): void {
  const player = state.players[state.currentPlayerIndex]

  if (player.character.stats.healPerTurn > 0 && player.hp < player.maxHp) {
    const healAmt = Math.min(player.character.stats.healPerTurn, player.maxHp - player.hp)
    player.hp += healAmt
    state.messages.push({ type: 'heal', text: `${player.name} 回复 ${healAmt} 血量（${player.character.stats.healPerTurn}/回合）`, value: healAmt, timestamp: Date.now() })
  }

  ensureDeck(state, 3)
  const drawn = state.deck.splice(0, Math.min(2, state.deck.length))
  player.hand.push(...drawn)
  if (drawn.length > 0) {
    state.messages.push({ type: 'draw', text: `${player.name} 摸了 ${drawn.length} 张牌`, value: drawn.length, timestamp: Date.now() })
  }
  if (player.character.id === 'scavenger' && player.hand.length < player.handLimit) {
    ensureDeck(state, 1)
    const extra = state.deck.splice(0, Math.min(1, state.deck.length))
    if (extra.length > 0) {
      player.hand.push(...extra)
      state.messages.push({ type: 'draw', text: `${player.name} 触发【补给】，额外摸了1张牌`, value: 1, timestamp: Date.now() })
    }
  }
  recalcWarriorAttack(state)
}

export function confirmDiscard(state: LocalGameState, cardIds: string[]): boolean {
  if (!state.discardPhase || !state.pendingDiscard) return false

  const player = state.players[state.pendingDiscard.playerIdx]
  const toDiscard = player.hand.filter(c => cardIds.includes(c.id))
  if (toDiscard.length !== state.pendingDiscard.excessCount) return false

  if (state._plantedCardId && toDiscard.some(c => c.id === state._plantedCardId)) {
    state._plantedCardId = null
    state.messages.push({ type: 'info', text: `播种的牌被弃置，标记已清除`, timestamp: Date.now() })
  }
  removeFromHand(player, toDiscard)
  discardFromPlayer(state, toDiscard, player.id)
  state.messages.push({
    type: 'info',
    text: `${player.name} 弃掉了 ${toDiscard.length} 张牌（手牌上限 ${player.handLimit}）`,
    timestamp: Date.now(),
  })
  recalcWarriorAttack(state)

  const playerIdx = state.pendingDiscard.playerIdx
  state.discardPhase = false
  state.pendingDiscard = null
  state.attackPlayedThisTurn = false

  const opponentIdx = playerIdx === 0 ? 1 : 0
  state.currentPlayerIndex = opponentIdx
  drawForCurrentPlayer(state)
  state.turnNumber++

  return true
}

export function activateMageShield(state: LocalGameState, playerId: string): { success: boolean; message?: string } {
  const player = state.players.find(p => p.id === playerId)
  if (!player) return { success: false, message: '玩家不存在' }
  if (player.character.id !== 'mage') return { success: false, message: '不是法师' }
  if (state.mageShieldUsed) return { success: false, message: '魔盾已使用' }

  const eights = player.hand.filter(c => c.rank === '8')
  if (eights.length === 0) return { success: false, message: '没有数字8牌可弃' }

  removeFromHand(player, eights)
  discardFromPlayer(state, eights, playerId)
  player.defense += 100
  state.mageShieldUsed = true
  state.messages.push({ type: 'info', text: `${player.name} 弃 ${cardListDisplay(eights)} 激活魔盾，防御+100！`, timestamp: Date.now() })
  return { success: true }
}

export function activateDragonBuff(state: LocalGameState, playerId: string): { success: boolean; message?: string } {
  const player = state.players.find(p => p.id === playerId)
  if (!player) return { success: false, message: '玩家不存在' }
  if (player.character.id !== 'dragonling') return { success: false, message: '不是幼龙' }
  if (player.hand.length === 0) return { success: false, message: '没有牌可弃' }
  if (state._dragonlingBuffAtk >= 100 && state._dragonlingBuffDef >= 100) return { success: false, message: '血脉强化已达上限' }

  const card = player.hand[0]
  removeFromHand(player, [card])
  discardFromPlayer(state, [card], playerId)
  state._dragonlingBuffAtk = Math.min(100, state._dragonlingBuffAtk + 25)
  state._dragonlingBuffDef = Math.min(100, state._dragonlingBuffDef + 25)
  player.attack += 25
  player.defense += 25
  state.messages.push({ type: 'info', text: `${player.name} 触发【血脉强化】，攻防+25（攻+${state._dragonlingBuffAtk} 防+${state._dragonlingBuffDef}）`, timestamp: Date.now() })
  return { success: true }
}

export function activateDemonPower(state: LocalGameState, playerId: string): { success: boolean; message?: string } {
  const player = state.players.find(p => p.id === playerId)
  if (!player) return { success: false, message: '玩家不存在' }
  if (player.character.id !== 'demon-soldier') return { success: false, message: '不是魔兵' }
  if (state._demonSoldierCooldown > 0) return { success: false, message: `冷却中（还需${state._demonSoldierCooldown}回合）` }
  player.attack += 120
  state._demonSoldierCooldown = 2
  state.messages.push({ type: 'info', text: `${player.name} 触发【魔之力】，本回合攻击+120（冷却2回合）`, timestamp: Date.now() })
  return { success: true }
}

export function activatePlant(state: LocalGameState, playerId: string, cardId: string): { success: boolean; message?: string } {
  const player = state.players.find(p => p.id === playerId)
  if (!player) return { success: false, message: '玩家不存在' }
  if (player.character.id !== 'farmer') return { success: false, message: '不是农民' }
  if (state._plantCooldown > 0) return { success: false, message: `播种冷却中` }

  const card = player.hand.find(c => c.id === cardId)
  if (!card) return { success: false, message: '手牌中没有这张牌' }
  if (card.rank === 'RED_JOKER' || card.rank === 'BLACK_JOKER') return { success: false, message: '不能播种王牌' }

  state._plantedCardId = cardId
  state._plantCooldown = 2
  state.messages.push({ type: 'info', text: `${player.name} 亮出 ${cardDisplayName(card)}【播种】，该牌下回合可当5`, timestamp: Date.now() })
  return { success: true }
}

export function activateInventorMod(state: LocalGameState, playerId: string, cardId: string): { success: boolean; message?: string } {
  const player = state.players.find(p => p.id === playerId)
  if (!player) return { success: false, message: '玩家不存在' }
  if (player.character.id !== 'inventor') return { success: false, message: '不是发明家' }
  if (state._inventorModifiedCardId) return { success: false, message: '本回合已改造过' }

  const card = player.hand.find(c => c.id === cardId)
  if (!card) return { success: false, message: '手牌中没有这张牌' }
  if (card.rank === 'RED_JOKER' || card.rank === 'BLACK_JOKER') return { success: false, message: '不能改造王牌' }
  if (['J', 'Q', 'K'].includes(card.rank)) return { success: false, message: 'JQK不能改造' }

  const idx = RANK_ORDER.indexOf(card.rank)
  if (idx === -1 || idx >= RANK_ORDER.length - 1) return { success: false, message: '该牌无法改造' }

  state._inventorModifiedCardId = cardId
  state.messages.push({ type: 'info', text: `${player.name} 改造 ${cardDisplayName(card)} → ${RANK_ORDER[idx + 1]}`, timestamp: Date.now() })
  return { success: true }
}

export function activateShuffle(state: LocalGameState, playerId: string): { success: boolean; message?: string } {
  const player = state.players.find(p => p.id === playerId)
  if (!player) return { success: false, message: '玩家不存在' }
  if (player.character.id !== 'leopard') return { success: false, message: '不是豹人' }
  if (state._leopardUsedShuffle) return { success: false, message: '本回合已使用过洗牌' }
  if (player.hand.length === 0) return { success: false, message: '没有牌可弃' }
  const card = player.hand[0]
  removeFromHand(player, [card])
  discardFromPlayer(state, [card], playerId)
  ensureDeck(state, 1)
  const drawn = state.deck.splice(0, Math.min(1, state.deck.length))
  player.hand.push(...drawn)
  state._leopardUsedShuffle = true
  state.messages.push({ type: 'info', text: `${player.name} 触发【洗牌】，弃1摸1`, timestamp: Date.now() })
  return { success: true }
}

export function activateSplit(state: LocalGameState, playerId: string): { success: boolean; message?: string } {
  const player = state.players.find(p => p.id === playerId)
  if (!player) return { success: false, message: '玩家不存在' }
  if (player.character.id !== 'jelly') return { success: false, message: '不是果冻' }
  if (player.hp <= 120) return { success: false, message: '血量不足120' }
  player.hp -= 120
  ensureDeck(state, 2)
  const drawn = state.deck.splice(0, Math.min(2, state.deck.length))
  player.hand.push(...drawn)
  state.messages.push({ type: 'info', text: `${player.name} 触发【分裂】，-120血摸2张牌`, value: 120, timestamp: Date.now() })
  return { success: true }
}

export function activateSkeletonSacrifice(state: LocalGameState, playerId: string): { success: boolean; message?: string } {
  const player = state.players.find(p => p.id === playerId)
  if (!player) return { success: false, message: '玩家不存在' }
  if (player.character.id !== 'skeleton') return { success: false, message: '不是骷髅' }
  const jokers = player.hand.filter(c => c.rank === 'RED_JOKER' || c.rank === 'BLACK_JOKER')
  if (jokers.length === 0) return { success: false, message: '没有王牌' }
  removeFromHand(player, jokers)
  discardFromPlayer(state, jokers, playerId)
  player.attack += 100 * jokers.length
  state._skeletonPermanentAtk += 100 * jokers.length
  state.messages.push({ type: 'info', text: `${player.name} 触发【破釜沉舟】，攻击永久+${100 * jokers.length}（当前+${state._skeletonPermanentAtk}）`, timestamp: Date.now() })
  return { success: true }
}

export function activateStrongBow(state: LocalGameState, playerId: string): { success: boolean; message?: string } {
  const player = state.players.find(p => p.id === playerId)
  if (!player) return { success: false, message: '玩家不存在' }
  if (player.character.id !== 'archer') return { success: false, message: '不是弓箭手' }

  const kings = player.hand.filter(c => c.rank === 'K')
  if (kings.length === 0) return { success: false, message: '没有K牌可弃' }

  const playerIdx = playerId === state.players[0].id ? 0 : 1
  const limit = getPlayerWeaponLimit(player.character)
  const currentWeapons = state.weapons.filter(w => w.playerIdx === playerIdx).length
  if (currentWeapons >= limit) return { success: false, message: `装备已满（上限 ${limit} 件）` }

  removeFromHand(player, kings)
  discardFromPlayer(state, kings, playerId)
  state.weapons.push({ playerIdx, attack: 100 * kings.length, defense: 0 })
  state.messages.push({ type: 'info', text: `${player.name} 弃 ${cardListDisplay(kings)} 装备强弓，攻击+${100 * kings.length}！`, timestamp: Date.now() })
  return { success: true }
}

export function equipGear(state: LocalGameState, playerId: string): { success: boolean; message?: string } {
  const player = state.players.find(p => p.id === playerId)
  if (!player) return { success: false, message: '玩家不存在' }
  if (player.character.id !== 'crusader') return { success: false, message: '不是十字军' }

  const sixes = player.hand.filter(c => c.rank === '6')
  if (sixes.length === 0) return { success: false, message: '没有6牌可弃' }

  const playerIdx = playerId === state.players[0].id ? 0 : 1
  const limit = getPlayerWeaponLimit(player.character)
  const currentWeapons = state.weapons.filter(w => w.playerIdx === playerIdx).length
  if (currentWeapons >= limit) return { success: false, message: `装备已满（上限 ${limit} 件）` }

  removeFromHand(player, sixes)
  discardFromPlayer(state, sixes, playerId)
  state.weapons.push({ playerIdx, attack: 50 * sixes.length, defense: 50 * sixes.length })
  state.messages.push({ type: 'info', text: `${player.name} 弃 ${cardListDisplay(sixes)} 装备精良，攻防+${50 * sixes.length}！`, timestamp: Date.now() })
  return { success: true }
}

export function destroyWeapon(state: LocalGameState, playerId: string): { success: boolean; message?: string } {
  const player = state.players.find(p => p.id === playerId)
  if (!player) return { success: false, message: '玩家不存在' }
  if (player.character.id !== 'blacksmith') return { success: false, message: '不是铁匠' }

  const opponentIdx = playerId === state.players[0].id ? 1 : 0
  const opponentWeapons = state.weapons.filter(w => w.playerIdx === opponentIdx)
  if (opponentWeapons.length === 0) return { success: false, message: '对方没有可破坏的装备' }

  const destroyed = opponentWeapons[0]
  state.weapons = state.weapons.filter(w => w !== destroyed)
  state.messages.push({ type: 'info', text: `${player.name} 破坏了对手一件装备（攻+${destroyed.attack} 防+${destroyed.defense}）！`, timestamp: Date.now() })
  return { success: true }
}

export function getAiDefenseCards(state: LocalGameState): Card[] {
  if (!state.pendingAttack || state.pendingAttack.attackerId === 'ai') return []
  const aiPlayer = state.players[1]
  return aiPlayer.hand.filter(c => getCardEffect(c).defense)
}
