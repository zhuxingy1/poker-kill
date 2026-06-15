import { Character } from '@poker-kill/shared'

export interface WaitingPlayer {
  socketId: string
  playerId: string
  character: Character
}

export class Matchmaker {
  private queue: WaitingPlayer[] = []

  addPlayer(player: WaitingPlayer): WaitingPlayer | null {
    if (this.queue.length > 0) {
      return this.queue.shift()!
    }
    this.queue.push(player)
    return null
  }

  removePlayer(socketId: string): void {
    this.queue = this.queue.filter(p => p.socketId !== socketId)
  }

  getQueueSize(): number {
    return this.queue.length
  }
}
