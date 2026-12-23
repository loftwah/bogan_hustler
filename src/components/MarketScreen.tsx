import { useState } from 'react'
import { useDispatch, useSelector, useStore } from 'react-redux'
import { buyDrug, sellDrug } from '../store/playerSlice'
import type { RootState } from '../store/store'
import {
  adjustMarket,
  getLocationType,
  itemData,
  productId,
  productLabel,
} from '../store/marketSlice'
import { confidence, intel, relativePrice } from '../utils/marketIntel'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import {
  faBoxes,
  faFire,
  faSkull,
  faHandcuffs,
  faCapsules,
  faHistory,
} from '@fortawesome/free-solid-svg-icons'
import { locationsByRegion } from './MapScreen'
type DrugName = keyof typeof itemData

const DRUG_MAPPINGS: Partial<Record<DrugName, string>> = {
  Ice: 'Energy Drinks',
  Crack: 'Supplements',
  Heroin: 'Protein Powder',
  Cocaine: 'Pre-workout',
  Pingas: 'Vitamins',
  MDMA: 'Energy Tablets',
  Xannies: 'Pain Relief',
  Durries: 'Cigarettes',
  Nangs: 'Cream Chargers',
  'Bush Weed': 'Herbal Tea',
  Weed: 'Herbal Blend',
  Hydro: 'Coffee Beans',
  Shrooms: 'Mushroom Extract',
  Acid: 'Caffeine Pills',
  Ketamine: 'Sleep Aid',
  'Chop Chop': 'Loose Leaf Tea',
  'Bootleg Spirits': 'Craft Soda',
  'Black Market Vapes': 'Essential Oils',
  'Counterfeit Cigs': 'Herbal Cigarettes',
  Moonshine: 'Apple Juice',
  'Research Chems': 'Dietary Supplements',
}

interface LocationStory {
  history: string
  gangs: string
  drugs: string[]
  policeActivity: string
  policeRisk: number
  region?: string // Make region optional since it's added later
  description?: string // Add description as an optional property
}

// Define location stories
const locationStories: Record<string, LocationStory> = {
  'Kings Cross': {
    history:
      "Once Sydney's red-light district, the Cross evolved into Australia's most notorious drug marketplace. The 1980s saw the rise of heroin, while the 1990s brought cocaine and the nightclub scene.",
    gangs:
      'Territory disputed between various crime families. The Razor gangs of the 1920s gave way to modern syndicates.',
    drugs: ['Ice', 'Cocaine', 'Heroin', 'MDMA'],
    policeActivity:
      'Heavy police presence, especially weekends. Undercover operations frequent. CCTV covers every corner.',
    policeRisk: 80,
  },
  // Add more locations as needed...
}

// Define default stories for each location type
const defaultStories: Record<string, LocationStory> = {
  hardcoreArea: {
    history:
      "A notorious hotspot in Australia's drug trade. Local landmarks have witnessed decades of deals and violence.",
    gangs:
      'Multiple criminal organizations fight for control. Street corners are marked by gang tags and lookouts.',
    drugs: ['Ice', 'Heroin', 'Cocaine'],
    policeActivity:
      'Heavy police presence with regular raids. Undercover operations are common.',
    policeRisk: 75,
  },
  gangTerritory: {
    history:
      'Traditional gang stronghold with deep criminal roots. Local businesses pay protection money to operate.',
    gangs:
      'Controlled by established crime families. Young recruits patrol on motorcycles and in modified cars.',
    drugs: ['Ice', 'Cocaine', 'MDMA'],
    policeActivity:
      'Police maintain surveillance but face community resistance.',
    policeRisk: 60,
  },
  cityCenter: {
    history:
      'Urban drug scene operates behind the facade of legitimate businesses.',
    gangs: 'Professional criminals maintain sophisticated operations.',
    drugs: ['Cocaine', 'MDMA', 'Pingas'],
    policeActivity: 'Heavy surveillance and regular patrols.',
    policeRisk: 50,
  },
  suburb: {
    history: 'Quiet neighborhoods mask active drug networks.',
    gangs:
      'Local crews control distribution. Violence is rare but business is steady.',
    drugs: ['Ice', 'Weed', 'Xannies'],
    policeActivity: 'Regular patrols keep dealers cautious.',
    policeRisk: 40,
  },
  ruralTown: {
    history: 'Small town dynamics influence the local drug trade.',
    gangs: 'Family networks control distribution. Everyone knows everyone.',
    drugs: ['Ice', 'Bush Weed', 'Moonshine'],
    policeActivity: 'Small police force means sporadic enforcement.',
    policeRisk: 30,
  },
  partyArea: {
    history: 'Nightlife and entertainment drive the drug scene.',
    gangs: 'Club security and promoters control distribution.',
    drugs: ['MDMA', 'Cocaine', 'Pingas'],
    policeActivity: 'Focus on visible presence and crowd control.',
    policeRisk: 45,
  },
}

