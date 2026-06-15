import { create } from 'zustand'
import type { Player, GameMessage, Card, Character } from '@poker-kill/shared'
import type { Socket } from 'socket.io-client'
import {
  createLocalGame, playLocalCards, respondWithDefense, respondToSteal,
  resolveJokerChoice, endTurn, confirmDiscard as confirmDiscardLocal,
  activateMageShield, activateStrongBow, equipGear,
  activateDragonBuff, activateDemonPower, activateShuffle, activateSplit, activateSkeletonSacrifice,
  activatePlant, activateInventorMod,
  type LocalGameState,
} from '../game/localGame'
import { aiDecideCards, aiJokerChoice, aiTryPlant, aiTryInventorMod } from '../game/ai'
import { getCardEffect } from '@poker-kill/shared'

interface GameState {
  phase: 'menu' | 'selecting' | 'matching' | 'playing' | 'game_over'
  mode: 'pvp' | 'pve' | null
  roomId: string | null
  players: [Player, Player] | null
  currentPlayerIndex: 0 | 1
  myIndex: 0 | 1 | null
  deckCount: number
  turnNumber: number
  winner: string | null
  messages: GameMessage[]
  selectedCards: string[]
  responsePhase: boolean
  jokerChoicePhase: boolean
  stealPhase: boolean
  discardPhase: boolean
  pendingAttackCards: Card[]
  pendingSteal: { attackerId: string; stealCards: Card[] } | null
  pendingDiscard: { playerIdx: number; excessCount: number } | null
  mageShieldUsed: boolean
  weapons: { playerIdx: number; attack: number; defense: number }[]
  plantedCardId: string | null
  plantCooldown: number
  inventorModifiedCardId: string | null
  taoistNoAttackLastTurn: boolean
  taoistCounterBoost: boolean
  socket: Socket | null
  myHand: Card[]

  setPhase: (phase: GameState['phase']) => void
  setMode: (mode: 'pvp' | 'pve') => void
  setRoomId: (id: string) => void
  setGameState: (state: {
    players: [Player, Player]
    currentPlayerIndex: 0 | 1
    deckCount: number
    turnNumber: number
    phase: string
    winner?: string
    messages: GameMessage[]
  }) => void
  setMyIndex: (index: 0 | 1) => void
  setSocket: (socket: Socket | null) => void
  setPvpState: (state: any) => void
  toggleCard: (cardId: string) => void
  clearSelection: () => void
  reset: () => void

  startLocalGame: (char1: Character, char2: Character) => void
  playLocal: (cards: Card[]) => void
  respondDefense: (defenseCards: Card[]) => void
  respondSteal: (qCount: number) => void
  chooseJokerOption: (option: 'attack' | 'draw') => void
  confirmDiscard: (cardIds: string[]) => void
  passTurn: () => void
  useMageShield: () => void
  useStrongBow: () => void
  useEquipGear: () => void
  useDragonBuff: () => void
  useDemonPower: () => void
  useShuffle: () => void
  useSplit: () => void
  useSkeletonSacrifice: () => void
  usePlant: (cardId: string) => void
  useInventorMod: (cardId: string) => void
}

const initialState = {
  phase: 'menu' as const,
  mode: null as 'pvp' | 'pve' | null,
  roomId: null,
  players: null,
  currentPlayerIndex: 0 as 0 | 1,
  myIndex: null,
  deckCount: 44,
  turnNumber: 1,
  winner: null,
  messages: [] as GameMessage[],
  selectedCards: [] as string[],
  responsePhase: false,
  jokerChoicePhase: false,
  stealPhase: false,
  discardPhase: false,
  pendingAttackCards: [] as Card[],
  pendingSteal: null,
  pendingDiscard: null,
  mageShieldUsed: false,
  weapons: [],
  plantedCardId: null,
  plantCooldown: 0,
  inventorModifiedCardId: null,
  taoistNoAttackLastTurn: false,
  taoistCounterBoost: false,
  socket: null,
  myHand: [],
}

