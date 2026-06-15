import { GameState } from './GameState'
import { Character, RoomState } from '@poker-kill/shared'

export class GameRoom {
  id: string
  state: GameState | null = null
  players: Map<string, string> = new Map()
  roomState: RoomState

  constructor(id: string) {
    this.id = id
    this.roomState = { id, players: [null, null], state: 'waiting' }
  }

  addPlayer(socketId: string, playerId: string): boolean {
    if (this.roomState.players[0] === null) {
      this.roomState.players[0] = playerId
      this.players.set(socketId, playerId)
      return true
    }
    if (this.roomState.players[1] === null) {
      this.roomState.players[1] = playerId
      this.players.set(socketId, playerId)
      return true
    }
    return false
  }

  isFull(): boolean {
    return this.roomState.players[0] !== null && this.roomState.players[1] !== null
  }

  startGame(char1: Character, char2: Character): void {
    if (!this.roomState.players[0] || !this.roomState.players[1]) return
    this.state = new GameState(this.id, this.roomState.players[0], this.roomState.players[1], char1, char2)
    this.roomState.state = 'in_game'
  }

  removePlayer(socketId: string): void {
    const playerId = this.players.get(socketId)
    if (playerId) {
      const idx = this.roomState.players.indexOf(playerId)
      if (idx !== -1) this.roomState.players[idx] = null
      this.players.delete(socketId)
    }
  }
}
