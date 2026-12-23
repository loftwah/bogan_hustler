import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import type { RootState } from '../store/store'
import { debugRun } from '../store/playerSlice'
import {
  arrivalQuotes,
  itemData,
  productId,
  debugQuotes,
  getLocationType,
  locationTypes,
} from '../store/marketSlice'
import { candidates, fresh } from '../store/director'
import { clearEvent, enhancedEvents, triggerEvent } from '../store/eventSlice'

export function RunTools({ close }: { close: () => void }) {
  const p = useSelector((s: RootState) => s.player)
  const locations = useSelector((s: RootState) => s.market.prices)
  const history = useSelector((s: RootState) => s.events.history ?? fresh)
  const [arrival, setArrival] = useState<ReturnType<typeof arrivalQuotes>>()
  const sample = arrival && Object.entries(arrival.quotes)[0]
  const dispatch = useDispatch()
  const rows = candidates(
    p,
    history,
    enhancedEvents,
    locationTypes[getLocationType(p.location)].policeRisk
  )
  return (
    <details className="mb-4">
      <summary className="py-3">Test a trip</summary>
      <form
        className="grid grid-cols-2 gap-3"
        onSubmit={e => {
          e.preventDefault()
          const f = new FormData(e.currentTarget)
          const state = {
            location: String(f.get('location')),
            cash: Number(f.get('cash')),
            currentDay: Number(f.get('day')),
            heat: Number(f.get('heat')),
            reputation: Number(f.get('cred')),
          }
          const tip = f.get('shock') === 'festival' ? 'festival' : 'quiet'
          const result = arrivalQuotes(
            {
              ...state,
              marketIntel: p.marketIntel,
              prevLocation: p.location,
              adultMode: p.adultMode,
            },
            Math.random,
            12,
            tip
          )
          dispatch(clearEvent())
          dispatch(debugRun(state))
          dispatch(
            debugQuotes({
              location: state.location,
              quotes: result.quotes,
              tipResult: result.tipResult,
            })
          )
          setArrival(result)
        }}
      >
        {(
          [
            ['cash', p.cash, 0, 1000000],
            ['day', p.currentDay, 1, p.maxDays],
            ['heat', p.heat ?? 0, 0, 100],
            ['cred', p.reputation, -100, 100],
          ] as const
        ).map(([name, value, min, max]) => (
          <div key={name}>
            <label htmlFor={`trip-${name}`}>{name}</label>
            <input
              id={`trip-${name}`}
              className="input w-full"
              type="number"
              name={name}
              min={min}
              max={max}
              required
              defaultValue={value}
              step={name === 'cash' ? 0.01 : 1}
            />
          </div>
        ))}
        <div>
          <label htmlFor="trip-location">Location</label>
          <select
            id="trip-location"
            name="location"
            className="input w-full"
            defaultValue={p.location}
          >
            {Object.keys(locations).map(l => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="trip-market">Market</label>
          <select id="trip-market" name="shock" className="input w-full">
            <option value="quiet">Quiet</option>
            <option value="festival">Festival</option>
          </select>
        </div>
        <button className="btn btn-primary col-span-2">
          Replace trip at noon
        </button>
      </form>
      {arrival && (
        <pre className="whitespace-pre-wrap">
          Last test quote{' '}
          {JSON.stringify(
            {
              ...arrival.inputs,
              tip: arrival.tipResult,
              example: sample && {
                name: sample[0],
                ...sample[1],
                base: itemData[productId(sample[0])].basePrice,
                volatility: itemData[productId(sample[0])].volatility,
              },
            },
            null,
            2
          )}
        </pre>
      )}
      <p className="my-3">Encounter weights at this stop</p>
      {rows
        .filter(x => p.adultMode || !x.event.conditions.mature)
        .map(({ event, weight, blocked }) => (
          <button
            key={event.id}
            className="block p-2 text-left"
            disabled={!!blocked}
            onClick={() => {
              dispatch(
                triggerEvent({
                  ...event,
                  description: event.description.replace(
                    '%location%',
                    p.location
                  ),
                })
              )
              close()
            }}
          >
            {event.id} · {blocked || weight.toFixed(2)}
          </button>
        ))}
    </details>
  )
}
