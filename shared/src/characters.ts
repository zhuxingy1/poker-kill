import { Character, CharacterTier } from './types'

export const CHARACTERS: Character[] = [
  {
    id: 'shield-warrior',
    name: '盾战士',
    tier: 'C',
    stats: { hp: 700, attack: 0, defense: 75, handLimit: 7, healPerTurn: 0 },
    passives: [],
  },
  {
    id: 'mage',
    name: '法师',
    tier: 'C',
    stats: { hp: 500, attack: 50, defense: 0, handLimit: 7, healPerTurn: 0 },
    passives: [
      { name: '魔盾', description: '弃8防御+100（永久，仅一次）', type: 'card_effect', trigger: 'on_play' },
    ],
  },
  {
    id: 'doctor',
    name: '医生',
    tier: 'C',
    stats: { hp: 500, attack: 0, defense: 0, handLimit: 7, healPerTurn: 0 },
    passives: [
      { name: '救死扶伤', description: '可在濒死时使用10回血', type: 'trigger', trigger: 'on_dying' },
      { name: '医术精湛', description: '10回血+50', type: 'card_effect' },
    ],
  },
  {
    id: 'prince',
    name: '小王子',
    tier: 'C',
    stats: { hp: 500, attack: 50, defense: 0, handLimit: 7, healPerTurn: 0 },
    passives: [{ name: '王者之威', description: '王效果加强（450攻击或摸5张）', type: 'card_effect' }],
  },
  {
    id: 'scavenger',
    name: '拾荒者',
    tier: 'C',
    stats: { hp: 500, attack: 0, defense: 0, handLimit: 7, healPerTurn: 0 },
    passives: [
      { name: '拾荒', description: '获得其他玩家弃掉的所有牌', type: 'trigger', trigger: 'on_steal' },
      { name: '补给', description: '手牌未满多摸一张', type: 'trigger', trigger: 'on_turn_start' },
    ],
  },
  {
    id: 'archer',
    name: '弓箭手',
    tier: 'C',
    stats: { hp: 600, attack: 0, defense: 0, handLimit: 7, healPerTurn: 0 },
    passives: [
      { name: '强弓', description: '弃K攻+100（武器）', type: 'card_effect', trigger: 'on_play' },
    ],
  },
  {
    id: 'blacksmith',
    name: '铁匠',
    tier: 'C',
    stats: { hp: 500, attack: 0, defense: 0, handLimit: 7, healPerTurn: 0 },
    passives: [
      { name: '锤子', description: '携带锤子攻+80', type: 'stat_boost' },
      { name: '破坏大师', description: '用Q破坏别人武器', type: 'card_effect', trigger: 'on_play' },
    ],
  },
  {
    id: 'crossbowman',
    name: '劲弩手',
    tier: 'C',
    stats: { hp: 500, attack: 50, defense: 0, handLimit: 7, healPerTurn: 0 },
    passives: [
      { name: '有效射程', description: '攻击距离2以内的敌人攻+50', type: 'card_effect' },
    ],
  },
  {
    id: 'crusader',
    name: '十字军',
    tier: 'C',
    stats: { hp: 500, attack: 0, defense: 0, handLimit: 7, healPerTurn: 0 },
    passives: [
      { name: '武器大师', description: '可装备两把武器', type: 'card_effect' },
      { name: '装备精良', description: '弃6攻、防+50（武器）', type: 'card_effect', trigger: 'on_play' },
    ],
  },
  {
    id: 'warrior',
    name: '好战武士',
    tier: 'C',
    stats: { hp: 650, attack: 0, defense: 0, handLimit: 6, healPerTurn: 0 },
    passives: [
      { name: '战斗之心', description: '手牌超出手牌上限时每张牌攻+40（本回合）', type: 'card_effect' },
    ],
  },
  {
    id: 'cloth-mage',
    name: '布衣法师',
    tier: 'C',
    stats: { hp: 500, attack: 0, defense: 0, handLimit: 7, healPerTurn: 0 },
    passives: [
      { name: '攻防转换', description: '攻击牌攻60 防御牌防80', type: 'card_effect' },
    ],
  },
  {
    id: 'follower',
    name: '信徒',
    tier: 'C',
    stats: { hp: 500, attack: 0, defense: 0, handLimit: 7, healPerTurn: 0 },
    passives: [
      { name: '死亡契约', description: '濒死前摸3张牌 濒死时可用10回血', type: 'trigger', trigger: 'on_dying' },
    ],
  },
  {
    id: 'pope',
    name: '教皇',
    tier: 'C',
    stats: { hp: 500, attack: 0, defense: 0, handLimit: 7, healPerTurn: 0 },
    passives: [
      { name: '信仰之力', description: '初始手牌7张', type: 'stat_boost' },
    ],
  },
  {
    id: 'assassin',
    name: '刺客',
    tier: 'C',
    stats: { hp: 400, attack: 0, defense: 0, handLimit: 7, healPerTurn: 0 },
    passives: [
      { name: '绝境爆发', description: '每回合第一张9视为180攻击', type: 'card_effect' },
    ],
  },
  {
    id: 'sentry',
    name: '哨兵',
    tier: 'C',
    stats: { hp: 500, attack: 0, defense: 50, handLimit: 7, healPerTurn: 0 },
    passives: [
      { name: '突袭', description: '敌人无牌时攻+100', type: 'card_effect' },
      { name: '保留', description: '手牌数永远不小于2', type: 'card_effect' },
    ],
  },
  // === 新角色 ===
  {
    id: 'farmer',
    name: '农民',
    tier: 'C',
    stats: { hp: 500, attack: 0, defense: 0, handLimit: 7, healPerTurn: 0 },
    passives: [
      { name: '播种', description: '每回合可亮一张牌（冷却1回合）', type: 'card_effect' },
      { name: '收获', description: '该牌下回合可当5', type: 'card_effect' },
    ],
  },
  {
    id: 'hunter',
    name: '猎人',
    tier: 'C',
    stats: { hp: 500, attack: 0, defense: 0, handLimit: 7, healPerTurn: 0 },
    passives: [
      { name: '连击', description: '用K攻击可摸一张', type: 'card_effect' },
      { name: '杀戮本能', description: '击杀任意目标攻+50，上限150', type: 'card_effect' },
    ],
  },
  {
    id: 'ironman',
    name: '铁人',
    tier: 'C',
    stats: { hp: 500, attack: 0, defense: 0, handLimit: 7, healPerTurn: 50 },
    passives: [
      { name: '精神免疫', description: '免疫"王"', type: 'card_effect' },
      { name: '机械', description: '无法用10回血', type: 'card_effect' },
    ],
  },
  {
    id: 'inventor',
    name: '发明家',
    tier: 'C',
    stats: { hp: 500, attack: 0, defense: 0, handLimit: 7, healPerTurn: 0 },
    passives: [
      { name: '卡牌改造', description: '每回合可将一张牌点数+1使用（1只能+1、JQK、王无效）', type: 'card_effect' },
    ],
  },
  {
    id: 'taoist',
    name: '道士',
    tier: 'C',
    stats: { hp: 500, attack: 0, defense: 0, handLimit: 7, healPerTurn: 0 },
    passives: [
      { name: '姿态转换', description: '上回合没攻击防+60', type: 'card_effect' },
      { name: '借力打力', description: '被攻击后攻+60（持续一回合）', type: 'card_effect' },
    ],
  },
  {
    id: 'imp',
    name: '小鬼',
    tier: 'C',
    stats: { hp: 550, attack: 0, defense: 50, handLimit: 7, healPerTurn: 0 },
    passives: [
      { name: '收尸', description: '可获得死亡玩家的所有手牌', type: 'trigger', trigger: 'on_dying' },
    ],
  },
  {
    id: 'ghost',
    name: '幽灵',
    tier: 'C',
    stats: { hp: 400, attack: 0, defense: 0, handLimit: 7, healPerTurn: 0, damageReduction: 25 },
    passives: [
      { name: '虚无之体', description: '减伤25%', type: 'card_effect' },
    ],
  },
  {
    id: 'imp-demon',
    name: '小恶魔',
    tier: 'C',
    stats: { hp: 500, attack: 0, defense: 0, handLimit: 7, healPerTurn: 0 },
    passives: [
      { name: '攻击强化', description: '7当K', type: 'card_effect' },
      { name: '强攻', description: '攻击时用弃一张牌抵消敌方一张防御牌', type: 'card_effect' },
    ],
  },
  {
    id: 'demon-soldier',
    name: '魔兵',
    tier: 'C',
    stats: { hp: 500, attack: 0, defense: 0, handLimit: 7, healPerTurn: 0 },
    passives: [
      { name: '魔之力', description: '使自己本回合攻击+120，冷却2回合', type: 'card_effect' },
    ],
  },
  {
    id: 'jelly',
    name: '果冻',
    tier: 'C',
    stats: { hp: 500, attack: 0, defense: 0, handLimit: 7, healPerTurn: 0 },
    passives: [
      { name: '分裂', description: '主动-120血，摸两张', type: 'card_effect' },
    ],
  },
  {
    id: 'treant',
    name: '树妖',
    tier: 'C',
    stats: { hp: 500, attack: 0, defense: 50, handLimit: 7, healPerTurn: 0 },
    passives: [
      { name: '防御提升', description: '防御牌2视为4', type: 'card_effect' },
      { name: '生生不息', description: '任意牌补血50', type: 'card_effect' },
    ],
  },
  {
    id: 'skeleton',
    name: '骷髅',
    tier: 'C',
    stats: { hp: 500, attack: 0, defense: 50, handLimit: 7, healPerTurn: 0 },
    passives: [
      { name: '破釜沉舟', description: '弃王后攻+100（永久）', type: 'card_effect' },
    ],
  },
  {
    id: 'goblin',
    name: '哥布林',
    tier: 'C',
    stats: { hp: 500, attack: 0, defense: 0, handLimit: 8, healPerTurn: 0 },
    passives: [
      { name: '猛攻', description: '用王攻击摸两张', type: 'card_effect' },
      { name: '仓库1', description: '手牌上限+1', type: 'stat_boost' },
    ],
  },
  {
    id: 'viper',
    name: '毒蛇',
    tier: 'C',
    stats: { hp: 500, attack: 0, defense: 0, handLimit: 7, healPerTurn: 0 },
    passives: [
      { name: '致命一击', description: '任意五张牌攻300', type: 'card_effect' },
    ],
  },
  {
    id: 'leopard',
    name: '豹人',
    tier: 'C',
    stats: { hp: 500, attack: 50, defense: 0, handLimit: 7, healPerTurn: 0 },
    passives: [
      { name: '洗牌', description: '每回合可弃1张牌，摸1张牌（1次）', type: 'card_effect' },
    ],
  },
  {
    id: 'barbarian',
    name: '野蛮人',
    tier: 'C',
    stats: { hp: 500, attack: 0, defense: 0, handLimit: 7, healPerTurn: 25 },
    passives: [
      { name: '嗜血', description: '每次使敌人受伤回血50', type: 'card_effect' },
    ],
  },
  {
    id: 'tiger',
    name: '虎人',
    tier: 'C',
    stats: { hp: 600, attack: 75, defense: 0, handLimit: 7, healPerTurn: 0 },
    passives: [
      { name: '攻击姿态', description: '防御牌上限4', type: 'card_effect' },
    ],
  },
  {
    id: 'bat',
    name: '蝙蝠',
    tier: 'C',
    stats: { hp: 500, attack: 0, defense: 0, handLimit: 7, healPerTurn: 0 },
    passives: [
      { name: '反击', description: '被攻击后反击80', type: 'card_effect' },
    ],
  },
  {
    id: 'werewolf',
    name: '狼人',
    tier: 'C',
    stats: { hp: 650, attack: 0, defense: 0, handLimit: 7, healPerTurn: 0 },
    passives: [
      { name: '月圆', description: '每三回合攻+100（持续两回合）', type: 'card_effect' },
    ],
  },
  {
    id: 'wraith',
    name: '幽魂',
    tier: 'C',
    stats: { hp: 500, attack: 0, defense: 0, handLimit: 7, healPerTurn: 0 },
    passives: [
      { name: '同生共死', description: '自己和敌人的王攻击时无视防御', type: 'card_effect' },
    ],
  },
  {
    id: 'dragonling',
    name: '幼龙',
    tier: 'C',
    stats: { hp: 600, attack: 0, defense: 0, handLimit: 7, healPerTurn: 0 },
    passives: [
      { name: '血脉强化', description: '弃任意牌攻、防+25 上限100', type: 'card_effect' },
    ],
  },
]

export function getCharacterById(id: string): Character | undefined {
  return CHARACTERS.find(c => c.id === id)
}

export function getCharactersByTier(tier: CharacterTier): Character[] {
  return CHARACTERS.filter(c => c.tier === tier)
}
