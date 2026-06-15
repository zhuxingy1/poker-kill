import {
  LocalGameState, Character, Card,
  createLocalGame, playLocalCards, respondWithDefense, respondToSteal,
  resolveJokerChoice, endTurn, confirmDiscard,
  activateMageShield, activateDragonBuff, activateDemonPower,
  activatePlant, activateInventorMod, activateShuffle, activateSplit,
  activateSkeletonSacrifice, activateStrongBow, equipGear, destroyWeapon,
  getCardEffect, isGameOver,
} from '@poker-kill/shared'

export class GameState {
  state: LocalGameState

  constructor(
    roomId: string,
    player1Id: string,
    player2Id: string,
    char1: Character,
    char2: Character,
  ) {
    this.state = createLocalGame(char1, char2, player1Id, player2Id, player1Id, player2Id)
    this.state.roomId = roomId
  }

  getPlayer(playerId: string) {
    return this.state.players.find(p => p.id === playerId)
  }

  isCurrentPlayer(playerId: string): boolean {
    return this.state.players[this.state.currentPlayerIndex].id === playerId
  }

  canAct(playerId: string): boolean {
    if (!this.isCurrentPlayer(playerId)) return false
    if (this.state.responsePhase) return false
    if (this.state.jokerChoicePhase) return false
    if (this.state.stealPhase) return false
    return true
  }

  playCards(playerId: string, cardIds: string[], jokerOption?: 'attack' | 'draw') {
    const player = this.getPlayer(playerId)
    if (!player) return { success: false, message: 'Player not found' } as const
    const cards = cardIds.map(id => player.hand.find(c => c.id === id)).filter(Boolean) as Card[]
    if (cards.length !== cardIds.length) return { success: false, message: 'Invalid cards' } as const
    return playLocalCards(this.state, playerId, cards, jokerOption)
  }

  respondDefense(playerId: string, cardIds: string[]) {
    const player = this.getPlayer(playerId)
    if (!player) return { success: false, message: 'Player not found' } as const
    const cards = cardIds.map(id => player.hand.find(c => c.id === id)).filter(Boolean) as Card[]
    return respondWithDefense(this.state, playerId, cards)
  }

  respondSteal(playerId: string, qCount: number) {
    return respondToSteal(this.state, qCount)
  }

  chooseJoker(playerId: string, option: 'attack' | 'draw') {
    return resolveJokerChoice(this.state, option)
  }

  discard(playerId: string, cardIds: string[]) {
    return { success: confirmDiscard(this.state, cardIds) }
  }

  passTurn(playerId: string) {
    if (!this.isCurrentPlayer(playerId)) return { success: false, message: 'Not your turn' } as const
    if (this.state.responsePhase || this.state.jokerChoicePhase || this.state.stealPhase) {
      return { success: false, message: 'Cannot pass during response' } as const
    }
    endTurn(this.state)
    return { success: true } as const
  }

  // Skill activations
  useMageShield(playerId: string) { return activateMageShield(this.state, playerId) }
  useDragonBuff(playerId: string) { return activateDragonBuff(this.state, playerId) }
  useDemonPower(playerId: string) { return activateDemonPower(this.state, playerId) }
  usePlant(playerId: string, cardId: string) { return activatePlant(this.state, playerId, cardId) }
  useInventorMod(playerId: string, cardId: string) { return activateInventorMod(this.state, playerId, cardId) }
  useShuffle(playerId: string) { return activateShuffle(this.state, playerId) }
  useSplit(playerId: string) { return activateSplit(this.state, playerId) }
  useSkeletonSacrifice(playerId: string) { return activateSkeletonSacrifice(this.state, playerId) }
  useStrongBow(playerId: string) { return activateStrongBow(this.state, playerId) }
  useEquipGear(playerId: string) { return equipGear(this.state, playerId) }
  useDestroyWeapon(playerId: string) { return destroyWeapon(this.state, playerId) }

  getWinner(): string | null {
    return isGameOver(this.state.players as [import('@poker-kill/shared').Player, import('@poker-kill/shared').Player])
  }
}
