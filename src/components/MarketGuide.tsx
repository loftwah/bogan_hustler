import { useState } from 'react'
import { itemData, getLocationType } from '../store/marketSlice'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import {
  faBoxes,
  faFire,
  faSkull,
  faHandcuffs,
  faCapsules,
  faHistory,
} from '@fortawesome/free-solid-svg-icons'
import { locationsByRegion } from '../store/regions'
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
    Object.entries(locationsByRegion).find(([, locations]) =>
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

export function MarketGuide({
  location,
  adultMode,
}: {
  location: string
  adultMode: boolean
}) {
  const [showLocationInfo, setShowLocationInfo] = useState(false)
  return (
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
                {getCensoredText(getLocationDetails(location).gangs, adultMode)}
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
  )
}
