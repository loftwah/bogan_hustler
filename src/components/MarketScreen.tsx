import { Street } from './Street'
import { useState } from 'react'
import { useDispatch, useSelector, useStore } from 'react-redux'
import { buyDrug, sellDrug } from '../store/playerSlice'
import type { RootState } from '../store/store'
import {
  adjustMarket,
  itemData,
  productId,
  productLabel,
} from '../store/marketSlice'
import { confidence, intel, relativePrice } from '../utils/marketIntel'
import { MarketGuide } from './MarketGuide'
const money = (amount: number) =>
  '$' + amount.toLocaleString('en-AU', { maximumFractionDigits: 2 })
const MarketScreen = () => {
  const dispatch = useDispatch()
  const store = useStore<RootState>()
  const {
    currentDay,
    cash,
    inventory,
    inventorySpace,
    marketIntel,
    location,
    adultMode,
  } = useSelector((s: RootState) => s.player)
  const { prices, tipResult } = useSelector((s: RootState) => s.market)
  const [heldOnly, setHeldOnly] = useState(false)
  const [receipt, setReceipt] = useState('')
  const [units, setUnits] = useState<Record<string, string>>({})
  const free =
    inventorySpace - inventory.reduce((sum, item) => sum + item.quantity, 0)
  const info = intel(marketIntel)
  const quotes = Object.entries(prices[location] ?? {})
  // The next affordable line is a quote to inspect, never an automatic order.
  const next =
    !heldOnly && free > 0
      ? quotes
          .filter(([, q]) => q.price > 0 && q.price <= cash)
          .sort(([, a], [, b]) => b.price - a.price)[0]
      : undefined
  const missing = inventory.filter(
    item => !quotes.some(([key]) => productId(key) === item.name)
  )
  return (
    <div className="mx-auto max-w-5xl space-y-3">
      <section
        className="rounded-xl bg-gradient-to-br from-teal-950 to-slate-950 p-2 border border-teal-700"
        aria-label="Market intel"
      >
        <div className="market-sign">
          <Street town={location} />
          <h2>{location} market</h2>
          <span className="text-sm text-teal-200 font-bold">
            {info.title} · {marketIntel}/100
          </span>
        </div>
        <div className="flex items-center gap-2 justify-between text-sm">
          <span>{free} free slots</span>
          <button
            className="rounded-md bg-teal-100 text-teal-950 px-3 font-bold"
            aria-pressed={heldOnly}
            onClick={() => setHeldOnly(!heldOnly)}
          >
            {heldOnly ? 'All quotes' : 'In my bag'} ·{' '}
            {heldOnly ? quotes.length : inventory.length}
          </button>
        </div>
        {info.tips ? (
          <div className="mt-3 border-l-2 border-amber-400 pl-3 text-sm">
            {tipResult && (
              <p>
                {tipResult === 'festival'
                  ? 'Festival confirmed. Local quotes include a 25% lift.'
                  : 'False alarm. The oval’s empty.'}
              </p>
            )}
            <strong className="text-amber-300">
              Next stop · {confidence}% chance
            </strong>
            <p>
              “Saw three food vans and a bloke in a foam prawn.” If the festival
              goes ahead, prices rise 25% on arrival.
            </p>
          </div>
        ) : currentDay === 1 && !marketIntel ? (
          <p className="text-sm text-teal-100">
            {inventory.length
              ? 'Pick a stop on the map. Each trip takes a day.'
              : 'Buy here. Travel by map. Sell for more.'}
          </p>
        ) : (
          <p className="text-sm text-text/80">
            Upgrade Intel for{' '}
            {info.depth
              ? 'festival tips'
              : info.guide
                ? 'supply and demand'
                : 'a comparison with base prices'}
            .
          </p>
        )}
        <p role="status" className="bill">
          {receipt}
        </p>
      </section>
      {missing.map(item => (
        <p key={item.name}>
          {productLabel(item.name, adultMode)} × {item.quantity} · No local
          quote
        </p>
      ))}
      {heldOnly && !inventory.length && (
        <p>Your bag is empty. Choose All quotes to shop.</p>
      )}
      <div className="market-board grid gap-3 md:grid-cols-2">
        {quotes.map(([key, { price, supply, demand }]) => {
          const id = productId(key)
          const name = productLabel(id, adultMode)
          const held = inventory.find(item => item.name === id)
          const owned = held?.quantity ?? 0
          if (heldOnly && !held) return null
          const avg = held?.averageCost
          const max = price > 0 ? Math.min(free, Math.floor(cash / price)) : 0
          const amount = Number(units[id] ?? '1')
          function order(buy: boolean, n: number, label: string) {
            const blocked =
              !Number.isSafeInteger(n) ||
              n < 1 ||
              price <= 0 ||
              n > (buy ? max : owned)
            return (
              <button
                type="button"
                className={`min-h-11 rounded-lg text-sm font-bold disabled:opacity-40 ${buy ? 'bg-teal-300 text-slate-950' : 'bg-amber-300 text-slate-950'}`}
                disabled={blocked}
                onClick={() => {
                  const before = store.getState()
                  if (
                    blocked ||
                    before.player.location !== location ||
                    before.market.prices[location][key]?.price !== price
                  )
                    return
                  dispatch(
                    (buy ? buyDrug : sellDrug)({ drug: id, quantity: n, price })
                  )
                  if (store.getState().player === before.player) return
                  dispatch(
                    adjustMarket({
                      location,
                      item: key,
                      quantity: n,
                      isBuy: buy,
                    })
                  )
                  setReceipt(
                    `${buy ? 'Bought' : 'Sold'} ${n} × ${name} for ${money(price * n)}`
                  )
                }}
              >
                {label}
              </button>
            )
          }
          const delta =
            avg === undefined
              ? undefined
              : Math.round((price - avg) * owned * 100) / 100
          return (
            <article
              key={id}
              id={`quote-${encodeURIComponent(id)}`}
              tabIndex={-1}
              aria-label={name}
              className="rounded-xl bg-surface p-3 border border-border min-w-0"
            >
              <div className="flex justify-between gap-2 items-baseline">
                <h3 className="font-bold">{name}</h3>
                <strong className="text-xl tabular-nums">{money(price)}</strong>
              </div>
              {info.guide && itemData[id] && (
                <p className="text-sm text-teal-200">
                  {relativePrice(price, itemData[id].basePrice)}
                </p>
              )}
              {info.depth && (
                <p className="text-sm">
                  Supply {supply}% · Demand {Number(demand.toFixed(1))}%
                </p>
              )}
              <p className="my-2 text-sm">
                Owned: {owned}
                {avg !== undefined && delta !== undefined && (
                  <>
                    {' '}
                    · Avg {money(avg)} ·{' '}
                    {delta === 0
                      ? 'Break even'
                      : `${delta > 0 ? 'Gain' : 'Loss'} ${money(Math.abs(delta))}`}
                  </>
                )}
              </p>
              {!max && owned > 0 && next ? (
                <button
                  type="button"
                  className="w-full rounded-lg bg-teal-950 border border-teal-400 text-teal-100 mb-2 text-sm font-bold"
                  onClick={() => {
                    const card = document.getElementById(
                      `quote-${encodeURIComponent(productId(next[0]))}`
                    )
                    card?.focus({ preventScroll: true })
                    card?.scrollIntoView({ block: 'center' })
                  }}
                >
                  See {productLabel(productId(next[0]), adultMode)} ·{' '}
                  {money(next[1].price)}
                </button>
              ) : (
                !max && (
                  <p className="text-sm text-amber-200 mb-2">
                    {free ? 'Short on cash' : 'Bag full'}
                  </p>
                )
              )}
              <div className="grid grid-cols-2 gap-2">
                {order(true, 1, 'Buy 1')}
                {order(true, max, `Buy max · ${max}`)}
                {owned > 0 && (
                  <>
                    {order(false, 1, 'Sell 1')}
                    {order(false, owned, `Sell all · ${owned}`)}
                  </>
                )}
              </div>
              <details className="mt-1 text-sm">
                <summary className="cursor-pointer py-3">
                  Choose quantity
                </summary>
                <label>
                  Units{' '}
                  <input
                    className="p-2 w-20"
                    type="number"
                    min="1"
                    value={units[id] ?? '1'}
                    onChange={e => setUnits({ ...units, [id]: e.target.value })}
                  />
                </label>
                {amount > max && <p>Can buy up to {max} here.</p>}
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {order(true, amount, 'Buy')}
                  {order(false, amount, 'Sell')}
                </div>
              </details>
            </article>
          )
        })}
      </div>
      <MarketGuide location={location} adultMode={adultMode} />
    </div>
  )
}
export default MarketScreen
