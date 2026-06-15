import type { Socket } from 'socket.io-client'
import { useGameStore } from '../store/gameStore'

interface Props {
  socket: Socket | null
}

export function GameOver({ socket }: Props) {
  const winner = useGameStore(s => s.winner)
  const myIndex = useGameStore(s => s.myIndex)
  const players = useGameStore(s => s.players)
  const reset = useGameStore(s => s.reset)
  const mode = useGameStore(s => s.mode)

  const isWinner = winner === players?.[myIndex!]?.id

  return (
    <div style={{ textAlign: 'center' }}>
      <h2 style={{ fontSize: '3rem', color: isWinner ? '#6ab04c' : '#e94560', marginBottom: '1rem' }}>
        {isWinner ? '胜利!' : '失败!'}
      </h2>
      <div style={{ color: '#aaa', marginBottom: '2rem' }}>
        {players?.map(p => (
          <div key={p.id} style={{ marginBottom: '0.5rem' }}>
            {p.name} ({p.character.name}) - HP: {p.hp}/{p.maxHp}
          </div>
        ))}
      </div>
      <button
        onClick={() => {
          reset()
          if (mode === 'pvp') socket?.disconnect()
          window.location.reload()
        }}
        style={{
          padding: '0.8rem 2rem', fontSize: '1rem', background: '#e94560',
          color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer',
        }}
      >返回大厅</button>
    </div>
  )
}
