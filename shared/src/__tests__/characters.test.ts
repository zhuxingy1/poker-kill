import { describe, it, expect } from 'vitest'
import { CHARACTERS, getCharacterById, getCharactersByTier } from '../characters'

describe('Character definitions', () => {
  it('should have 36 characters', () => {
    expect(CHARACTERS).toHaveLength(36)
  })
  it('should all be C tier', () => {
    expect(CHARACTERS.every(c => c.tier === 'C')).toBe(true)
  })
  it('should find character by id', () => {
    const mage = getCharacterById('mage')
    expect(mage).toBeDefined()
    expect(mage!.name).toBe('法师')
    expect(mage!.stats.hp).toBe(500)
    expect(mage!.stats.attack).toBe(50)
  })
  it('should filter by tier', () => {
    expect(getCharactersByTier('C')).toHaveLength(36)
  })
  it('shield warrior should have high hp and defense', () => {
    const sw = getCharacterById('shield-warrior')
    expect(sw!.stats.hp).toBe(700)
    expect(sw!.stats.defense).toBe(75)
  })
  it('scavenger should have hand limit 7', () => {
    expect(getCharacterById('scavenger')!.stats.handLimit).toBe(7)
  })
  it('archer should have 600 hp', () => {
    expect(getCharacterById('archer')!.stats.hp).toBe(600)
  })
  it('blacksmith should have hammer passive', () => {
    const bs = getCharacterById('blacksmith')!
    expect(bs.passives.some(p => p.name === '锤子')).toBe(true)
  })
  it('crossbowman should have attack 50 and defense 0', () => {
    const cb = getCharacterById('crossbowman')!
    expect(cb.stats.attack).toBe(50)
    expect(cb.stats.defense).toBe(0)
  })
  it('crusader should have attack 0 and defense 0', () => {
    const cr = getCharacterById('crusader')!
    expect(cr.stats.attack).toBe(0)
    expect(cr.stats.defense).toBe(0)
  })
  it('warrior should have 650 hp', () => {
    expect(getCharacterById('warrior')!.stats.hp).toBe(650)
  })
  it('cloth-mage should have attack/defense conversion', () => {
    const cm = getCharacterById('cloth-mage')!
    expect(cm.passives.some(p => p.name === '攻防转换')).toBe(true)
  })
  it('prince should have attack 50', () => {
    expect(getCharacterById('prince')!.stats.attack).toBe(50)
  })
  it('assassin should have 400 hp and 7 hand limit', () => {
    const a = getCharacterById('assassin')!
    expect(a.stats.hp).toBe(400)
    expect(a.stats.handLimit).toBe(7)
  })
  it('sentry should have defense 50', () => {
    expect(getCharacterById('sentry')!.stats.defense).toBe(50)
  })
})
