import { Server, Socket } from 'socket.io'
import { GameRoom } from './game/GameRoom'
import { Matchmaker, WaitingPlayer } from './matchmaker'
import { getCharacterById } from '@poker-kill/shared'

const rooms = new Map<string, GameRoom>()
const matchmaker = new Matchmaker()
const playerRooms = new Map<string, string>()

function sendGameState(io: Server, roomId: string, room: GameRoom): void {
  if (!room.state) return
  const gs = room.state.state

  for (const [socketId, playerId] of room.players) {
    const socket = io.sockets.sockets.get(socketId)
    if (!socket) continue

    const playerIdx = gs.players[0].id === playerId ? 0 : 1
    const opponentIdx = playerIdx === 0 ? 1 : 0
    const opponent = gs.players[opponentIdx]

    // Hide opponent's card details — only send count and ids
    const hiddenOpponent = {
      ...opponent,
      hand: opponent.hand.map(c => ({ id: 'hidden', suit: 'hidden' as const, rank: 'hidden' as const })),
      handCount: opponent.hand.length,
    }
    // Always send own full hand
    const playerView = {
      ...gs.players[playerIdx],
    }

    socket.emit('game_state', {
      myHand: playerView.hand,
      myIndex: playerIdx,
      players: [
        playerIdx === 0 ? playerView : hiddenOpponent,
        playerIdx === 1 ? playerView : hiddenOpponent,
      ] as [{ [key: string]: any }, { [key: string]: any }],
      currentPlayerIndex: gs.currentPlayerIndex,
      deckCount: gs.deck.length,
      turnNumber: gs.turnNumber,
      phase: gs.phase === 'game_over' ? 'game_over' : 'playing',
      winner: gs.winner || null,
      messages: gs.messages.slice(-10),
      responsePhase: gs.responsePhase,
      jokerChoicePhase: gs.jokerChoicePhase,
      stealPhase: gs.stealPhase,
      discardPhase: gs.discardPhase,
      pendingAttack: gs.pendingAttack ? {
        attackerId: gs.pendingAttack.attackerId,
        attackCards: gs.pendingAttack.attackCards,
        characterAttack: gs.pendingAttack.characterAttack,
      } : null,
      pendingDiscard: gs.pendingDiscard ? { ...gs.pendingDiscard } : null,
      pendingSteal: gs.pendingSteal ? {
        attackerId: gs.pendingSteal.attackerId,
        stealCards: gs.pendingSteal.stealCards,
      } : null,
      weapons: [...gs.weapons.map(w => ({ ...w }))],
      mageShieldUsed: gs.mageShieldUsed,
    })
  }
}

