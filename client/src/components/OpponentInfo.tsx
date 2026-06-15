import type { Player } from '@poker-kill/shared'

interface Props {
  player: Player
}

export function OpponentInfo({ player }: Props) {
  return (
    <div style={{
      padding: '0.8rem 1.5rem', background: 'rgba(255,255,255,0.05)',
      borderRadius: '12px', border: '1px solid #333', display: 'flex', alignItems: 'center', gap: '1rem',
    }}>
      <div>
        <div style={{ fontWeight: 'bold', fontSize: '1rem' }}>{player.name}</div>
        <div style={{ fontSize: '0.75rem', color: '#888' }}>{player.character.name} ({player.character.tier}级)</div>
      </div>
      <div style={{ marginLeft: 'auto', textAlign: 'right' }}>
        <div style={{ fontSize: '0.75rem', color: '#aaa', marginBottom: '0.2rem' }}>HP: {player.hp}/{player.maxHp}</div>
        <div style={{
          width: '120px', height: '14px', borderRadius: '7px',
          background: 'rgba(255,255,255,0.1)', overflow: 'hidden',
          border: '1px solid rgba(255,255,255,0.15)',
        }}>
          <div style={{
            width: `${Math.max(0, Math.min(100, (player.hp / player.maxHp) * 100))}%`,
            height: '100%',
            borderRadius: '7px',
            transition: 'width 0.3s ease',
            background: player.hp / player.maxHp > 0.6
              ? 'linear-gradient(90deg, #43a047, #66bb6a)'
              : player.hp / player.maxHp > 0.3
              ? 'linear-gradient(90deg, #f9a825, #ffca28)'
              : 'linear-gradient(90deg, #e53935, #ef5350)',
          }} />
        </div>
        <div style={{ fontSize: '0.75rem', color: '#aaa', marginTop: '0.3rem' }}>手牌: {player.hand.length}张</div>
      </div>
    </div>
  )
}
