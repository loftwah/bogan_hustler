import { useSelector, useDispatch } from 'react-redux'
import type { RootState } from '../store/store'
import { rank } from '../store/progression'
import { tally } from '../store/result'
import { toggleAdultMode } from '../store/playerSlice'
import { AudioPlayer } from './AudioPlayer'
import banner from '../assets/banner.jpg'

const money = (n: number) =>
  '$' + n.toLocaleString('en-AU', { maximumFractionDigits: 2 })

export function TripHeader({ closeBag }: { closeBag: () => void }) {
  const dispatch = useDispatch()
  const p = useSelector((s: RootState) => s.player)
  const quotes = useSelector((s: RootState) => s.market.prices[p.location])
  const end = tally(p, quotes)
  const tier = rank(p)
  const packed = p.inventory.reduce((a, item) => a + item.quantity, 0)
  return (
    <header className="trip">
      <details>
        <summary onClick={closeBag}>
          <div className="trip-top">
            <span className="mast" aria-label="Bogan Hustler">
              Bogan
              <br />
              Hustler
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Day {p.currentDay}/{p.maxDays} ·{' '}
                <span className="whitespace-nowrap">
                  <span className="trade-prefix">Dealer </span>tier{' '}
                  {tier.index + 1}
                </span>
              </p>
              <h1 className="font-black">{p.location}</h1>
            </div>
            <span className="trip-more">Run info</span>
          </div>
          <div className="trip-tape" aria-live="polite">
            <strong key={p.cash} className="text-teal-200">
              {money(p.cash)}
            </strong>
            <span key={'bag' + packed}>
              {packed === p.inventorySpace ? 'Full' : 'Bag'} {packed}/
              {p.inventorySpace}
            </span>
            <span>{p.reputation} Cred</span>
            <span>{p.heat ?? 0} Heat</span>
          </div>
        </summary>
        <section className="run-sheet">
          <img
            src={banner}
            alt="Bogan Hustler"
            className="h-24 object-cover w-full rounded-lg mb-3"
          />
          <div className="flex flex-wrap justify-between gap-2">
            <h2 className="text-lg font-black">{tier.name}</h2>
            <span>
              {tier.next
                ? tier.points + ' / ' + tier.next + ' points'
                : 'Top tier'}
            </span>
          </div>
          <p className="font-bold text-teal-200">
            Net worth {money(end.worth)} · Debt {money(p.debt)}
          </p>
          <p>
            Stock {money(end.stock)} · Gear {money(end.resale)} at resale
          </p>
          <p className="mt-3">
            Days, gear, Cred and spare cash build your rank. After day ten, debt
            or Heat above 45 slows your climb.
          </p>
          <p>
            Big orders draw Heat. Each trip cools things down. Transport helps.
          </p>
          <p className="text-amber-200">
            {[p.credReason, p.heatReason].filter(Boolean).join(' • ')}
          </p>
          <button
            type="button"
            className="mt-3 px-4 rounded-lg bg-zinc-700 font-bold"
            aria-label="Toggle adult mode"
            aria-pressed={p.adultMode}
            onClick={() => dispatch(toggleAdultMode())}
          >
            {p.adultMode ? '18+ mode' : 'Family mode'}
          </button>
          <AudioPlayer />
          <p className="mt-2">
            Keyboard · M opens the market. I shows your bag.
          </p>
        </section>
      </details>
    </header>
  )
}
