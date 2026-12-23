import { expect, it } from 'vitest'
import reduce, {
  initialState,
  travel,
  takeLoan,
  payLoan,
  buyDrug,
  sellDrug,
  purchase,
} from '../../store/playerSlice'
import { arrivalQuotes, productLabel, itemData } from '../../store/marketSlice'
import { rank } from '../../store/progression'
import { tally } from '../../store/result'

const drug = Object.keys(itemData)[0]
const trip = { ...initialState, prevLocation: 'Melbourne CBD' }
const product = productLabel(drug, false)

it('keeps the till working when interest leaves cents in hand', () => {
  let p = reduce(initialState, takeLoan(1001))
  p = reduce(p, travel('Redfern'))
  expect(p.debt).toBeCloseTo(1051.05)
  p = reduce(p, payLoan(p.debt))
  expect(p.cash).toBeCloseTo(949.95)
  p = reduce(p, buyDrug({ drug, quantity: 1, price: 87 }))
  p = reduce(p, sellDrug({ drug, quantity: 1, price: 105 }))
  expect(p.cash).toBeCloseTo(967.95)
  expect(p.inventory).toEqual([])
})

it('caps travel, rewards festival arrivals and varies the same route with demand', () => {
  const regular = arrivalQuotes(trip, () => 0.5, 12, 'quiet')
  const festival = arrivalQuotes(trip, () => 0.5, 12, 'festival')
  expect(regular.inputs.travelPremium).toBe(0.46)
  expect(festival.quotes[product].price).toBe(
    Math.round(itemData[drug].basePrice * regular.inputs.multiplier * 1.25)
  )
  let i = 0
  const busy = arrivalQuotes(trip, () => (i++ % 2 ? 0.99 : 0), 12, 'quiet')
  expect(busy.quotes[product].price).toBeGreaterThan(
    regular.quotes[product].price
  )
})

it('gates bigger bags and marks the contents, gear and outstanding balance once', () => {
  const p = reduce(
    { ...initialState, cash: 2000, debt: 39 },
    purchase('storage')
  )
  expect(p.inventorySpace).toBe(15)
  expect(reduce(p, purchase('storage'))).toBe(p)
  const packed = reduce(p, buyDrug({ drug, quantity: 2, price: 35 }))
  const result = tally(packed, {
    [product]: { price: 65, supply: 50, demand: 50 },
  })
  expect(result).toMatchObject({
    stock: 130,
    gear: 1,
    resale: 250,
    worth: 1771,
  })
  expect(
    reduce({ ...p, currentDay: 7 }, purchase('storage')).inventorySpace
  ).toBe(20)
})

it('allows an early promotion but makes the last one sensitive to heat and debt', () => {
  const at = (currentDay: number) => ({ ...initialState, currentDay })
  expect(rank(at(5)).index).toBe(0)
  expect(rank(at(6)).index).toBe(1)
  expect(rank(at(31)).index).toBe(3)
  const rich = { ...at(31), cash: 12000, reputation: 30 }
  expect(rank(rich).index).toBe(5)
  expect(rank({ ...rich, debt: 1500 }).index).toBe(4)
  expect(rank({ ...rich, heat: 80 }).index).toBe(4)
})

it('resolves every explicit escape with an actual success or failure', async () => {
  const { enhancedEvents } = await import('../../store/eventSlice')
  const escapes = enhancedEvents.flatMap(e =>
    e.choices.filter(c => c.text.includes('Run Away'))
  )
  expect(escapes.length).toBeGreaterThan(0)
  for (const choice of escapes)
    expect(choice.outcome).toMatchObject({
      successChance: 0.7,
      success: expect.any(Object),
      failure: expect.any(Object),
    })
})
