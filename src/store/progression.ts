import type { PlayerState } from './playerSlice'

export const tiers = [
  'Bum-Bag Entrepreneur',
  'Local Plug',
  'Suburban Menace',
  'Area Operator',
  'Statewide Pest',
  'Bogan Baron',
]
export const thresholds = [0, 5, 13, 23, 35, 50]

export function rank(player: PlayerState) {
  const gear =
    (player.inventorySpace - 10) / 5 +
    Math.floor(player.marketIntel / 15) +
    (player.wheels ?? 0)
  const wealth = Math.min(
    10,
    Math.max(0, Math.floor((player.cash - player.debt - 1000) / 500))
  )
  const points = Math.max(
    0,
    Math.floor(
      player.currentDay -
        1 +
        gear * 1.5 +
        Math.max(0, player.reputation) / 3 +
        wealth -
        Math.min(
          Math.max(0, player.currentDay - 10),
          player.debt / 750 + Math.max(0, (player.heat ?? 0) - 45) / 7
        )
    )
  )
  const index =
    player.testTier ?? thresholds.filter(n => points >= n).length - 1
  return { index, name: tiers[index], points, next: thresholds[index + 1] }
}

export const shop = {
  storage: [
    ['Op shop bum bag', 500, 0, 'Carry 5 more.'],
    ['Milk crate', 850, 1, 'Carry 5 more. Pack up a stall for extra cash.'],
    ['Lock-up at the bowls club', 1400, 2, 'Carry 5 more.'],
    ['Auntie’s double garage', 2000, 3, 'Carry 5 more.'],
    ['Showgrounds shed', 3000, 4, 'Carry 5 more.'],
    ['Big Pineapple annex', 4200, 5, 'Carry 5 more.'],
  ],
  transport: [
    [
      'BMX with one peg',
      1000,
      0,
      'Lose 2 extra Heat per trip. Unlock the paper round.',
    ],
    ['Panel van', 1500, 1, 'Lose 4 extra Heat per trip. Watch for breakdowns.'],
    [
      'Retired pie truck',
      2200,
      2,
      'Lose 6 extra Heat per trip. Breakdowns can cost cash or Cred.',
    ],
    ['Courtesy bus', 3000, 3, 'Lose 8 extra Heat per trip.'],
    ['Double decker', 4000, 4, 'Lose 10 extra Heat per trip.'],
  ],
  contacts: [
    ['Dog-eared price guide', 750, 0, 'Compare quotes with base prices.'],
    ['Market radio', 750, 0, 'See local supply and demand.'],
    ['Kev’s festival pager', 750, 0, 'Hear a festival tip before each trip.'],
    ['Stallholder pass', 1200, 1, 'An extra 3% off the base multiplier.'],
    ['Committee lanyard', 1500, 2, 'A further 3% off.'],
    ['Show secretary’s phone', 2000, 3, 'A further 3% off.'],
    ['National pie hotline', 3000, 4, 'Complete the discount at 20%.'],
  ],
} as const
export type Category = keyof typeof shop
export const categories = Object.keys(shop) as Category[]
export function count(p: PlayerState, k: Category) {
  if (k === 'storage') return Math.floor((p.inventorySpace - 10) / 5)
  if (k === 'transport') return p.wheels ?? 0
  return Math.ceil(p.marketIntel / 15)
}
export function nextAsset(p: PlayerState, k: Category) {
  return shop[k][count(p, k)]
}

export function heatChange(p: PlayerState, delta: number, reason: string) {
  const before = p.heat ?? 0
  p.heat = Math.min(100, Math.max(0, before + delta))
  if (p.heat !== before)
    p.heatReason =
      reason +
      ' · ' +
      (p.heat > before ? '+' : '') +
      (p.heat - before) +
      ' Heat'
}
