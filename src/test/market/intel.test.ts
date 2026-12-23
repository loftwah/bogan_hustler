import { expect, it } from 'vitest'
import { intel, relativePrice, nextStop } from '../../utils/marketIntel'
import reduce, { buyDrug, sellDrug } from '../../store/playerSlice'
import { productId, productLabel } from '../../store/marketSlice'

it('unlocks one comparison at each contact upgrade', () => {
  expect([0, 14, 15, 29, 30, 44, 45, 100].map(p => intel(p).title)).toEqual([
    'Spot prices',
    'Spot prices',
    'Price guide',
    'Price guide',
    'Market depth',
    'Market depth',
    'Local tips',
    'Local tips',
  ])
  expect(relativePrice(80, 100)).toBe('↓ 20% below base')
  expect(relativePrice(110, 100)).toBe('↑ 10% above base')
  expect(relativePrice(100, 100)).toBe('At base price')
})

it('settles a tunable tip on travel without leaking the outcome first', () => {
  const hits = (chance: number) =>
    Array.from({ length: 1000 }, (_, i) =>
      nextStop(45, (i + 0.5) / 1000, chance)
    ).filter(x => x === 'festival').length
  expect(nextStop(44, 0)).toBeNull()
  expect(nextStop(45, 0.7)).toBe('quiet')
  expect(nextStop(45, 0.699)).toBe('festival')
  expect([hits(30), hits(70)]).toEqual([300, 700])
})

it('carries weighted cost across modes and partial sales', () => {
  const drug = productId('Energy Drinks')
  expect(productLabel(drug, false)).toBe('Energy Drinks')
  const first = reduce(undefined, buyDrug({ drug, quantity: 2, price: 100 }))
  const second = reduce(first, buyDrug({ drug, quantity: 1, price: 160 }))
  expect(second.inventory[0].averageCost).toBe(120)
  const third = reduce(second, sellDrug({ drug, quantity: 2, price: 140 }))
  expect(third.inventory[0]).toMatchObject({ quantity: 1, averageCost: 120 })
  for (const quantity of [NaN, Infinity, 0.5, -1]) {
    expect(reduce(third, sellDrug({ drug, quantity, price: 1 }))).toBe(third)
    expect(reduce(third, buyDrug({ drug, quantity, price: 1 }))).toBe(third)
  }
})
