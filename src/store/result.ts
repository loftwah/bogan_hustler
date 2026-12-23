import type { PlayerState } from './playerSlice'
import { count, categories, shop } from './progression'
import { itemData, productId, type DrugMarket } from './marketSlice'

export function tally(p: PlayerState, prices: Record<string, DrugMarket>) {
  const marks = new Map(
    Object.entries(prices).map(([key, q]) => [productId(key), q.price])
  )
  const stock = p.inventory.reduce(
    (sum, i) =>
      sum +
      i.quantity * (marks.get(i.name) ?? itemData[i.name]?.basePrice ?? 0),
    0
  )
  const assets = categories.flatMap(k =>
    shop[k].slice(0, Math.max(0, count(p, k))).map(row => row[1])
  )
  const resale = Math.floor(assets.reduce((sum, n) => sum + n, 0) / 2)
  return {
    stock,
    gear: assets.length,
    resale,
    worth: Math.round((p.cash + stock + resale - p.debt) * 100) / 100,
    settled: Object.values(p.mates ?? {}).filter(m => m === 'settled').length,
  }
}
