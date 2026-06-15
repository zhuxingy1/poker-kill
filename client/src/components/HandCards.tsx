import type { Card } from '@poker-kill/shared'
import { useGameStore } from '../store/gameStore'

interface Props {
  cards: Card[]
  isMyHand: boolean
}

const SUIT_CN: Record<string, string> = {
  hearts: '红桃', diamonds: '方块', clubs: '草花', spades: '黑桃',
}

function getCardImage(card: Card): string {
  if (card.rank === 'RED_JOKER') return '/cards/大王.jpg'
  if (card.rank === 'BLACK_JOKER') return '/cards/小王.jpg'
  const suit = SUIT_CN[card.suit] || ''
  let rank = card.rank === 'A' ? '1' : card.rank
  if (['J', 'Q', 'K'].includes(rank)) rank = rank.toLowerCase()
  return `/cards/${suit}${rank}.jpg`
}

export function HandCards({ cards, isMyHand }: Props) {
  const selectedCards = useGameStore(s => s.selectedCards)
  const toggleCard = useGameStore(s => s.toggleCard)
  const plantedCardId = useGameStore(s => s.plantedCardId)
  const inventorModifiedCardId = useGameStore(s => s.inventorModifiedCardId)

  return (
    <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap', padding: '8px' }}>
      {cards.map(card => {
        if ((card as any).suit === 'hidden') {
          return (
            <div key={card.id} style={{
              width: '100px', height: '145px',
              background: 'linear-gradient(135deg, #1a3a5c, #2d5a87)',
              borderRadius: '10px', border: '2px solid #4a7fb5',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
            }}>
              <div style={{ fontSize: '1.8rem', color: '#4a7fb5' }}>🂠</div>
            </div>
          )
        }

        const isSelected = selectedCards.includes(card.id)
        const isPlanted = card.id === plantedCardId
        const isInventorMod = card.id === inventorModifiedCardId
        const imgSrc = getCardImage(card)

        const customBorder = isSelected ? '#f1c40f' : isPlanted ? '#66bb6a' : isInventorMod ? '#ab47bc' : '#333'
        const customShadow = isSelected
          ? '0 8px 20px rgba(241,196,15,0.4)'
          : isPlanted
            ? '0 0 15px rgba(102,187,106,0.5)'
            : isInventorMod
              ? '0 0 15px rgba(171,71,188,0.5)'
              : '0 2px 6px rgba(0,0,0,0.3)'

        return (
          <div
            key={card.id}
            onClick={() => isMyHand && toggleCard(card.id)}
            style={{
              width: '100px', height: '145px',
              borderRadius: '10px',
              cursor: isMyHand ? 'pointer' : 'default',
              overflow: 'hidden',
              border: `3px solid ${customBorder}`,
              transition: 'all 0.15s ease',
              transform: isSelected ? 'translateY(-15px) scale(1.05)' : isPlanted || isInventorMod ? 'translateY(-8px)' : 'none',
              boxShadow: customShadow,
              flexShrink: 0, position: 'relative',
            }}
          >
            {(isPlanted || isInventorMod) && (
              <div style={{
                position: 'absolute', top: '2px', right: '2px',
                background: isPlanted ? '#66bb6a' : '#ab47bc', color: '#fff', fontSize: '0.6rem',
                padding: '1px 4px', borderRadius: '4px', fontWeight: 'bold',
                zIndex: 2, lineHeight: '1.2',
              }}>
                {isPlanted ? '播种' : '+1'}
              </div>
            )}
            <img
              src={imgSrc}
              alt={card.rank}
              style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              draggable={false}
            />
          </div>
        )
      })}
    </div>
  )
}
