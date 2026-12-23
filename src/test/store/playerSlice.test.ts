import { expect, it } from 'vitest'
import reduce, {
  adjustStatsFromEvent,
  buyDrug,
  payLoan,
  sellDrug,
  takeLoan,
  travel,
  upgradeInventory,
  upgradeMarketIntel,
  upgradePoliceEvasion,
} from '../../store/playerSlice'

const start = reduce(undefined, { type: 'init' })
const drug = 'Fixture'
const buy = (quantity: number, price = 100) =>
  buyDrug({ drug, quantity, price })
const sell = (quantity: number) => sellDrug({ drug, quantity, price: 150 })
const stocked = { ...start, inventory: [{ name: drug, quantity: 5 }] }

it('settles whole units once per accepted command', () => {
  expect(reduce(start, buy(2))).toMatchObject({
    cash: 800,
    inventory: [{ name: drug, quantity: 2 }],
  })
  expect(reduce(stocked, sell(2))).toMatchObject({
    cash: 1300,
    inventory: [{ name: drug, quantity: 3 }],
  })
  const empty = reduce(stocked, sell(5))
  expect(empty).toMatchObject({ cash: 1750, inventory: [] })
  expect(reduce(empty, sell(5))).toBe(empty)
})

it.each([buy(20), buy(1, 1001), buy(11, 1), buy(0), buy(1, -1)])(
  'rejects an invalid or unaffordable order %# without changing state',
  action => expect(reduce(start, action)).toBe(start)
)

it('conserves cash plus stock at a fixed quote across every four-command sequence', () => {
  const actions = [buy(1), buy(5), sellDrug({ drug, quantity: 1, price: 100 })]
  for (let path = 0; path < 81; path++) {
    let state = start
    for (let step = 0; step < 4; step++) {
      state = reduce(state, actions[Math.floor(path / 3 ** step) % 3])
      const units = state.inventory[0]?.quantity ?? 0
      expect(state.inventory.length).toBeLessThanOrEqual(1)
      expect(units).toBeGreaterThanOrEqual(0)
      expect(units).toBeLessThanOrEqual(state.inventorySpace)
      expect(state.cash).toBeGreaterThanOrEqual(0)
      expect(state.cash + units * 100).toBe(1000)
    }
  }
})

it('charges interest once per trip and caps repayment at the outstanding debt', () => {
  const next = reduce(reduce(start, takeLoan(1000)), travel('Redfern'))
  expect(next).toMatchObject({ location: 'Redfern', currentDay: 2, debt: 1050 })
  const paid = reduce(next, payLoan(2000))
  expect(paid).toMatchObject({ debt: 0, cash: 950 })
  expect(reduce(paid, payLoan(2000))).toEqual(paid)
})

it('applies upgrade costs and caps event effects', () => {
  const rich = { ...start, cash: 2000 }
  const broke = { ...start, cash: 100 }
  expect(reduce(rich, upgradeInventory())).toMatchObject({
    cash: 1500,
    inventorySpace: 15,
  })
  expect(reduce(broke, upgradeInventory())).toBe(broke)
  expect(reduce(rich, upgradeMarketIntel())).toMatchObject({
    cash: 1250,
    marketIntel: 15,
  })
  expect(reduce(rich, upgradePoliceEvasion())).toMatchObject({
    cash: 1000,
    policeEvasion: 20,
  })
  expect(
    reduce({ ...rich, policeEvasion: 90 }, upgradePoliceEvasion()).policeEvasion
  ).toBe(100)
  const effects = { reputation: 10, policeEvasion: 5 }
  expect(reduce(start, adjustStatsFromEvent(effects))).toMatchObject(effects)
  expect(
    reduce(start, adjustStatsFromEvent({ reputation: 150 })).reputation
  ).toBe(100)
})

// Remove .fails when the command boundary rejects these invalid inputs.
it.fails('a negative sale must not create extra units', () => {
  expect(reduce(stocked, sell(-1))).toEqual(stocked)
})
it.fails('a negative repayment must not create cash and debt', () => {
  expect(reduce(start, payLoan(-1))).toEqual(start)
})
