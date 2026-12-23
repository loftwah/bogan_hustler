import { useSelector } from 'react-redux'
import type { RootState } from '../store/store'
import { rank } from '../store/progression'
import { tally } from '../store/result'

const money = (n: number) =>
  n.toLocaleString('en-AU', { style: 'currency', currency: 'AUD' })

export function RunReceipt() {
  const p = useSelector((s: RootState) => s.player)
  const quotes = useSelector((s: RootState) => s.market.prices[p.location])
  const days = useSelector((s: RootState) => s.events.history?.days ?? null)
  const end = tally(p, quotes)
  const snags = Object.keys(days ?? {}).filter(k =>
    k.startsWith('snag-')
  ).length
  return (
    <article className="w-full max-w-sm rounded-xl bg-zinc-100 text-zinc-900 p-5 mb-5 shadow-lg">
      <header className="border-b-2 border-dashed border-zinc-400 pb-3 mb-4">
        <p className="uppercase tracking-widest text-xs font-bold text-orange-900">
          Day {p.maxDays} · {p.location}
        </p>
        <h2 className="text-xl font-black mb-1">{rank(p).name}</h2>
        <p className="text-sm">
          {p.reputation} Cred · {p.heat ?? 0} Heat
        </p>
      </header>
      <dl className="grid grid-cols-[1fr_auto] gap-2 text-sm tabular-nums">
        <dt>Final cash</dt>
        <dd className="text-right">{money(p.cash)}</dd>
        <dt>Stock at closing prices</dt>
        <dd className="text-right">{money(end.stock)}</dd>
        <dt>Gear at half price ({end.gear})</dt>
        <dd className="text-right">{money(end.resale)}</dd>
        <dt>Debt</dt>
        <dd className="text-right">{money(-p.debt || 0)}</dd>
      </dl>
      <div className="border-y-2 border-zinc-800 py-3 my-3">
        <p className="text-xs uppercase tracking-widest">Net worth</p>
        <strong className="text-3xl tabular-nums break-words">
          {money(end.worth)}
        </strong>
      </div>
      <p className="text-sm font-semibold">
        Favours settled {end.settled}/3 · Mishaps {snags}/6
      </p>
      <p className="mt-2 text-sm">
        {end.worth < 0
          ? 'Next time, pay the loan down before the interest bites.'
          : end.settled === 3
            ? 'Dot, Woz and Bev are all square. That’s a first.'
            : p.heat && p.heat > 45
              ? 'Word gets around. Try smaller loads to keep the Heat down.'
              : 'You started with $1,000 and an empty bag.'}
      </p>
    </article>
  )
}
