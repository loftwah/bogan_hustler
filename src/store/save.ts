import type { RootState } from './store'
import { initialState, type PlayerState } from './playerSlice'
import market, { itemData, productId, type DrugMarket } from './marketSlice'
import { enhancedEvents } from './eventSlice'
import { candidates, fresh, type History } from './director'

import { readMates } from './mates'

export const key = 'boganHustler'
export function encode(s: RootState) {
  const { player: p, events: e, market: m } = s
  return JSON.stringify({
    ...p,
    version: 2,
    testTier: undefined,
    history: e.history,
    active: e.activeEvent?.id,
    quotes: m.prices[p.location],
    tipResult: m.tipResult,
  })
}

function between(n: number, min: number, max: number) {
  return Number.isSafeInteger(n) && n >= min && n <= max
}
export function decode(raw: string): RootState {
  const v = JSON.parse(raw)
  const m = market(undefined, { type: 'init' })
  if (
    !v ||
    (v.version !== undefined && v.version !== 2) ||
    typeof v.location !== 'string' ||
    !Object.prototype.hasOwnProperty.call(m.prices, v.location) ||
    !between(v.currentDay, 1, 31) ||
    !between(v.inventorySpace, 10, 1000000) ||
    !between(v.reputation, -100, 100) ||
    !between(v.marketIntel, 0, 100) ||
    !between(v.policeEvasion, 0, 100) ||
    !between(v.heat ?? 0, 0, 100) ||
    !between(v.wheels ?? 0, 0, 5) ||
    !Number.isFinite(v.cash) ||
    !Number.isFinite(v.debt) ||
    v.debt < 0 ||
    typeof v.adultMode !== 'boolean' ||
    !Array.isArray(v.inventory)
  )
    throw Error('Invalid run')
  const p: PlayerState = {
    ...initialState,
    mates: readMates(v.mates),
    cash: v.cash,
    debt: v.debt,
    adultMode: v.adultMode,
    currentDay: v.currentDay,
    location: v.location,
    reputation: v.reputation,
    marketIntel: v.marketIntel,
    inventorySpace: v.inventorySpace,
    policeEvasion: v.policeEvasion,
    wheels: v.wheels ?? Math.floor(v.policeEvasion / 20),
    heat: v.heat ?? 0,
    heatReason: typeof v.heatReason === 'string' ? v.heatReason : undefined,
    credReason: typeof v.credReason === 'string' ? v.credReason : undefined,
    inventory: v.inventory.map((x: PlayerState['inventory'][number]) => {
      if (typeof x.name !== 'string') throw Error('Invalid stock name')
      const name = productId(x.name)
      if (
        !Object.prototype.hasOwnProperty.call(itemData, name) ||
        !between(x.quantity, 1, v.inventorySpace) ||
        (x.averageCost !== undefined &&
          (!Number.isFinite(x.averageCost) || x.averageCost <= 0))
      )
        throw Error('Invalid stock')
      return { name, quantity: x.quantity, averageCost: x.averageCost }
    }),
  }
  if (p.inventory.reduce((sum, x) => sum + x.quantity, 0) > p.inventorySpace)
    throw Error('Over capacity')
  const quotes: Record<string, DrugMarket> = v.quotes ?? m.prices[p.location]
  for (const [name, q] of Object.entries(quotes)) {
    if (
      !Object.prototype.hasOwnProperty.call(itemData, productId(name)) ||
      !between(q.price, 1, 1000000) ||
      !Number.isFinite(q.supply) ||
      !Number.isFinite(q.demand)
    )
      throw Error('Invalid quote')
  }
  const history: History = v.history ?? fresh
  if (
    !between(history.quiet, 0, 31) ||
    !between(history.tier, 0, 5) ||
    (history.last !== undefined &&
      ![
        'Opportunity',
        'Market',
        'Threat',
        'Progression',
        'Bullshit',
        'Character',
      ].includes(history.last)) ||
    !history.days ||
    !Object.values(history.days).every(day => between(day, 1, 31))
  )
    throw Error('Invalid history')
  const event = v.active
    ? candidates(p, history, enhancedEvents, 0).find(
        x =>
          x.event.id === v.active && (!x.event.conditions.mature || p.adultMode)
      )?.event
    : null
  if (v.active && !event) throw Error('Unrecognised event')
  return {
    player: p,
    market: {
      ...m,
      prices: { ...m.prices, [p.location]: quotes },
      tipResult:
        v.tipResult === 'festival' || v.tipResult === 'quiet'
          ? v.tipResult
          : null,
    },
    events: {
      history,
      activeEvent: event
        ? {
            ...event,
            description: event.description.replace('%location%', p.location),
          }
        : null,
    },
  }
}
