import { useSelector, useDispatch } from 'react-redux'
import type { RootState } from '../store/store'
import { purchase } from '../store/playerSlice'
import {
  categories,
  count,
  nextAsset,
  rank,
  shop,
  tiers,
} from '../store/progression'

export default function UpgradesScreen() {
  const p = useSelector((s: RootState) => s.player)
  const dispatch = useDispatch()
  return (
    <section className="pb-24 space-y-3">
      <h2 className="text-xl font-bold">The swap meet</h2>
      <p>
        Gear lasts the whole run. It helps your rank, but spending leaves less
        cash for trades.
      </p>
      {categories.map(k => {
        const next = nextAsset(p, k)
        const owned = shop[k].slice(0, count(p, k))
        const unlocked = next && rank(p).index >= next[2]
        return (
          <article
            key={k}
            className="rounded-xl border border-teal-800 bg-teal-950 p-4 space-y-2"
          >
            <h3 className="font-bold uppercase text-teal-200">
              {k === 'contacts' ? 'Market intel' : k}
            </h3>
            {owned.length > 0 && (
              <p className="text-sm">
                Owned · {owned.map(row => row[0]).join(', ')}
              </p>
            )}
            {next ? (
              <>
                <h4 className="text-lg font-bold">
                  {next[0]} · ${next[1]}
                </h4>
                <p>{next[3]}</p>
                <button
                  className="btn btn-primary min-h-11 w-full disabled:opacity-60"
                  disabled={!unlocked || p.cash < next[1]}
                  onClick={() => dispatch(purchase(k))}
                >
                  {!unlocked
                    ? 'Unlock at ' + tiers[next[2]]
                    : p.cash < next[1]
                      ? 'Short $' + Math.ceil(next[1] - p.cash)
                      : k === 'contacts'
                        ? 'Upgrade Intel'
                        : 'Buy ' + next[0]}
                </button>
              </>
            ) : (
              <p>Full set</p>
            )}
          </article>
        )
      })}
    </section>
  )
}
