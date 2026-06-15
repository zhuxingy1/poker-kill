import { useState } from 'react'
import type { Socket } from 'socket.io-client'
import { CHARACTERS } from '@poker-kill/shared'
import { useGameStore } from '../store/gameStore'

interface Props {
  socket: Socket | null
}

const TIERS = [{ id: 'all', label: '全部' }, { id: 'C', label: 'C' }, { id: 'B', label: 'B' }, { id: 'A', label: 'A' }, { id: 'S', label: 'S' }, { id: 'special', label: '特殊' }]

export function CharacterSelect({ socket }: Props) {
  const [selected, setSelected] = useState<string | null>(null)
  const [aiSelected, setAiSelected] = useState<string | null>(null)
  const [tier, setTier] = useState('all')
  const setPhase = useGameStore(s => s.setPhase)
  const setMyIndex = useGameStore(s => s.setMyIndex)
  const mode = useGameStore(s => s.mode)
  const startLocalGame = useGameStore(s => s.startLocalGame)

  const filtered = tier === 'all' ? CHARACTERS : CHARACTERS.filter(c => c.tier === tier)

  const handleStart = () => {
    if (!selected) return
    if (mode === 'pve') {
      if (!aiSelected) return
      const myChar = CHARACTERS.find(c => c.id === selected)!
      const aiChar = CHARACTERS.find(c => c.id === aiSelected)!
      startLocalGame(myChar, aiChar)
      return
    }
    if (!socket) return
    setPhase('matching')
    socket.emit('find_match', { playerId: socket.id, characterId: selected })
    socket.on('game_start', (data: { players: Array<{ id: string }>; currentPlayerIndex: number }) => {
      const myIdx = data.players.findIndex(p => p.id === socket.id)
      setMyIndex(myIdx as 0 | 1)
      setPhase('selecting')
    })
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100vh', padding: '1rem 2rem', boxSizing: 'border-box', width: '1920px', maxWidth: '100%' }}>
      <h2 style={{ color: '#fff', marginBottom: '0.3rem', fontSize: '1.3rem' }}>选择你的角色</h2>
      {mode === 'pve' && <div style={{ color: '#e94560', marginBottom: '0.8rem', fontSize: '0.85rem' }}>先点选己方角色，再点选电脑对手</div>}

      {/* Tier filter */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', alignSelf: 'flex-start' }}>
        {TIERS.map(t => (
          <button key={t.id} onClick={() => setTier(t.id)} style={{
            padding: '0.4rem 1rem', border: tier === t.id ? '2px solid #e94560' : '1px solid #444',
            borderRadius: '6px', background: tier === t.id ? 'rgba(233,69,96,0.2)' : 'transparent',
            color: tier === t.id ? '#e94560' : '#888', cursor: 'pointer', fontSize: '0.85rem', fontWeight: tier === t.id ? 'bold' : 'normal',
          }}>{t.label}</button>
        ))}
      </div>

      {/* Scrollable grid */}
      <div style={{
        flex: 1, overflowY: 'auto', width: '100%',
        scrollbarWidth: 'thin', scrollbarColor: '#444 transparent',
      }}>
        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '0.8rem',
          padding: '0.5rem',
        }}>
          {filtered.map(char => {
            const isMyPick = selected === char.id
            const isAiPick = aiSelected === char.id
            const border = isMyPick ? '3px solid #6ab04c' : isAiPick ? '3px solid #e94560' : '2px solid #333'
            const bg = isMyPick ? 'rgba(106,176,76,0.15)' : isAiPick ? 'rgba(233,69,96,0.1)' : 'rgba(255,255,255,0.05)'

            return (
              <div key={char.id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.3rem' }}>
                <div
                  onClick={() => {
                    if (mode === 'pve') {
                      if (!selected) setSelected(char.id)
                      else if (!aiSelected && char.id !== selected) setAiSelected(char.id)
                      else { setSelected(char.id); setAiSelected(null) }
                    } else {
                      setSelected(char.id)
                    }
                  }}
                  style={{
                    width: '100%', padding: '1rem 0.6rem', boxSizing: 'border-box',
                    border, borderRadius: '12px', cursor: 'pointer',
                    background: bg, transition: 'all 0.2s',
                  }}
                >
                  <div style={{ fontSize: '1.1rem', fontWeight: 'bold', marginBottom: '0.3rem' }}>{char.name}</div>
                  <div style={{ fontSize: '0.7rem', color: '#e94560', marginBottom: '0.3rem' }}>{char.tier}级</div>
                  <div style={{ fontSize: '0.65rem', color: '#aaa' }}>HP: {char.stats.hp}</div>
                  <div style={{ fontSize: '0.65rem', color: '#aaa' }}>攻: {char.stats.attack} 防: {char.stats.defense}</div>
                  <div style={{ fontSize: '0.65rem', color: '#aaa' }}>手牌: {char.stats.handLimit}</div>
                  {char.stats.healPerTurn > 0 && <div style={{ fontSize: '0.65rem', color: '#6ab04c' }}>回血: {char.stats.healPerTurn}/回合</div>}
                  {char.passives.slice(0, 2).map((p, i) => (
                    <div key={i} style={{ fontSize: '0.6rem', color: '#888', marginTop: '0.2rem', lineHeight: '1.2' }}>{p.name}</div>
                  ))}
                </div>
                {isMyPick && <span style={{ fontSize: '0.7rem', color: '#6ab04c', fontWeight: 'bold' }}>我方</span>}
                {isAiPick && <span style={{ fontSize: '0.7rem', color: '#e94560', fontWeight: 'bold' }}>电脑</span>}
              </div>
            )
          })}
        </div>
      </div>

      <button
        onClick={handleStart}
        disabled={!selected || (mode === 'pve' && !aiSelected)}
        style={{
          marginTop: '1rem', padding: '0.7rem 2rem', fontSize: '1rem',
          background: selected && (mode !== 'pve' || aiSelected) ? '#e94560' : '#555',
          color: '#fff', border: 'none', borderRadius: '8px',
          cursor: selected ? 'pointer' : 'not-allowed', flexShrink: 0,
        }}
      >
        {mode === 'pve' ? '开始对战' : '开始匹配'}
      </button>
    </div>
  )
}