function syncFromState(set: any, state: LocalGameState) {
  set({
    players: [...state.players] as [Player, Player],
    currentPlayerIndex: state.currentPlayerIndex,
    deckCount: state.deck.length,
    turnNumber: state.turnNumber,
    phase: (state.phase === 'game_over' ? 'game_over' : 'playing') as GameState['phase'],
    winner: state.winner || null,
    messages: [...state.messages],
    selectedCards: [],
    responsePhase: state.responsePhase,
    jokerChoicePhase: state.jokerChoicePhase,
    stealPhase: state.stealPhase,
    discardPhase: state.discardPhase,
    pendingAttackCards: state.pendingAttack ? [...state.pendingAttack.attackCards] : [],
    pendingDiscard: state.pendingDiscard ? { ...state.pendingDiscard } : null,
    pendingSteal: state.pendingSteal ? { ...state.pendingSteal, stealCards: [...state.pendingSteal.stealCards] } : null,
    mageShieldUsed: state.mageShieldUsed,
    weapons: [...state.weapons.map(w => ({ ...w }))],
    plantedCardId: state._plantedCardId,
    plantCooldown: state._plantCooldown,
    inventorModifiedCardId: state._inventorModifiedCardId,
    taoistNoAttackLastTurn: state._taoistNoAttackLastTurn,
    taoistCounterBoost: state._taoistCounterBoost,
  })
}

function aiStealQCount(state: LocalGameState): number {
  if (!state.pendingSteal) return 0
  const attacker = state.players.find(p => p.id === state.pendingSteal!.attackerId)!
  const opponentIdx = state.players[0].id === attacker.id ? 1 : 0
  const opponent = state.players[opponentIdx]
  return opponent.hand.filter(c => c.rank === 'Q').length
}

function resolveStealIfAIOpponent(state: LocalGameState): boolean {
  if (!state.stealPhase || !state.pendingSteal) return false
  if (state.pendingSteal.attackerId !== 'human') return false // human is opponent → UI handles
  const qCount = aiStealQCount(state)
  respondToSteal(state, qCount)
  return true
}

function endAITurn(state: LocalGameState, set: any): void {
  endTurn(state)
  syncFromState(set, state)
  if (state.phase === 'game_over') return
  if (state.discardPhase) return
  // After AI turn ends, check if next player is AI (shouldn't happen in PvE)
}

function scheduleAiTurn(state: LocalGameState, set: any) {
  if (state.phase === 'game_over') return
  if (state.players[state.currentPlayerIndex].id !== 'ai') return

  setTimeout(() => {
    const aiPlayer = state.players[state.currentPlayerIndex]

    // 发明家 改造
    aiTryInventorMod(state)
    // 农民 播种
    aiTryPlant(state)
    syncFromState(set, state)

    const aiCards = aiDecideCards(aiPlayer.hand, state.players[0], aiPlayer)

    if (aiCards.length === 0) {
      endAITurn(state, set)
      return
    }

    const hasJoker = aiCards.some(c => c.rank === 'RED_JOKER' || c.rank === 'BLACK_JOKER')
    const jokerOption = hasJoker ? aiJokerChoice(aiPlayer, state.players[0]) : undefined

    playLocalCards(state, 'ai', aiCards, jokerOption)
    syncFromState(set, state)

    if (state.phase === 'game_over') return

    // AI plays once per turn. If human needs to respond, wait.
    // After human response resolves, `tryEndAITurn` will end AI's turn.
    if (state.responsePhase || state.stealPhase || state.discardPhase) return

    // No response needed → end AI's turn immediately
    endAITurn(state, set)
  }, 800)
}

// After any response resolves, if it's AI's turn let AI play again; if human's turn just return
function tryEndAITurn(state: LocalGameState, set: any): void {
  if (state.phase === 'game_over') return
  if (state.responsePhase || state.stealPhase || state.jokerChoicePhase || state.discardPhase) return
  if (state.players[state.currentPlayerIndex].id !== 'ai') return
  scheduleAiTurn(state, set)
}

