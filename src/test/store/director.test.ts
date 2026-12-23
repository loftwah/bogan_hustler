import { expect, it } from 'vitest'
import reduce, {
  adjustStatsFromEvent,
  buyDrug,
  initialState,
  purchase,
  travel,
} from '../../store/playerSlice'
import { enhancedEvents } from '../../store/eventSlice'
import { direct, fresh, candidates } from '../../store/director'
import { rank, thresholds } from '../../store/progression'
import { decode, encode } from '../../store/save'
import { createGameStore } from '../../store/store'

it('crosses every earned boundary and excludes borrowed cash', () => {
  thresholds.forEach((n, i) => {
    const points = (x: number) => ({
      ...initialState,
      reputation: x * 3,
      currentDay: 1,
    })
    const state = (x: number) =>
      x <= 30 ? points(x) : { ...points(x - 20), currentDay: 21 }
    expect(rank(state(n)).index).toBe(i)
    if (i) expect(rank(state(n - 1)).index).toBe(i - 1)
  })
  expect(rank({ ...initialState, cash: 21000, debt: 20000 }).index).toBe(0)
})

it('locks upgrades by rank, cools Heat with transport and changes choices', () => {
  const p = { ...initialState, cash: 8500, debt: 7500, heat: 95 }
  const van = reduce(p, purchase('transport'))
  expect(reduce(van, purchase('transport'))).toBe(van)
  const turn = reduce(van, travel('Redfern'))
  expect(turn.heat).toBe(88)
  const options = (player: typeof initialState) =>
    candidates(player, fresh, [], 0).find(x => x.event.id === 'shift')!.event
      .choices.length
  expect(options(turn)).toBe(options(p) + 1)
  expect(reduce({ ...turn, currentDay: 8 }, purchase('transport')).wheels).toBe(
    2
  )
  const bulk = reduce(p, buyDrug({ drug: 'Ice', quantity: 10, price: 50 }))
  expect(bulk.heat).toBe(100)
  expect(
    reduce(bulk, adjustStatsFromEvent({ heat: -150, reputation: 8 }))
  ).toMatchObject({ heat: 0, reputation: 8 })
})

it('tracks a cooldown even across a different family, and protects quiet streaks', () => {
  const rows = candidates(
    { ...initialState, currentDay: 3 },
    { ...fresh, last: 'Threat', days: { shift: 2 } },
    enhancedEvents,
    0.4
  )
  expect(rows.find(x => x.event.id === 'shift')?.blocked).toBe('cooldown')
  expect(rows.find(x => x.event.id === 'police_raid')?.blocked).toBe(
    'last family'
  )
  expect(
    candidates(initialState, fresh, enhancedEvents, 0.4).find(
      x => x.event.id === 'chopper_shakedown'
    )?.blocked
  ).toBe('location')
  expect(
    direct(
      initialState,
      { ...fresh, quiet: 3 },
      enhancedEvents,
      0.4,
      () => 0.99
    ).event
  ).toBeTruthy()
})

it('compares 500 seeded routes per band, excluding repeats and long droughts', () => {
  const reports = []
  for (const tier of [0, 2, 5]) {
    for (const heat of [0, 90]) {
      let seed = 101
      const random = () =>
        (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
      const counts: Record<string, number> = {}
      let repeats = 0,
        maxQuiet = 0
      for (let run = 0; run < 500; run++) {
        let h = fresh
        for (let day = 2; day <= 30; day++) {
          const p = {
            ...initialState,
            testTier: tier,
            heat,
            currentDay: day,
            reputation: tier * 7,
          }
          const r = direct(p, h, enhancedEvents, 0.4, random)
          if (r.event && r.history.last === h.last) repeats++
          h = r.history
          const k = r.event ? h.last! : 'Quiet'
          counts[k] = (counts[k] ?? 0) + 1
          maxQuiet = Math.max(maxQuiet, h.quiet)
        }
      }
      expect(repeats).toBe(0)
      expect(maxQuiet).toBeLessThanOrEqual(3)
      reports.push({ tier, heat, ...counts, threats: counts.Threat ?? 0 })
    }
  }
  for (let i = 0; i < 6; i += 2)
    expect(reports[i + 1].threats).toBeGreaterThan(reports[i].threats)
  expect(reports[4].threats).toBeGreaterThan(reports[0].threats)
  console.log('TRIPS', JSON.stringify(reports))
})

it('restores gear, quote and history, upgrades legacy stats and rejects corrupt saves', () => {
  const state = createGameStore().getState()
  const p = {
    ...initialState,
    inventorySpace: 20,
    marketIntel: 45,
    reputation: 12,
    policeEvasion: 40,
  }
  const legacy = { ...p, wheels: undefined }
  expect(decode(JSON.stringify(legacy)).player).toMatchObject({
    ...p,
    wheels: 2,
  })
  const saved = encode({
    ...state,
    player: { ...p, wheels: 2, heat: 77 },
    events: { activeEvent: null, history: { ...fresh, quiet: 2 } },
  })
  const roundtrip = decode(saved)
  expect(roundtrip.player).toMatchObject({
    marketIntel: 45,
    wheels: 2,
    heat: 77,
    reputation: 12,
  })
  expect(roundtrip.market.prices[p.location]).toEqual(
    state.market.prices[p.location]
  )
  expect(roundtrip.events.history?.quiet).toBe(2)
  expect(() => decode(JSON.stringify({ ...p, version: 9 }))).toThrow()
  expect(() =>
    decode(JSON.stringify({ ...p, inventory: [{ name: 'Ice', quantity: -2 }] }))
  ).toThrow()
})
