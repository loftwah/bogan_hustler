import reduce, {
  initialState,
  buyDrug,
  sellDrug,
  purchase,
  takeLoan,
  payLoan,
  travel,
  adjustStatsFromEvent,
} from '../src/store/playerSlice'
import { direct, fresh } from '../src/store/director'
import {
  enhancedEvents,
  type EventOutcome,
  type EventChoiceOutcome,
} from '../src/store/eventSlice'
import {
  arrivalQuotes,
  getLocationType,
  itemData,
  locationTypes,
} from '../src/store/marketSlice'
import { rank, nextAsset, type Category } from '../src/store/progression'
import { tally } from '../src/store/result'

const policies = ['random', 'margin', 'risk', 'quiet', 'borrow'] as const
type Policy = (typeof policies)[number]
function run(policy: Policy, seed: number, hour: number) {
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const randomTrader = policy === 'random',
    risk = policy === 'risk',
    calm = policy === 'quiet',
    loan = policy === 'borrow'
  let p = initialState,
    history = fresh
  const places = [
    'Redfern',
    'Melbourne CBD',
    'Richmond',
    'Kings Cross',
    'Sydney CBD',
    'Byron Bay',
  ]
  const events: Record<string, number> = {},
    danger: Record<string, number> = {},
    exposure: Record<string, number> = {}
  const m = {
    cash: 0,
    worth: 0,
    tier: 0,
    day: 0,
    insolvent: 0,
    stranded: 0,
    borrowed: 0,
    peakDebt: 0,
    spiral: 0,
    margin: 0,
    opportunities: 0,
    loaded: 0,
    carryingDays: 0,
    fullDays: 0,
    firstGear: 0,
    firstPromotion: 0,
    secondPromotion: 0,
    thirdPromotion: 0,
    fourthPromotion: 0,
    topDay: 0,
    major: 0,
    fights: 0,
    wins: 0,
    losses: 0,
    escaped: 0,
    escapeAttempts: 0,
    festivals: 0,
    failedSales: 0,
    heat: 0,
    gear: 0,
  }
  let prices = Object.fromEntries(
    locationTypes[getLocationType(p.location)].drugs.map(id => [
      id,
      { price: itemData[id].basePrice, supply: 50, demand: 50 },
    ])
  )
  if (loan || risk) {
    m.borrowed = loan ? 4500 : 1400
    p = reduce(p, takeLoan(m.borrowed))
  }
  while (p.currentDay <= p.maxDays) {
    const day = p.currentDay
    for (const item of p.inventory) {
      const price = prices[item.name]?.price
      if (!price) continue
      const margin = price - (item.averageCost ?? price)
      if (margin > 0) m.opportunities++
      if (day === 30 || margin > 0 || (randomTrader && random() < 0.6)) {
        const before = p.cash
        p = reduce(
          p,
          sellDrug({ drug: item.name, quantity: item.quantity, price })
        )
        if (p.cash === before) m.failedSales++
        else m.margin += margin * item.quantity
      }
    }
    if (p.debt > 0 && p.cash > p.debt + 300 && day >= (loan ? 9 : 3))
      p = reduce(p, payLoan(p.debt))
    if (day < 27 && !randomTrader) {
      const priorities: Category[] = calm
        ? ['transport', 'contacts', 'storage']
        : risk
          ? ['storage', 'contacts', 'transport']
          : ['contacts', 'storage', 'transport']
      for (const k of priorities) {
        const item = nextAsset(p, k)
        if (!item || p.cash < item[1] + (calm ? 1400 : 750)) continue
        const before = p
        p = reduce(p, purchase(k))
        if (before !== p) {
          m.firstGear ||= day
          break
        }
      }
    }
    const owned = p.inventory.reduce((n, i) => n + i.quantity, 0)
    const room = p.inventorySpace - owned
    if (day < 30 && room > 0) {
      const options = Object.keys(prices)
        .filter(
          k =>
            prices[k].price <= p.cash &&
            (randomTrader ||
              risk ||
              prices[k].price <= itemData[k].basePrice * (calm ? 1.1 : 1.3))
        )
        .sort((a, b) => prices[b].price - prices[a].price)
      const id = randomTrader
        ? options[Math.floor(random() * options.length)]
        : options[0]
      if (id) {
        const price = prices[id].price
        const qty = Math.min(
          room,
          Math.floor(p.cash / price),
          calm ? 4 : randomTrader ? Math.ceil(random() * room) : room
        )
        if (qty > 0) p = reduce(p, buyDrug({ drug: id, quantity: qty, price }))
      }
    }
    const load =
      p.inventory.reduce((n, i) => n + i.quantity, 0) / p.inventorySpace
    m.loaded += load / p.maxDays
    if (load === 1) m.fullDays++
    if (load > 0) m.carryingDays++
    const previous = p.location
    const route = places.filter(x => x !== previous)
    const location = randomTrader
      ? route[Math.floor(random() * route.length)]
      : places[(day - 1) % places.length]
    p = reduce(p, travel(location))
    m.peakDebt = Math.max(m.peakDebt, p.debt)
    if (p.debt > m.borrowed * 1.5) m.spiral = 1
    const arrival = arrivalQuotes(
      { ...p, adultMode: true, prevLocation: previous },
      random,
      hour
    )
    prices = arrival.quotes
    if (arrival.tipResult === 'festival') m.festivals++
    if (p.currentDay > p.maxDays) break
    const tier = rank(p).index
    if (tier > 0) m.firstPromotion ||= p.currentDay
    if (tier >= 2) m.secondPromotion ||= p.currentDay
    if (tier >= 3) m.thirdPromotion ||= p.currentDay
    if (tier >= 4) m.fourthPromotion ||= p.currentDay
    if (tier === 5) m.topDay ||= p.currentDay
    const band = tier + '/' + ((p.heat ?? 0) >= 50 ? 'hot' : 'cool')
    exposure[band] = (exposure[band] ?? 0) + 1
    const trip = direct(
      p,
      history,
      enhancedEvents,
      locationTypes[getLocationType(location)].policeRisk,
      random
    )
    history = trip.history
    const family = trip.event ? history.last! : 'quiet'
    events[family] = (events[family] ?? 0) + 1
    if (family === 'Threat') danger[band] = (danger[band] ?? 0) + 1
    if (!trip.event) continue
    if (family === 'Progression' || trip.event.id.startsWith('return-'))
      m.major++
    const choices = trip.event.choices.filter(
      c =>
        !(
          'requireLocation' in c.outcome &&
          c.outcome.requireLocation?.blacklist.includes(location)
        )
    )
    if (!choices.length) throw Error('No legal response')
    const choice = randomTrader
      ? choices[Math.floor(random() * choices.length)]
      : risk
        ? (choices.find(c => 'triggerMinigame' in c.outcome) ?? choices[0])
        : calm
          ? choices.at(-1)!
          : choices[0]
    const c = choice.outcome as EventOutcome & EventChoiceOutcome
    if (c.triggerMinigame) {
      m.fights++
      if (random() < 0.5) m.wins++
      else m.losses++
      continue
    }
    const effect =
      c.successChance !== undefined
        ? random() < c.successChance
          ? c.success
          : c.failure
        : (c.baseEffects ?? c)
    if (choice.text.includes('Run Away')) {
      m.escapeAttempts++
      if (effect === c.success) m.escaped++
    }
    if (effect) p = reduce(p, adjustStatsFromEvent(effect))
  }
  const end = tally(p, prices)
  return {
    stats: {
      ...m,
      cash: p.cash,
      worth: end.worth,
      day: p.currentDay - 1,
      heat: p.heat ?? 0,
      tier: rank(p).index,
      gear: end.gear,
      insolvent: Number(end.worth < 0),
      stranded: Number(!p.cash && !end.stock),
    },
    events,
    danger,
    exposure,
  }
}
function report(policy: Policy, n: number, seed: number, hour: number) {
  const rows = Array.from({ length: n }, (_, i) => run(policy, seed + i, hour))
  const distributions = Object.fromEntries(
    Object.keys(rows[0].stats).map(key => {
      const vals = rows
        .map(r => r.stats[key as keyof typeof r.stats])
        .sort((a, b) => a - b)
      return [
        key,
        [
          vals[0],
          vals[Math.floor(n * 0.1)],
          vals[Math.floor(n * 0.5)],
          vals[Math.floor(n * 0.9)],
          vals[n - 1],
          vals.reduce((a, b) => a + b, 0) / n,
        ].map(v => Number(v.toFixed(3))),
      ]
    })
  )
  function totals(k: 'events' | 'danger' | 'exposure') {
    const sums: Record<string, number> = {}
    for (const row of rows)
      for (const [name, count] of Object.entries(row[k]))
        sums[name] = (sums[name] ?? 0) + count
    return sums
  }
  return {
    policy,
    distributions,
    events: totals('events'),
    danger: totals('danger'),
    exposure: totals('exposure'),
    finalTiers: [0, 1, 2, 3, 4, 5].map(
      i => rows.filter(r => r.stats.tier === i).length
    ),
  }
}
const [n = 100, seed = 1, hour = 12] = process.argv.slice(2).map(Number)
if (
  !Number.isSafeInteger(n) ||
  n < 1 ||
  n > 10000 ||
  !Number.isSafeInteger(seed) ||
  !Number.isInteger(hour) ||
  hour < 0 ||
  hour > 23
)
  throw Error('Use 1–10000 runs, an integer seed and a clock hour 0–23')
console.log(
  JSON.stringify(
    {
      n,
      seed,
      hour,
      columns: ['min', 'p10', 'median', 'p90', 'max', 'mean'],
      reports: policies.map(p => report(p, n, seed, hour)),
    },
    null,
    2
  )
)
