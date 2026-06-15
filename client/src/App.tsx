import { useEffect, useRef, useState } from 'react'
import { useGameStore } from './store/gameStore'
import { useSocket } from './hooks/useSocket'
import { CharacterSelect } from './components/CharacterSelect'
import { GameBoard } from './components/GameBoard'

export default function App() {
  const { socket } = useSocket()
  const phase = useGameStore(s => s.phase)
  const mode = useGameStore(s => s.mode)
  const setPhase = useGameStore(s => s.setPhase)
  const setSocket = useGameStore(s => s.setSocket)
  const setPvpState = useGameStore(s => s.setPvpState)
  const setMyIndex = useGameStore(s => s.setMyIndex)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const startedRef = useRef(false)
  const [volume, setVolume] = useState(0.3)
  const prevVolumeRef = useRef(0.3)

  // Store socket reference in zustand
  useEffect(() => {
    setSocket(socket)
  }, [socket, setSocket])

  // Listen for PvP game events
  useEffect(() => {
    if (!socket) return

    const onGameState = (state: any) => {
      setPvpState(state)
    }

    const onGameStart = (data: { roomId: string; players: Array<{ id: string }>; currentPlayerIndex: number }) => {
      const myIdx = data.players.findIndex(p => p.id === socket.id)
      setMyIndex(myIdx as 0 | 1)
      setPhase('selecting')
    }

    const onError = (data: { message: string }) => {
      console.error('Server error:', data.message)
    }

    socket.on('game_state', onGameState)
    socket.on('game_start', onGameStart)
    socket.on('error', onError)

    return () => {
      socket.off('game_state', onGameState)
      socket.off('game_start', onGameStart)
      socket.off('error', onError)
    }
  }, [socket, setPvpState, setMyIndex, setPhase])

  const tryPlay = () => {
    if (!audioRef.current) {
      audioRef.current = new Audio('/界面曲.mp3')
      audioRef.current.loop = true
      audioRef.current.volume = volume
    }
    if (phase === 'menu') {
      audioRef.current.play().catch(() => {})
    } else {
      audioRef.current.pause()
      audioRef.current.currentTime = 0
    }
  }

  useEffect(() => {
    if (!startedRef.current) {
      const handler = () => {
        startedRef.current = true
        tryPlay()
        document.removeEventListener('click', handler)
      }
      document.addEventListener('click', handler, { once: true })
      return () => document.removeEventListener('click', handler)
    }
  }, [])

  useEffect(() => {
    if (startedRef.current) tryPlay()
  }, [phase])

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume
  }, [volume])

  const volumeIcon = volume === 0 ? '🔇' : volume < 0.5 ? '🔉' : '🔊'

  return (
    <div style={{ width: '100vw', height: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)', position: 'relative' }}>
      <div style={{ position: 'absolute', top: '1rem', right: '1rem', display: 'flex', alignItems: 'center', gap: '0.3rem', zIndex: 10 }}>
        <span style={{ fontSize: '1.1rem', cursor: 'pointer', userSelect: 'none' }} onClick={() => {
          if (volume > 0) { prevVolumeRef.current = volume; setVolume(0) }
          else setVolume(prevVolumeRef.current || 0.3)
        }}>{volumeIcon}</span>
        <input
          type="range" min="0" max="1" step="0.05" value={volume}
          onChange={e => { const v = Number(e.target.value); if (v > 0) prevVolumeRef.current = v; setVolume(v) }}
          style={{ width: '80px', accentColor: '#e94560' }}
        />
      </div>
      <h1 style={{ fontSize: '2.5rem', marginBottom: '1rem', color: '#e94560' }}>扑克杀</h1>

      {phase === 'menu' && !mode && <ModeSelect />}
      {phase === 'menu' && mode === 'pve' && <CharacterSelect socket={null} />}
      {phase === 'menu' && mode === 'pvp' && (
        <>
          <p style={{ color: '#888', marginBottom: '2rem' }}>
            {socket?.connected ? '已连接，等待对手...' : '连接中...'}
          </p>
          <CharacterSelect socket={socket} />
        </>
      )}
      {(phase === 'selecting' || phase === 'playing' || phase === 'game_over') && <GameBoard socket={mode === 'pve' ? null : socket} />}
    </div>
  )
}

function ModeSelect() {
  const setMode = useGameStore(s => s.setMode)

  return (
    <div style={{ display: 'flex', gap: '2rem', marginTop: '2rem' }}>
      <button
        onClick={() => setMode('pve')}
        style={{
          padding: '2rem 3rem', fontSize: '1.3rem', fontWeight: 'bold',
          background: 'rgba(255,255,255,0.08)', color: '#fff',
          border: '2px solid #e94560', borderRadius: '16px',
          cursor: 'pointer', transition: 'all 0.2s', minWidth: '200px',
        }}
        onMouseEnter={e => { e.currentTarget.style.background = 'rgba(233,69,96,0.2)'; e.currentTarget.style.transform = 'translateY(-4px)' }}
        onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.08)'; e.currentTarget.style.transform = 'none' }}
      >
        🤖 人机对战
      </button>
      <button
        onClick={() => setMode('pvp')}
        style={{
          padding: '2rem 3rem', fontSize: '1.3rem', fontWeight: 'bold',
          background: 'rgba(255,255,255,0.08)', color: '#fff',
          border: '2px solid #4ecdc4', borderRadius: '16px',
          cursor: 'pointer', transition: 'all 0.2s', minWidth: '200px',
        }}
        onMouseEnter={e => { e.currentTarget.style.background = 'rgba(78,205,196,0.2)'; e.currentTarget.style.transform = 'translateY(-4px)' }}
        onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.08)'; e.currentTarget.style.transform = 'none' }}
      >
        ⚔️ 在线对战
      </button>
    </div>
  )
}
