import { useEffect, useRef } from 'react'
import { useGameStore } from '../store/gameStore'

export function GameUI() {
  const players = useGameStore(s => s.players)
  const currentPlayerIndex = useGameStore(s => s.currentPlayerIndex)
  const myIndex = useGameStore(s => s.myIndex)
  const deckCount = useGameStore(s => s.deckCount)
  const turnNumber = useGameStore(s => s.turnNumber)
  const messages = useGameStore(s => s.messages)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages.length])

  if (!players) return null
  const isMyTurn = currentPlayerIndex === myIndex

  return (
    <div style={{
      position: 'absolute', bottom: 'calc(1rem + 70px)', right: '1rem',
      width: '200px', height: '360px',
      background: 'rgba(0,0,0,0.6)', borderRadius: '12px',
      display: 'flex', flexDirection: 'column',
    }}>
      <div style={{ padding: '0.6rem 0.8rem 0', flexShrink: 0 }}>
        <div style={{ color: isMyTurn ? '#6ab04c' : '#e94560', fontWeight: 'bold', fontSize: '0.85rem' }}>
          {isMyTurn ? '你的回合' : '对方回合'}
        </div>
        <div style={{ fontSize: '0.75rem', color: '#aaa', marginTop: '0.2rem' }}>
          回合 {turnNumber} | 牌库: {deckCount}张
        </div>
      </div>
      <div ref={scrollRef} style={{
        flex: 1, overflowY: 'auto', padding: '0.4rem 0.8rem 0.6rem',
        borderTop: '1px solid #444', marginTop: '0.4rem',
      }}>
        {messages.map((msg, i) => (
          <div key={i} style={{
            fontSize: '0.72rem', marginBottom: '0.3rem',
            lineHeight: '1.3', animation: i === messages.length - 1 ? 'msgSlideIn 0.3s ease-out' : 'none',
            color: msg.type === 'draw' ? '#4fc3f7' : msg.type === 'damage' ? '#e94560' : msg.type === 'heal' ? '#6ab04c' : msg.type === 'steal' ? '#ffa726' : '#aaa',
            fontWeight: msg.type === 'draw' ? 'bold' : 'normal',
          }}>
            {msg.text}
          </div>
        ))}
      </div>
    </div>
  )
}
