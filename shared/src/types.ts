export type CardSuit = 'hearts' | 'diamonds' | 'clubs' | 'spades' | 'joker'
export type CardRank = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K' | 'RED_JOKER' | 'BLACK_JOKER'

export interface Card {
  id: string
  suit: CardSuit
  rank: CardRank
}

export interface CardEffect {
  attack?: number
  defense?: number
  drawCards?: number
  damageMultiplier?: number
  heal?: number
  steal?: boolean
  preventSteal?: boolean
}

export type CharacterTier = 'C' | 'B' | 'A' | 'S'

export interface CharacterPassive {
  name: string
  description: string
  type: 'stat_boost' | 'card_effect' | 'trigger'
  trigger?: 'on_play' | 'on_turn_start' | 'on_attacked' | 'on_steal' | 'on_dying'
  apply?: (state: GameState) => GameState
}

export interface Character {
  id: string
  name: string
  tier: CharacterTier
  stats: { hp: number; attack: number; defense: number; handLimit: number; healPerTurn: number; damageReduction?: number }
  passives: CharacterPassive[]
}

export interface Player {
  id: string
  name: string
  character: Character
  hp: number
  maxHp: number
  attack: number
  defense: number
  handLimit: number
  hand: Card[]
  alive: boolean
}

export interface PlayedCards {
  playerId: string
  cards: Card[]
}

export interface TurnAction {
  type: 'play_cards' | 'use_joker_option'
  playerId: string
  cards: Card[]
  jokerOption?: 'attack' | 'draw'
}

export interface GameState {
  roomId: string
  players: [Player, Player]
  deck: Card[]
  discardPile: Card[]
  currentTurn: number
  currentPlayerIndex: 0 | 1
  phase: 'waiting' | 'selecting' | 'playing' | 'resolving' | 'game_over'
  winner?: string
  turnNumber: number
  lastPlayedCards: PlayedCards[]
  messages: GameMessage[]
}

export interface GameMessage {
  type: 'damage' | 'heal' | 'steal' | 'draw' | 'info'
  text: string
  value?: number
  timestamp: number
}

export interface RoomState {
  id: string
  players: (string | null)[]
  state: 'waiting' | 'in_game' | 'finished'
}