// Fix debounce to handle string input specifically
const getLocationDetails = (
  location: string
): LocationStory & { region: string } => {
  // Find the region that contains this location
  const region =
    Object.entries(locationsByRegion).find(([_, locations]) =>
      locations.includes(location)
    )?.[0] || 'Unknown Region'

  // Get the location type
  const locationType = getLocationType(location)

  // Get the location story
  const story = locationStories[location] ||
    defaultStories[locationType] || {
      history: 'A typical suburban drug scene operates behind closed doors.',
      gangs:
        'Local dealers maintain loose territories. Violence is rare but business is steady.',
      drugs: ['Weed', 'Ice'],
      policeActivity: 'Regular patrols keep dealers cautious.',
      policeRisk: 35,
    }

  // Return the combined object with proper typing
  return {
    ...story,
    region,
  }
}

// Update the helper function to handle types properly
const getCensoredText = (text: string, adultMode: boolean): string => {
  if (adultMode) return text
  return Object.entries(DRUG_MAPPINGS).reduce(
    (censored, [drug, replacement]) => {
      if (!replacement) return censored // Skip if no replacement exists
      // Use word boundaries to avoid partial word matches
      const regex = new RegExp(`\\b${drug}\\b`, 'g')
      return censored.replace(regex, replacement)
    },
    text
  )
}

// Add this helper function as well if not already present
const getCensoredDrugName = (drug: string, adultMode: boolean): string => {
  if (adultMode) return drug
  return DRUG_MAPPINGS[drug as DrugName] || drug
}

const money = (amount: number) =>
  '$' + amount.toLocaleString('en-AU', { maximumFractionDigits: 2 })
