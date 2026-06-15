import { useEffect, useState, useRef, useMemo } from 'react'
import type { Socket } from 'socket.io-client'
import { useGameStore } from '../store/gameStore'
import { OpponentInfo } from './OpponentInfo'
import { HandCards } from './HandCards'
import { GameUI } from './GameUI'

interface Props {
  socket: Socket | null
}

export function GameBoard({ socket }: Props) {
  const players = useGameStore(s => s.players)
  const myIndex = useGameStore(s => s.myIndex)
  const selectedCards = useGameStore(s => s.selectedCards)
  const setGameState = useGameStore(s => s.setGameState)
  const clearSelection = useGameStore(s => s.clearSelection)
  const mode = useGameStore(s => s.mode)
  const playLocal = useGameStore(s => s.playLocal)
  const respondDefense = useGameStore(s => s.respondDefense)
  const respondSteal = useGameStore(s => s.respondSteal)
  const chooseJokerOption = useGameStore(s => s.chooseJokerOption)
  const passTurn = useGameStore(s => s.passTurn)
  const responsePhase = useGameStore(s => s.responsePhase)
  const jokerChoicePhase = useGameStore(s => s.jokerChoicePhase)
  const stealPhase = useGameStore(s => s.stealPhase)
  const pendingAttackCards = useGameStore(s => s.pendingAttackCards)
  const pendingSteal = useGameStore(s => s.pendingSteal)
  const discardPhase = useGameStore(s => s.discardPhase)
  const pendingDiscard = useGameStore(s => s.pendingDiscard)
  const confirmDiscard = useGameStore(s => s.confirmDiscard)
  const phase = useGameStore(s => s.phase)
  const winner = useGameStore(s => s.winner)
  const deckCount = useGameStore(s => s.deckCount)
  const useMageShield = useGameStore(s => s.useMageShield)
  const mageShieldUsed = useGameStore(s => s.mageShieldUsed)
  const useStrongBow = useGameStore(s => s.useStrongBow)
  const useEquipGear = useGameStore(s => s.useEquipGear)
  const useDragonBuff = useGameStore(s => s.useDragonBuff)
  const useDemonPower = useGameStore(s => s.useDemonPower)
  const useShuffle = useGameStore(s => s.useShuffle)
  const useSplit = useGameStore(s => s.useSplit)
  const useSkeletonSacrifice = useGameStore(s => s.useSkeletonSacrifice)
  const usePlant = useGameStore(s => s.usePlant)
  const useInventorMod = useGameStore(s => s.useInventorMod)
  const inventorModifiedCardId = useGameStore(s => s.inventorModifiedCardId)
  const plantedCardId = useGameStore(s => s.plantedCardId)
  const plantCooldown = useGameStore(s => s.plantCooldown)
  const weapons = useGameStore(s => s.weapons)
  const reset = useGameStore(s => s.reset)
  const taoistNoAttackLastTurn = useGameStore(s => s.taoistNoAttackLastTurn)
  const taoistCounterBoost = useGameStore(s => s.taoistCounterBoost)

  const [drawEffect, setDrawEffect] = useState<{ count: number; isMe: boolean } | null>(null)
  const prevMsgLen = useRef(0)
  const messages = useGameStore(s => s.messages)

  const [celebration, setCelebration] = useState<'celebrating' | 'done' | null>(null)
  const celebrTimerRef = useRef<ReturnType<typeof setTimeout>>()

  useEffect(() => {
    return () => { if (celebrTimerRef.current) clearTimeout(celebrTimerRef.current) }
  }, [])

  useEffect(() => {
    if (phase === 'game_over' && winner && !celebration) {
      setCelebration('celebrating')
      celebrTimerRef.current = setTimeout(() => setCelebration('done'), 3000)
    } else if (phase !== 'game_over') {
      setCelebration(null)
    }
  }, [phase, winner])

  const confettiParticles = useMemo(() => {
    if (celebration !== 'celebrating') return []
    const colors = ['#e94560', '#4ecdc4', '#ffc107', '#6ab04c', '#4fc3f7', '#ab47bc', '#ff8a65', '#fff']
    return Array.from({ length: 60 }).map((_, i) => ({
      left: Math.random() * 100,
      delay: Math.random() * 2,
      duration: 2 + Math.random() * 2,
      color: colors[i % colors.length],
      size: 6 + Math.random() * 8,
      rotate: Math.random() * 360,
    }))
  }, [celebration])

  useEffect(() => {
    if (messages.length > prevMsgLen.current) {
      const last = messages[messages.length - 1]
      if (last.type === 'draw' && last.value) {
        const isMe = useGameStore.getState().currentPlayerIndex === useGameStore.getState().myIndex
        if (isMe) {
          setDrawEffect({ count: last.value, isMe })
          const timer = setTimeout(() => setDrawEffect(null), 1200)
          prevMsgLen.current = messages.length
          return () => clearTimeout(timer)
        }
      }
      prevMsgLen.current = messages.length
    }
  }, [messages.length])

  useEffect(() => {
    if (!socket || mode === 'pve') return
    socket.on('game_state', (state) => setGameState(state))
    socket.on('error', (data) => { console.error('Game error:', data.message); clearSelection() })
    return () => { socket.off('game_state'); socket.off('error') }
  }, [socket, setGameState, clearSelection, mode])

  if (!players || myIndex === null) return null

  const opponentIdx = myIndex === 0 ? 1 : 0
  const opponent = players[opponentIdx]
  const me = players[myIndex]
  const isMyTurn = mode === 'pve' ? useGameStore.getState().currentPlayerIndex === 0 : true
  const isMyResponse = mode === 'pve' && responsePhase
  const isJokerChoice = mode === 'pve' && jokerChoicePhase
  const isStealResponse = mode === 'pve' && stealPhase
  const isDiscardPhase = mode === 'pve' && discardPhase

  const handlePlayCards = () => {
    if (selectedCards.length === 0) return

    if (mode === 'pve') {
      if (isMyResponse) {
        const defenseCards = me.hand.filter(c => selectedCards.includes(c.id))
        respondDefense(defenseCards)
      } else if (isStealResponse) {

      } else if (isDiscardPhase) {
        confirmDiscard(selectedCards)
      } else {
        const cards = me.hand.filter(c => selectedCards.includes(c.id))
        playLocal(cards)
      }
      return
    }

    if (!socket) return
    socket.emit('play_cards', { cards: selectedCards.map(id => ({ id })) })
  }

  return (
    <div style={{
      width: '1920px', margin: '0 auto', height: '100vh',
      display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
      padding: '1rem', position: 'relative', overflow: 'auto',
    }}>
      <GameUI />
      <div style={{
        position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)',
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.3rem',
      }}>
        <div style={{
          width: '60px', height: '80px',
          background: 'linear-gradient(135deg, #1a237e, #283593)',
          border: '2px solid #5c6bc0', borderRadius: '8px',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '1.5rem', boxShadow: '0 0 10px rgba(79,195,247,0.3)',
        }}>
          🂠
        </div>
        <div style={{ color: '#aaa', fontSize: '0.75rem', textAlign: 'center' }}>
          牌库<br/>{deckCount}张
        </div>
      </div>
      <div style={{ position: 'absolute', top: '1rem', right: '1rem', zIndex: 5, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <OpponentInfo player={opponent} />
        <div style={{
          padding: '0.3rem 0.6rem', borderRadius: '8px',
          background: 'rgba(255,255,255,0.05)', border: '1px solid #444',
          display: 'flex', gap: '0.6rem', fontSize: '0.72rem',
        }}>
          <span>防 <span style={{ color: '#4fc3f7' }}>{opponent.defense + weapons.filter(w => w.playerIdx === 1).reduce((s, w) => s + w.defense, 0) + (opponent.character.id === 'taoist' && taoistNoAttackLastTurn ? 60 : 0)}</span></span>
          <span>攻 <span style={{ color: '#e94560' }}>{opponent.attack + weapons.filter(w => w.playerIdx === 1).reduce((s, w) => s + w.attack, 0) + (opponent.character.id === 'taoist' && taoistCounterBoost ? 60 : 0)}</span></span>
          <span style={{ color: '#888' }}>装备 {weapons.filter(w => w.playerIdx === 1).length}件</span>
        </div>
      </div>

      {isMyResponse ? (
        <div style={{ marginTop: '4.5rem', textAlign: 'center' }}>
          <div style={{ color: '#e94560', fontSize: '0.8rem', margin: '0.5rem 0 0.3rem' }}>对方打出的攻击牌:</div>
          <HandCards cards={pendingAttackCards} isMyHand={false} />
        </div>
      ) : (
        <div style={{ marginTop: '4.5rem', textAlign: 'center' }}><HandCards cards={opponent.hand} isMyHand={false} /></div>
      )}

      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '1rem' }}>
        {isMyResponse && (
          <div style={{
            padding: '0.6rem 1.5rem', background: 'rgba(233,69,96,0.2)',
            border: '2px solid #e94560', borderRadius: '10px',
            color: '#e94560', fontWeight: 'bold', fontSize: '1rem',
            animation: 'pulse 1.5s infinite',
          }}>
            ⚔️ 对方出了攻击牌！选择防御牌出牌，或跳过
            {stealPhase && <div style={{ fontSize: '0.8rem', marginTop: '0.3rem', opacity: 0.8 }}>防御后还需应对偷牌</div>}
          </div>
        )}
        {isJokerChoice && (
          <div style={{
            padding: '0.6rem 1.5rem', background: 'rgba(255,193,7,0.2)',
            border: '2px solid #ffc107', borderRadius: '10px',
            color: '#ffc107', fontWeight: 'bold', fontSize: '1rem',
            textAlign: 'center',
          }}>
            🃏 选择王的用法:
            <div style={{ display: 'flex', gap: '0.8rem', marginTop: '0.8rem', justifyContent: 'center' }}>
              <button
                onClick={() => chooseJokerOption('attack')}
                style={{ padding: '0.6rem 1.5rem', background: '#e94560', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}
              >
                攻击 (300伤害)
              </button>
              <button
                onClick={() => chooseJokerOption('draw')}
                style={{ padding: '0.6rem 1.5rem', background: '#6ab04c', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}
              >
                摸牌 (摸3张)
              </button>
            </div>
          </div>
        )}
        {isStealResponse && !isMyResponse && (
          <div style={{
            padding: '0.6rem 1.5rem', background: 'rgba(106,176,76,0.2)',
            border: '2px solid #6ab04c', borderRadius: '10px',
              color: '#6ab04c', fontWeight: 'bold', fontSize: '1rem',
              textAlign: 'center',
            }}>
              🃏 对方尝试偷牌！({pendingSteal?.stealCards.length ?? 1}张J)
              <div style={{ display: 'flex', gap: '0.8rem', marginTop: '0.8rem', justifyContent: 'center' }}>
                <button
                  onClick={() => respondSteal(me.hand.filter(c => c.rank === 'Q').length)}
                  disabled={!me.hand.some(c => c.rank === 'Q')}
                  style={{
                    padding: '0.6rem 1.5rem', background: me.hand.some(c => c.rank === 'Q') ? '#6ab04c' : '#555',
                    color: '#fff', border: 'none', borderRadius: '8px', cursor: me.hand.some(c => c.rank === 'Q') ? 'pointer' : 'not-allowed', fontWeight: 'bold',
                  }}
                >
                  全部用 Q 防御 ({me.hand.filter(c => c.rank === 'Q').length}张)
                </button>
                <button
                  onClick={() => respondSteal(0)}
                  style={{ padding: '0.6rem 1.5rem', background: 'transparent', color: '#888', border: '1px solid #555', borderRadius: '8px', cursor: 'pointer' }}
                >
                  跳过
                </button>
              </div>
          </div>
        )}
        {isDiscardPhase && (
          <div style={{
            padding: '0.6rem 1.5rem', background: 'rgba(255,165,0,0.2)',
            border: '2px solid #ffa500', borderRadius: '10px',
            color: '#ffa500', fontWeight: 'bold', fontSize: '1rem',
            textAlign: 'center',
          }}>
            🗑️ 手牌超出上限，需要弃掉 {pendingDiscard?.excessCount ?? 0} 张牌
          </div>
        )}
        {phase === 'game_over' ? null : (
          <button
            onClick={handlePlayCards}
            disabled={selectedCards.length === 0 || (!isMyTurn && !isMyResponse && !isDiscardPhase) || isJokerChoice || isStealResponse}
            style={{
              padding: '1rem 3rem', fontSize: '1.3rem', fontWeight: 'bold',
              background: (selectedCards.length > 0 && (isMyTurn || isMyResponse || isDiscardPhase)) ? '#e94560' : '#555',
              color: '#fff', border: 'none', borderRadius: '12px',
              cursor: (selectedCards.length > 0 && (isMyTurn || isMyResponse || isDiscardPhase)) ? 'pointer' : 'not-allowed',
              transition: 'all 0.2s', minWidth: '200px',
            }}
          >
            {isDiscardPhase ? `确认弃牌 (${selectedCards.length}/${pendingDiscard?.excessCount ?? 0})` : isMyResponse ? `出防御牌 (${selectedCards.length})` : isMyTurn ? `出牌 (${selectedCards.length})` : '等待对手...'}
          </button>
        )}
        {isMyResponse && phase !== 'game_over' && (
          <button
            onClick={() => respondDefense([])}
            style={{
              padding: '0.6rem 2rem', fontSize: '0.9rem',
              background: 'transparent', color: '#888',
              border: '1px solid #555', borderRadius: '8px', cursor: 'pointer',
            }}
          >
            跳过防御
          </button>
        )}
        {isMyTurn && !isMyResponse && !isJokerChoice && !isStealResponse && !isDiscardPhase && phase !== 'game_over' && (
          <button
            onClick={() => passTurn()}
            style={{
              padding: '0.6rem 2rem', fontSize: '0.9rem',
              background: 'transparent', color: '#666',
              border: '1px solid #444', borderRadius: '8px', cursor: 'pointer',
            }}
          >
            结束回合
          </button>
        )}
        {celebration === 'done' && (
          <div style={{ textAlign: 'center', marginTop: '0.5rem' }}>
            <div style={{ fontSize: '2rem', fontWeight: 'bold', color: winner === 'human' ? '#6ab04c' : '#e94560', marginBottom: '0.8rem' }}>
              {winner === 'human' ? '胜利！' : '惜败'}
            </div>
            <button
              onClick={() => { reset() }}
              style={{
                padding: '0.6rem 1.5rem', fontSize: '0.9rem', background: '#e94560',
                color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer',
              }}
            >返回大厅</button>
          </div>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'flex-end', gap: '1rem' }}>
        <div style={{
          width: '120px', flexShrink: 0,
          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.4rem',
        }}>
          <div style={{ fontSize: '0.75rem', color: '#aaa', borderBottom: '1px solid #444', paddingBottom: '0.3rem', width: '100%', textAlign: 'center' }}>
            装备栏
          </div>
          <div style={{
            width: '100%', padding: '0.4rem', borderRadius: '8px',
            background: 'rgba(255,255,255,0.05)', border: '1px solid #444',
            display: 'flex', flexDirection: 'column', gap: '0.3rem',
          }}>
            <div style={{ fontSize: '0.75rem', color: '#aaa', display: 'flex', justifyContent: 'space-between' }}>
              <span>防御</span>
              <span style={{ color: '#4fc3f7' }}>{me.defense + weapons.filter(w => w.playerIdx === 0).reduce((s, w) => s + w.defense, 0) + (me.character.id === 'taoist' && taoistNoAttackLastTurn ? 60 : 0)}</span>
            </div>
            <div style={{ fontSize: '0.75rem', color: '#aaa', display: 'flex', justifyContent: 'space-between' }}>
              <span>攻击</span>
              <span style={{ color: '#e94560' }}>{me.attack + weapons.filter(w => w.playerIdx === 0).reduce((s, w) => s + w.attack, 0) + (me.character.id === 'taoist' && taoistCounterBoost ? 60 : 0)}</span>
            </div>
            <div style={{ fontSize: '0.7rem', color: '#888', borderTop: '1px solid #333', paddingTop: '0.3rem' }}>
              装备: {weapons.filter(w => w.playerIdx === 0).length}件
            </div>
          </div>
          {me.character.id === 'mage' && (
            mageShieldUsed
              ? <div style={{ width: '100%', padding: '0.3rem 0.5rem', fontSize: '0.72rem', background: 'rgba(124,77,255,0.2)', border: '1px solid #7c4dff', color: '#b388ff', borderRadius: '6px', textAlign: 'center' }}>魔盾已激活 ✦</div>
              : <button onClick={() => useMageShield()} disabled={!me.hand.some(c => c.rank === '8') || !isMyTurn || responsePhase || jokerChoicePhase || stealPhase || discardPhase} style={{ width: '100%', padding: '0.4rem 0.5rem', fontSize: '0.72rem', background: me.hand.some(c => c.rank === '8') ? '#7c4dff' : '#444', color: '#fff', border: 'none', borderRadius: '6px', cursor: me.hand.some(c => c.rank === '8') ? 'pointer' : 'not-allowed' }}>魔盾 (弃8)</button>
          )}
          {me.character.id === 'archer' && (
            <button onClick={() => useStrongBow()} disabled={!me.hand.some(c => c.rank === 'K') || !isMyTurn || responsePhase || jokerChoicePhase || stealPhase || discardPhase} style={{ width: '100%', padding: '0.4rem 0.5rem', fontSize: '0.72rem', background: me.hand.some(c => c.rank === 'K') ? '#ff8a65' : '#444', color: '#fff', border: 'none', borderRadius: '6px', cursor: me.hand.some(c => c.rank === 'K') ? 'pointer' : 'not-allowed' }}>强弓 (弃K) {weapons.filter(w => w.playerIdx === 0 && w.attack > 0).length > 0 ? '✓' : ''}</button>
          )}
          {me.character.id === 'crusader' && (
            <button onClick={() => useEquipGear()} disabled={!me.hand.some(c => c.rank === '6') || !isMyTurn || responsePhase || jokerChoicePhase || stealPhase || discardPhase} style={{ width: '100%', padding: '0.4rem 0.5rem', fontSize: '0.72rem', background: me.hand.some(c => c.rank === '6') ? '#4fc3f7' : '#444', color: '#fff', border: 'none', borderRadius: '6px', cursor: me.hand.some(c => c.rank === '6') ? 'pointer' : 'not-allowed' }}>装备精良 (弃6)</button>
          )}
          {me.character.id === 'blacksmith' && (
            <div style={{ width: '100%', padding: '0.3rem 0.5rem', fontSize: '0.72rem', background: 'rgba(255,138,101,0.2)', border: '1px solid #ff8a65', color: '#ff8a65', borderRadius: '6px', textAlign: 'center' }}>破坏大师：Q/J可破坏对方装备</div>
          )}
          {me.character.id === 'jelly' && (
            <button onClick={() => useSplit()} disabled={me.hp <= 120 || !isMyTurn || responsePhase || jokerChoicePhase || stealPhase || discardPhase} style={{ width: '100%', padding: '0.4rem 0.5rem', fontSize: '0.72rem', background: me.hp > 120 ? '#ff7043' : '#444', color: '#fff', border: 'none', borderRadius: '6px', cursor: me.hp > 120 ? 'pointer' : 'not-allowed' }}>分裂 (-120血摸2)</button>
          )}
          {me.character.id === 'dragonling' && (
            <button onClick={() => useDragonBuff()} disabled={me.hand.length === 0 || !isMyTurn || responsePhase || jokerChoicePhase || stealPhase || discardPhase} style={{ width: '100%', padding: '0.4rem 0.5rem', fontSize: '0.72rem', background: me.hand.length > 0 ? '#4fc3f7' : '#444', color: '#fff', border: 'none', borderRadius: '6px', cursor: me.hand.length > 0 ? 'pointer' : 'not-allowed' }}>血脉强化 (弃1攻防+25)</button>
          )}
          {me.character.id === 'demon-soldier' && (
            <button onClick={() => useDemonPower()} disabled={!isMyTurn || responsePhase || jokerChoicePhase || stealPhase || discardPhase} style={{ width: '100%', padding: '0.4rem 0.5rem', fontSize: '0.72rem', background: '#e040fb', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>魔之力 (攻+120 冷却2回合)</button>
          )}
          {me.character.id === 'leopard' && (
            <button onClick={() => useShuffle()} disabled={me.hand.length === 0 || !isMyTurn || responsePhase || jokerChoicePhase || stealPhase || discardPhase} style={{ width: '100%', padding: '0.4rem 0.5rem', fontSize: '0.72rem', background: me.hand.length > 0 ? '#ffa726' : '#444', color: '#fff', border: 'none', borderRadius: '6px', cursor: me.hand.length > 0 ? 'pointer' : 'not-allowed' }}>洗牌 (弃1摸1)</button>
          )}
          {me.character.id === 'skeleton' && (
            <button onClick={() => useSkeletonSacrifice()} disabled={!me.hand.some(c => c.rank === 'RED_JOKER' || c.rank === 'BLACK_JOKER') || !isMyTurn || responsePhase || jokerChoicePhase || stealPhase || discardPhase} style={{ width: '100%', padding: '0.4rem 0.5rem', fontSize: '0.72rem', background: me.hand.some(c => c.rank === 'RED_JOKER' || c.rank === 'BLACK_JOKER') ? '#78909c' : '#444', color: '#fff', border: 'none', borderRadius: '6px', cursor: me.hand.some(c => c.rank === 'RED_JOKER' || c.rank === 'BLACK_JOKER') ? 'pointer' : 'not-allowed' }}>破釜沉舟 (弃王永久攻+100)</button>
          )}
          {me.character.id === 'inventor' && (
            <button
              onClick={() => {
                if (selectedCards.length > 0) useInventorMod(selectedCards[0])
              }}
              disabled={selectedCards.length === 0 || !!inventorModifiedCardId || !isMyTurn || responsePhase || jokerChoicePhase || stealPhase || discardPhase}
              style={{
                width: '100%', padding: '0.4rem 0.5rem', fontSize: '0.72rem',
                background: (selectedCards.length > 0 && !inventorModifiedCardId && isMyTurn) ? '#ab47bc' : '#444',
                color: '#fff', border: 'none', borderRadius: '6px',
                cursor: (selectedCards.length > 0 && !inventorModifiedCardId && isMyTurn) ? 'pointer' : 'not-allowed',
              }}
            >
              改造{inventorModifiedCardId ? ' ✓' : ''}
            </button>
          )}
          {me.character.id === 'farmer' && (
            <button
              onClick={() => {
                if (selectedCards.length > 0) usePlant(selectedCards[0])
              }}
              disabled={selectedCards.length === 0 || plantCooldown > 0 || !isMyTurn || responsePhase || jokerChoicePhase || stealPhase || discardPhase}
              style={{
                width: '100%', padding: '0.4rem 0.5rem', fontSize: '0.72rem',
                background: (selectedCards.length > 0 && plantCooldown === 0 && isMyTurn) ? '#66bb6a' : '#444',
                color: '#fff', border: 'none', borderRadius: '6px',
                cursor: (selectedCards.length > 0 && plantCooldown === 0 && isMyTurn) ? 'pointer' : 'not-allowed',
              }}
            >
              播种{plantCooldown > 0 ? ` (冷却${plantCooldown}回合)` : ''}{plantedCardId ? ' ✓' : ''}
            </button>
          )}
        </div>
        <div>
          <HandCards cards={me.hand} isMyHand={true} />
          <div style={{ marginTop: '0.5rem' }}><OpponentInfo player={me} /></div>
        </div>
      </div>

      {drawEffect && (
        <div style={{
          position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          pointerEvents: 'none', zIndex: 1000,
        }}>
          {Array.from({ length: Math.min(drawEffect.count, 4) }).map((_, i) => (
            <div
              key={i}
              style={{
                width: '50px', height: '70px', margin: '0 -16px',
                background: 'linear-gradient(135deg, #1a237e, #283593)',
                border: '2px solid #5c6bc0', borderRadius: '6px',
                animation: 'drawAppear 0.5s ease-out forwards, drawFloat 0.6s 0.5s ease-in forwards',
                transformOrigin: 'center bottom',
                boxShadow: '0 0 12px rgba(79,195,247,0.4), inset 0 0 8px rgba(255,255,255,0.1)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '1.3rem',
              }}
            >
              🂠
            </div>
          ))}
          <div style={{
            position: 'absolute', bottom: 'calc(50% - 80px)',
            color: '#4fc3f7', fontSize: '1.1rem', fontWeight: 'bold',
            textShadow: '0 0 15px rgba(79,195,247,0.6)',
            animation: 'msgSlideIn 0.3s ease-out',
          }}>
            摸牌 {drawEffect.count} 张
          </div>
        </div>
      )}

      {celebration === 'celebrating' && (
        <div style={{
          position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
          pointerEvents: 'none', zIndex: 999, overflow: 'hidden',
        }}>
          {confettiParticles.map((p, i) => (
            <div key={i} style={{
              position: 'absolute', top: '-20px', left: `${p.left}%`,
              width: `${p.size}px`, height: `${p.size * 1.6}px`,
              background: p.color, borderRadius: '2px',
              opacity: 0.9,
              transform: `rotate(${p.rotate}deg)`,
              animation: `confettiFall ${p.duration}s ${p.delay}s ease-in forwards`,
            }} />
          ))}
          <div style={{
            position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
            color: winner === 'human' ? '#ffc107' : '#e94560',
            fontSize: '3.5rem', fontWeight: 'bold',
            textShadow: winner === 'human'
              ? '0 0 40px rgba(255,193,7,0.8), 0 0 80px rgba(255,193,7,0.4)'
              : '0 0 40px rgba(233,69,96,0.8)',
            animation: 'celebrationText 0.6s ease-out',
          }}>
            {winner === 'human' ? '🎉 胜利！' : '💀 惜败'}
          </div>
        </div>
      )}

    </div>
  )
}