export function setupSocketHandlers(io: Server): void {
  io.on('connection', (socket: Socket) => {
    console.log(`Player connected: ${socket.id}`)

    socket.on('find_match', (data: { playerId: string; characterId: string }) => {
      const character = getCharacterById(data.characterId)
      if (!character) {
        socket.emit('error', { message: 'Invalid character' })
        return
      }

      const waitingPlayer: WaitingPlayer = {
        socketId: socket.id,
        playerId: data.playerId,
        character,
      }

      const opponent = matchmaker.addPlayer(waitingPlayer)

      if (opponent) {
        const roomId = `room-${Date.now()}`
        const room = new GameRoom(roomId)
        room.addPlayer(opponent.socketId, opponent.playerId)
        room.addPlayer(socket.id, data.playerId)

        rooms.set(roomId, room)
        playerRooms.set(opponent.socketId, roomId)
        playerRooms.set(socket.id, roomId)

        socket.join(roomId)
        io.sockets.sockets.get(opponent.socketId)?.join(roomId)

        // Create game with full character stats
        room.startGame(opponent.character, character)

        io.to(roomId).emit('game_start', {
          roomId,
          players: room.state!.state.players.map(p => ({
            id: p.id, name: p.name, character: { id: p.character.id, name: p.character.name, tier: p.character.tier },
            hp: p.hp, maxHp: p.maxHp,
          })),
          currentPlayerIndex: room.state!.state.currentPlayerIndex,
        })

        sendGameState(io, roomId, room)
      } else {
        socket.emit('waiting', { position: matchmaker.getQueueSize() })
      }
    })

    socket.on('play_cards', (data: { cards: string[]; jokerOption?: 'attack' | 'draw' }) => {
      const room = getRoom(socket)
      if (!room?.state) return
      const playerId = room.players.get(socket.id)
      if (!playerId) return

      const result = room.state.playCards(playerId, data.cards, data.jokerOption)
      if (result.success) {
        sendGameState(io, room.id, room)
      } else {
        socket.emit('error', { message: result.message || '操作失败' })
      }
    })

    socket.on('respond_defense', (data: { cards: string[] }) => {
      const room = getRoom(socket)
      if (!room?.state) return
      const playerId = room.players.get(socket.id)
      if (!playerId) return

      const result = room.state.respondDefense(playerId, data.cards)
      if (result.success) {
        sendGameState(io, room.id, room)
      } else {
        socket.emit('error', { message: result.message || '防御失败' })
      }
    })

    socket.on('respond_steal', (data: { qCount: number }) => {
      const room = getRoom(socket)
      if (!room?.state) return
      const playerId = room.players.get(socket.id)
      if (!playerId) return

      const result = room.state.respondSteal(playerId, data.qCount)
      if (result.success) {
        sendGameState(io, room.id, room)
      }
    })

    socket.on('joker_choice', (data: { option: 'attack' | 'draw' }) => {
      const room = getRoom(socket)
      if (!room?.state) return
      const playerId = room.players.get(socket.id)
      if (!playerId) return

      const result = room.state.chooseJoker(playerId, data.option)
      if (result.success) {
        sendGameState(io, room.id, room)
      } else {
        socket.emit('error', { message: result.message || '王选择失败' })
      }
    })

    socket.on('confirm_discard', (data: { cards: string[] }) => {
      const room = getRoom(socket)
      if (!room?.state) return
      const playerId = room.players.get(socket.id)
      if (!playerId) return

      room.state.discard(playerId, data.cards)
      sendGameState(io, room.id, room)
    })

    socket.on('pass_turn', () => {
      const room = getRoom(socket)
      if (!room?.state) return
      const playerId = room.players.get(socket.id)
      if (!playerId) return

      const result = room.state.passTurn(playerId)
      if (result.success) {
        sendGameState(io, room.id, room)
      } else {
        socket.emit('error', { message: result.message || '操作失败' })
      }
    })

    socket.on('use_skill', (data: { skill: string; cardId?: string }) => {
      const room = getRoom(socket)
      if (!room?.state) return
      const playerId = room.players.get(socket.id)
      if (!playerId) return

      let result: { success: boolean; message?: string }
      switch (data.skill) {
        case 'mageShield': result = room.state.useMageShield(playerId); break
        case 'dragonBuff': result = room.state.useDragonBuff(playerId); break
        case 'demonPower': result = room.state.useDemonPower(playerId); break
        case 'plant': result = room.state.usePlant(playerId, data.cardId!); break
        case 'inventorMod': result = room.state.useInventorMod(playerId, data.cardId!); break
        case 'shuffle': result = room.state.useShuffle(playerId); break
        case 'split': result = room.state.useSplit(playerId); break
        case 'skeletonSacrifice': result = room.state.useSkeletonSacrifice(playerId); break
        case 'strongBow': result = room.state.useStrongBow(playerId); break
        case 'equipGear': result = room.state.useEquipGear(playerId); break
        case 'destroyWeapon': result = room.state.useDestroyWeapon(playerId); break
        default: result = { success: false, message: 'Unknown skill' }
      }

      if (result.success) {
        sendGameState(io, room.id, room)
      } else {
        socket.emit('error', { message: result.message || '技能使用失败' })
      }
    })

    socket.on('disconnect', () => {
      console.log(`Player disconnected: ${socket.id}`)
      matchmaker.removePlayer(socket.id)

      const roomId = playerRooms.get(socket.id)
      if (roomId) {
        const room = rooms.get(roomId)
        if (room) {
          room.removePlayer(socket.id)
          io.to(roomId).emit('player_disconnected', { playerId: room.players.get(socket.id) })
          if (!room.state || room.state.state.phase === 'game_over') {
            rooms.delete(roomId)
          }
        }
        playerRooms.delete(socket.id)
      }
    })
  })
}

function getRoom(socket: Socket): GameRoom | undefined {
  const roomId = playerRooms.get(socket.id)
  if (!roomId) return undefined
  return rooms.get(roomId)
}