const MarketScreen = () => {
  const dispatch = useDispatch()
  const store = useStore<RootState>()
  const { cash, inventory, inventorySpace, marketIntel, location, adultMode } =
    useSelector((s: RootState) => s.player)
  const { prices, tipResult } = useSelector((s: RootState) => s.market)
  const [showLocationInfo, setShowLocationInfo] = useState(false)
  const [receipt, setReceipt] = useState('')
  const [units, setUnits] = useState<Record<string, string>>({})
  const free =
    inventorySpace - inventory.reduce((sum, item) => sum + item.quantity, 0)
  const info = intel(marketIntel)
  const quotes = Object.entries(prices[location] ?? {})
  const missing = inventory.filter(
    item => !quotes.some(([key]) => productId(key) === item.name)
  )
  return (
    <div className="mx-auto max-w-5xl space-y-3 px-2 pb-32">
      <section
        className="rounded-xl bg-gradient-to-br from-teal-950 to-slate-950 p-4 border border-teal-700"
        aria-label="Market intel"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold">{location} market</h2>
          <span className="text-sm text-teal-200 font-bold">
            {info.title} · {marketIntel}/100
          </span>
        </div>
        <p className="mt-1 text-sm">
          {money(cash)} in hand · {free} free slots
        </p>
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
        ) : (
          <p className="text-sm mt-2 text-text/80">
            Upgrade Intel for{' '}
            {info.depth
              ? 'festival tips'
              : info.guide
                ? 'supply and demand'
                : 'a comparison with base prices'}
            .
          </p>
        )}
        <p role="status" className="text-sm mt-1 font-semibold text-teal-200">
          {receipt}
        </p>
      </section>
      {missing.map(item => (
        <p key={item.name}>
          {productLabel(item.name, adultMode)} × {item.quantity} · No local
          quote
        </p>
      ))}
      <div className="grid gap-3 md:grid-cols-2">
        {quotes.map(([key, { price, supply, demand }]) => {
          const id = productId(key)
          const name = productLabel(id, adultMode)
          const held = inventory.find(item => item.name === id)
          const owned = held?.quantity ?? 0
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
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {order(true, amount, 'Buy')}
                  {order(false, amount, 'Sell')}
                </div>
              </details>
            </article>
          )
        })}
      </div>
      {/* Enhanced Location Details Section */}
      <div className="bg-surface/80 rounded-xl p-6 border border-border/50">
        {/* Collapsible Header */}
        <button
          onClick={() => setShowLocationInfo(!showLocationInfo)}
          className="w-full flex items-center justify-between"
        >
          <div>
            <h2 className="text-lg font-bold flex flex-wrap items-center gap-3">
              {location}
              <span className="text-sm font-normal px-2 py-1 rounded bg-surface text-text/60">
                {getLocationDetails(location).region}
              </span>
            </h2>
          </div>
          <span className="text-2xl text-text/60">
            {showLocationInfo ? '▼' : '▶'}
          </span>
        </button>

        {/* Collapsible Content */}
        {showLocationInfo && (
          <div className="space-y-6 mt-4">
            <p className="text-lg text-text/70 italic">
              {getCensoredText(getLocationDetails(location).history, adultMode)}
            </p>

            {/* Location Story Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="story-card">
                <div className="flex items-center gap-2 text-primary mb-3">
                  <FontAwesomeIcon icon={faHistory} className="text-xl" />
                  <h3 className="font-bold">Criminal History</h3>
                </div>
                <p className="text-text/80">
                  {getCensoredText(
                    getLocationDetails(location).history,
                    adultMode
                  )}
                </p>
              </div>

              <div className="story-card">
                <div className="flex items-center gap-2 text-red-500 mb-3">
                  <FontAwesomeIcon icon={faSkull} className="text-xl" />
                  <h3 className="font-bold">Gang Activity</h3>
                </div>
                <p className="text-text/80">
                  {getCensoredText(
                    getLocationDetails(location).gangs,
                    adultMode
                  )}
                </p>
              </div>

              <div className="story-card">
                <div className="flex items-center gap-2 text-purple-500 mb-3">
                  <FontAwesomeIcon icon={faCapsules} className="text-xl" />
                  <h3 className="font-bold">Drug Scene</h3>
                </div>
                <div className="flex flex-wrap gap-1">
                  {getLocationDetails(location).drugs.map((drug: string) => (
                    <span
                      key={drug}
                      className="px-2 py-0.5 bg-surface rounded-full text-xs font-medium text-text/70 mr-1"
                    >
                      {getCensoredDrugName(drug, adultMode)}
                    </span>
                  ))}
                </div>
              </div>

              <div className="story-card">
                <div className="flex items-center gap-2 text-blue-500 mb-3">
                  <FontAwesomeIcon icon={faHandcuffs} className="text-xl" />
                  <h3 className="font-bold">Police Activity</h3>
                </div>
                <p className="text-text/80">
                  {getCensoredText(
                    getLocationDetails(location).policeActivity,
                    adultMode
                  )}
                </p>
              </div>
            </div>

            {/* Stats Section */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">
              <div className="stat-card">
                <div className="flex items-center gap-2 text-text/70">
                  <FontAwesomeIcon icon={faFire} className="text-red-500" />
                  <span>Heat Level</span>
                </div>
                <div className="mt-2">
                  <div className="h-2 w-full bg-gray-200/20 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-red-500 transition-all duration-500"
                      style={{
                        width: `${getLocationDetails(location).policeRisk}%`,
                      }}
                    />
                  </div>
                  <div className="text-sm mt-1 text-text/60">
                    Police Activity: {getLocationDetails(location).policeRisk}%
                  </div>
                </div>
              </div>

              <div className="stat-card">
                <div className="flex items-center gap-2 text-text/70">
                  <FontAwesomeIcon icon={faBoxes} className="text-primary" />
                  <span>Available Products</span>
                </div>
                <div className="flex flex-wrap gap-1 mt-2">
                  {getLocationDetails(location).drugs.map((drug: string) => (
                    <span
                      key={drug}
                      className="px-2 py-0.5 bg-surface rounded-full text-xs font-medium text-text/70"
                    >
                      {getCensoredDrugName(drug, adultMode)}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
export default MarketScreen
