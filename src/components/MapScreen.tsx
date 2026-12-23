import { Local, Street } from './Street'
import { cast } from '../store/mates'
import { useDispatch, useSelector } from 'react-redux'
import { travel } from '../store/playerSlice'
import { updatePricesWithLocation } from '../store/marketSlice'
import { triggerRandomEventAsync } from '../store/eventSlice'
import { RootState, AppDispatch } from '../store/store'
import ClubScoreboard from './ClubScoreboard'

import { locationsByRegion } from '../store/regions'
const MapScreen = () => {
  const dispatch = useDispatch<AppDispatch>()
  const {
    location: currentLocation,
    reputation,
    adultMode,
    marketIntel,
    mates,
  } = useSelector((state: RootState) => state.player)
  const handleTravel = (location: string) => {
    if (location !== currentLocation) {
      dispatch(travel(location))
      dispatch(
        updatePricesWithLocation({
          reputation,
          location,
          adultMode,
          prevLocation: currentLocation,
          marketIntel: marketIntel,
        })
      )

      dispatch(triggerRandomEventAsync(location))
    }
  }

  return (
    <div className="routes space-y-3">
      <div className="market-sign">
        <Street town={currentLocation} />
        <h2 className="text-lg font-bold mb-0">
          {adultMode ? 'Travel · 18+' : 'Travel · one day'}
        </h2>
      </div>

      {mates && (
        <div className="locals" role="status">
          {cast
            .filter(name => mates[name])
            .map(name => (
              <div key={name}>
                <Local name={name} />
                <p>
                  <strong>{name}</strong> ·{' '}
                  {mates[name] === 'settled'
                    ? 'All square'
                    : mates[name] === 'backed'
                      ? 'Owes you one'
                      : 'Remembers the deal'}
                </p>
              </div>
            ))}
        </div>
      )}
      {currentLocation === 'Wollongong' && <ClubScoreboard />}

      <div className="grid gap-4">
        {Object.entries(locationsByRegion).map(([region, locations]) => (
          <div key={region} className="rounded-xl bg-surface p-2 sm:p-4">
            <h3 className="text-lg font-semibold mb-3 px-1 flex items-center gap-2">
              {region}
              <span className="text-sm font-normal text-text/60">
                ({locations.length} locations)
              </span>
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-2">
              {locations.map(loc => {
                return (
                  <button
                    key={loc}
                    onClick={() => handleTravel(loc)}
                    disabled={loc === currentLocation}
                    className={`min-h-11 px-2 py-2 rounded-lg text-sm font-medium transition-all duration-200 flex items-center justify-between gap-1
                      ${loc === currentLocation ? 'bg-primary text-white shadow-md' : 'bg-background hover:bg-primary/10'}`}
                  >
                    <span className="min-w-0">{loc}</span>
                    {loc === currentLocation && (
                      <span className="text-xs opacity-90 shrink-0">Here</span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default MapScreen