export const useGameStore = create<GameState>((set, get) => ({
  ...initialState,

  setPhase: (phase) => set({ phase }),
  setMode: (mode) => set({ mode }),
  setRoomId: (id) => set({ roomId: id }),

  setGameState: (state) => set({
    players: state.players,
    currentPlayerIndex: state.currentPlayerIndex,
    deckCount: state.deckCount,
    turnNumber: state.turnNumber,
      phase: (state.phase === 'game_over' ? 'game_over' : 'playing') as 'playing' | 'game_over',
      winner: state.winner || null,
    messages: state.messages,
    selectedCards: [],
  }),

  setMyIndex: (index) => set({ myIndex: index }),

  setSocket: (socket) => set({ socket }),

  setPvpState: (pvpState) => set({
    players: pvpState.players,
    currentPlayerIndex: pvpState.currentPlayerIndex,
    deckCount: pvpState.deckCount,
    turnNumber: pvpState.turnNumber,
    phase: pvpState.phase === 'game_over' ? 'game_over' : 'playing',
    winner: pvpState.winner || null,
    messages: pvpState.messages,
    responsePhase: pvpState.responsePhase,
    jokerChoicePhase: pvpState.jokerChoicePhase,
    stealPhase: pvpState.stealPhase,
    discardPhase: pvpState.discardPhase,
    pendingAttackCards: pvpState.pendingAttack?.attackCards || [],
    pendingSteal: pvpState.pendingSteal,
    pendingDiscard: pvpState.pendingDiscard,
    mageShieldUsed: pvpState.mageShieldUsed,
    weapons: pvpState.weapons,
    myHand: pvpState.myHand,
    selectedCards: [],
  }),

  toggleCard: (cardId) => set((state) => {
    const selected = state.selectedCards.includes(cardId)
      ? state.selectedCards.filter(id => id !== cardId)
      : [...state.selectedCards, cardId]
    return { selectedCards: selected }
  }),

  clearSelection: () => set({ selectedCards: [] }),

  reset: () => set(initialState),

  startLocalGame: (char1, char2) => {
    const game = createLocalGame(char1, char2)
    set({
      mode: 'pve',
      phase: 'playing',
      myIndex: 0,
      players: game.players,
      currentPlayerIndex: game.currentPlayerIndex,
      deckCount: game.deck.length,
      turnNumber: game.turnNumber,
      winner: null,
      messages: game.messages,
      selectedCards: [],
      responsePhase: false,
      jokerChoicePhase: false,
      stealPhase: false,
    })
    ;(get as any)._localState = game
  },

  playLocal: (cards) => {
    const g = get()
    if (g.mode === 'pvp') {
      g.socket?.emit('play_cards', { cards: cards.map(c => c.id) })
      return
    }
    const state: LocalGameState = (get as any)._localState
    if (!state) return
    if (state.responsePhase || state.jokerChoicePhase || state.stealPhase) return

    const jokerCards = cards.filter(c => c.rank === 'RED_JOKER' || c.rank === 'BLACK_JOKER')
    const otherCards = cards.filter(c => c.rank !== 'RED_JOKER' && c.rank !== 'BLACK_JOKER')

    if (jokerCards.length > 0) {
      const hasAttackCards = otherCards.some(c => {
        const e = getCardEffect(c)
        return !!e.attack
      })
      // Auto-attack if joker + attack cards together; otherwise show choice dialog
      if (hasAttackCards) {
        state.pendingJoker = { playerId: 'human', jokerCards }
        state.jokerChoicePhase = true
        const jokerResult = resolveJokerChoice(state, 'attack')
        if (!jokerResult.success) {
          state.messages.push({ type: 'info', text: jokerResult.message || '王处理失败', timestamp: Date.now() })
          syncFromState(set, state)
          return
        }
        syncFromState(set, state)
        if ((state.phase as string) === 'game_over') return
        const result = playLocalCards(state, 'human', otherCards)
        syncFromState(set, state)
        if ((state.phase as string) === 'game_over') return
        if (result.needResponse) {
          setTimeout(() => {
            const aiDefense = aiDecideCards(
              state.players[1].hand.filter(c => getCardEffect(c).defense),
              state.players[0],
              state.players[1],
            )
            respondWithDefense(state, 'ai', aiDefense)
            syncFromState(set, state)
            if (state.phase !== 'game_over') {
              if (!resolveStealIfAIOpponent(state)) {
                syncFromState(set, state)
              }
            }
          }, 1000)
          return
        }
        if (result.needStealResponse || state.stealPhase) {
          resolveStealIfAIOpponent(state)
          syncFromState(set, state)
          return
        }
        return
      }
      state.pendingJoker = { playerId: 'human', jokerCards }
      state.jokerChoicePhase = true
      ;(get as any)._pendingNonJoker = otherCards
      syncFromState(set, state)
      return
    }

    const result = playLocalCards(state, 'human', cards)
    if (!result.success) {
      state.messages.push({ type: 'info', text: result.message || '无法出牌', timestamp: Date.now() })
      syncFromState(set, state)
      return
    }

    syncFromState(set, state)
    if (state.phase === 'game_over') return

    if (result.needResponse) {
      setTimeout(() => {
        const aiDefense = aiDecideCards(
          state.players[1].hand.filter(c => getCardEffect(c).defense),
          state.players[0],
          state.players[1],
        )
        respondWithDefense(state, 'ai', aiDefense)
        syncFromState(set, state)

        if (state.phase !== 'game_over') {
          if (!resolveStealIfAIOpponent(state)) {
            syncFromState(set, state)
            // still human's turn — UI handles
          }
        }
      }, 1000)
      return
    }

    if (result.needStealResponse || state.stealPhase) {
      resolveStealIfAIOpponent(state)
      syncFromState(set, state)
      // still human's turn
      return
    }

    // Normal non-attack cards → still human's turn
  },

  respondDefense: (defenseCards) => {
    const g = get()
    if (g.mode === 'pvp') {
      g.socket?.emit('respond_defense', { cards: defenseCards.map(c => c.id) })
      return
    }
    const state: LocalGameState = (get as any)._localState
    if (!state) return

    respondWithDefense(state, 'human', defenseCards)
    syncFromState(set, state)

    if (state.phase !== 'game_over') {
      if (!resolveStealIfAIOpponent(state)) {
        syncFromState(set, state)
        tryEndAITurn(state, set)
      } else {
        syncFromState(set, state)
        tryEndAITurn(state, set)
      }
    }
  },

  respondSteal: (qCount) => {
    const g = get()
    if (g.mode === 'pvp') {
      g.socket?.emit('respond_steal', { qCount })
      return
    }
    const state: LocalGameState = (get as any)._localState
    if (!state) return
    if (state.responsePhase) return

    respondToSteal(state, qCount)
    syncFromState(set, state)

    if (state.phase !== 'game_over') {
      tryEndAITurn(state, set)
    }
  },

  confirmDiscard: (cardIds) => {
    const g = get()
    if (g.mode === 'pvp') {
      g.socket?.emit('confirm_discard', { cards: cardIds })
      return
    }
    const state: LocalGameState = (get as any)._localState
    if (!state) return

    confirmDiscardLocal(state, cardIds)
    syncFromState(set, state)

    if (state.phase !== 'game_over') {
      scheduleAiTurn(state, set)
    }
  },

  chooseJokerOption: (option) => {
    const g = get()
    if (g.mode === 'pvp') {
      g.socket?.emit('joker_choice', { option })
      return
    }
    const state: LocalGameState = (get as any)._localState
    if (!state) return

    resolveJokerChoice(state, option)
    syncFromState(set, state)

    if (state.phase === 'game_over') return

    const otherCards: Card[] = (get as any)._pendingNonJoker || []
    ;(get as any)._pendingNonJoker = null

    if (option === 'attack' && otherCards.length === 0) {
      // Pure joker attack: set up pendingAttack with joker damage
      const jokerDmg = state._jokerAttackDmg
      state._jokerAttackDmg = 0
      state.pendingAttack = {
        attackerId: 'human',
        attackCards: [...state._lastJokerCards],
        characterAttack: jokerDmg,
      }
      state._lastJokerCards = []
      state.responsePhase = true
      syncFromState(set, state)
      setTimeout(() => {
        const aiDefense = aiDecideCards(
          state.players[1].hand.filter(c => getCardEffect(c).defense),
          state.players[0],
          state.players[1],
        )
        respondWithDefense(state, 'ai', aiDefense)
        syncFromState(set, state)
        if (state.phase !== 'game_over') {
          if (!resolveStealIfAIOpponent(state)) {
            syncFromState(set, state)
          }
        }
      }, 1000)
      return
    }

    if (otherCards.length > 0) {
      const playResult = playLocalCards(state, 'human', otherCards)
      syncFromState(set, state)
      if ((state.phase as string) === 'game_over') return

      if (playResult.needResponse) {
        setTimeout(() => {
          const aiDefense = aiDecideCards(
            state.players[1].hand.filter(c => getCardEffect(c).defense),
            state.players[0],
            state.players[1],
          )
          respondWithDefense(state, 'ai', aiDefense)
          syncFromState(set, state)
          if (state.phase !== 'game_over') {
            if (!resolveStealIfAIOpponent(state)) {
              syncFromState(set, state)
            }
          }
        }, 1000)
        return
      }

      if (playResult.needStealResponse || state.stealPhase) {
        resolveStealIfAIOpponent(state)
        syncFromState(set, state)
        return
      }
    }
  },

  passTurn: () => {
    const g = get()
    if (g.mode === 'pvp') {
      g.socket?.emit('pass_turn')
      return
    }
    const state: LocalGameState = (get as any)._localState
    if (!state) return
    if (state.responsePhase || state.jokerChoicePhase || state.stealPhase) return

    endTurn(state)
    syncFromState(set, state)
    if (!state.discardPhase) {
      scheduleAiTurn(state, set)
    }
  },

  useMageShield: () => {
    const g = get()
    if (g.mode === 'pvp') { g.socket?.emit('use_skill', { skill: 'mageShield' }); return }
    const state: LocalGameState = (get as any)._localState
    if (!state) return

    const result = activateMageShield(state, 'human')
    if (!result.success) {
      state.messages.push({ type: 'info', text: result.message || '无法使用', timestamp: Date.now() })
    }
    syncFromState(set, state)
  },

  useStrongBow: () => {
    const g = get()
    if (g.mode === 'pvp') { g.socket?.emit('use_skill', { skill: 'strongBow' }); return }
    const state: LocalGameState = (get as any)._localState
    if (!state) return

    const result = activateStrongBow(state, 'human')
    if (!result.success) {
      state.messages.push({ type: 'info', text: result.message || '无法使用', timestamp: Date.now() })
    }
    syncFromState(set, state)
  },

  useEquipGear: () => {
    const g = get()
    if (g.mode === 'pvp') { g.socket?.emit('use_skill', { skill: 'equipGear' }); return }
    const state: LocalGameState = (get as any)._localState
    if (!state) return

    const result = equipGear(state, 'human')
    if (!result.success) {
      state.messages.push({ type: 'info', text: result.message || '无法使用', timestamp: Date.now() })
    }
    syncFromState(set, state)
  },

  useDragonBuff: () => {
    const g = get()
    if (g.mode === 'pvp') { g.socket?.emit('use_skill', { skill: 'dragonBuff' }); return }
    const state: LocalGameState = (get as any)._localState
    if (!state) return

    const result = activateDragonBuff(state, 'human')
    if (!result.success) {
      state.messages.push({ type: 'info', text: result.message || '无法使用', timestamp: Date.now() })
    }
    syncFromState(set, state)
  },

  useDemonPower: () => {
    const g = get()
    if (g.mode === 'pvp') { g.socket?.emit('use_skill', { skill: 'demonPower' }); return }
    const state: LocalGameState = (get as any)._localState
    if (!state) return

    const result = activateDemonPower(state, 'human')
    if (!result.success) {
      state.messages.push({ type: 'info', text: result.message || '无法使用', timestamp: Date.now() })
    }
    syncFromState(set, state)
  },

  useShuffle: () => {
    const g = get()
    if (g.mode === 'pvp') { g.socket?.emit('use_skill', { skill: 'shuffle' }); return }
    const state: LocalGameState = (get as any)._localState
    if (!state) return

    const result = activateShuffle(state, 'human')
    if (!result.success) {
      state.messages.push({ type: 'info', text: result.message || '无法使用', timestamp: Date.now() })
    }
    syncFromState(set, state)
  },

  useSplit: () => {
    const g = get()
    if (g.mode === 'pvp') { g.socket?.emit('use_skill', { skill: 'split' }); return }
    const state: LocalGameState = (get as any)._localState
    if (!state) return

    const result = activateSplit(state, 'human')
    if (!result.success) {
      state.messages.push({ type: 'info', text: result.message || '无法使用', timestamp: Date.now() })
    }
    syncFromState(set, state)
  },

  useSkeletonSacrifice: () => {
    const g = get()
    if (g.mode === 'pvp') { g.socket?.emit('use_skill', { skill: 'skeletonSacrifice' }); return }
    const state: LocalGameState = (get as any)._localState
    if (!state) return

    const result = activateSkeletonSacrifice(state, 'human')
    if (!result.success) {
      state.messages.push({ type: 'info', text: result.message || '无法使用', timestamp: Date.now() })
    }
    syncFromState(set, state)
  },

  usePlant: (cardId) => {
    const g = get()
    if (g.mode === 'pvp') { g.socket?.emit('use_skill', { skill: 'plant', cardId }); return }
    const state: LocalGameState = (get as any)._localState
    if (!state) return

    const result = activatePlant(state, 'human', cardId)
    if (!result.success) {
      state.messages.push({ type: 'info', text: result.message || '无法播种', timestamp: Date.now() })
    }
    syncFromState(set, state)
  },

  useInventorMod: (cardId) => {
    const g = get()
    if (g.mode === 'pvp') { g.socket?.emit('use_skill', { skill: 'inventorMod', cardId }); return }
    const state: LocalGameState = (get as any)._localState
    if (!state) return

    const result = activateInventorMod(state, 'human', cardId)
    if (!result.success) {
      state.messages.push({ type: 'info', text: result.message || '无法改造', timestamp: Date.now() })
    }
    syncFromState(set, state)
  },
}))
