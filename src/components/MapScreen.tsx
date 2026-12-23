import {Local,Street} from './Street'
import {cast} from '../store/mates'
import { useDispatch, useSelector } from "react-redux";
import { travel } from "../store/playerSlice";
import { updatePricesWithLocation } from "../store/marketSlice";
import { triggerRandomEventAsync } from "../store/eventSlice";
import { RootState, AppDispatch } from "../store/store";
import ClubScoreboard from "./ClubScoreboard";

// Group locations by region for better organization
export const locationsByRegion = {
  "New South Wales": [
    // Hardcore Areas
    "Kings Cross", // Major drug hub, nightlife district
    "Redfern", // Historical drug area, gang presence
    "Cabramatta", // Former heroin capital, Asian crime networks
    "Mount Druitt", // Gang territory, high drug activity
    "Merrylands", // Middle Eastern crime networks
    "Auburn", // Gang conflicts, drug distribution
    "Bankstown", // Gang territory, drug trade
    "Liverpool", // Drug distribution hub
    "Blacktown", // Street-level dealing
    "Nimbin", // Cannabis culture, party drugs
    "Penrith", // Western Sydney drug market
    "Campbelltown", // Gang presence
    "Wollongong", // Coastal drug route
    "Newcastle", // Port city drug entry
    "Sydney CBD", // Nightlife drug scene
    "Parramatta", // Western hub
    "Byron Bay", // Party drug scene
    "Lismore", // Northern Rivers drug route
    "Dubbo", // Rural drug distribution
    "Fairfield", // Gang territory
    "Woolloomooloo", // Inner city drug zone
  ],
  "Victoria": [
    "Frankston", // Coastal drug route
    "Broadmeadows", // Gang territory
    "Dandenong", // Major drug hub
    "Sunshine", // Gang presence
    "Craigieburn", // Emerging drug zone
    "Springvale", // Asian crime networks
    "Werribee", // Western drug market
    "Norlane", // High drug activity
    "Moe", // Rural drug distribution
    "Melbourne CBD", // Nightlife scene
    "St Kilda", // Historical drug area
    "Footscray", // Asian heroin trade history
    "Geelong", // Port city route
    "Bendigo", // Regional distribution
    "Richmond", // Historical heroin zone
    "Sunbury", // Outer suburban market
    "Collingwood", // Inner city drug scene
    "Braybrook", // Western suburbs trade
  ],
  "Queensland": [
    "Logan Central", // Major drug hub
    "Inala", // Gang territory
    "Woodridge", // High drug activity
    "Southport", // Gold Coast drug scene
    "Marsden", // Gang presence
    "Beenleigh", // Distribution hub
    "Surfers Paradise", // Party drug market
    "Kingston", // Drug activity zone
    "Caboolture", // Northern corridor
    "Ipswich", // Western drug route
    "Toowoomba", // Regional distribution
    "Cairns", // Northern drug entry
    "Townsville", // Northern hub
    "Fortitude Valley", // Nightlife drug scene
    "Palm Beach", // Gold Coast market
  ],
  "Western Australia": [
    "Rockingham",
    "Armadale",
    "Mandurah",
    "Midland",
    "Balga",
    "Gosnells",
    "Kalgoorlie-Boulder",
    "Port Hedland",
  ],
  "Northern Territory": [
    "Palmerston",
    "Katherine",
    "Tennant Creek",
    "Karama",
    "Malak",
  ],
  "South Australia": [
    "Elizabeth",
    "Salisbury",
    "Davoren Park",
    "Christie Downs",
    "Hackham West",
    "Port Adelaide",
  ],
  "Tasmania": [
    "Hobart",
    "Launceston",
    "Devonport",
    "Burnie",
    "Glenorchy",
    "Bridgewater",
  ],
  "Australian Capital Territory": [
    "Civic",
    "Belconnen",
    "Tuggeranong",
    "Gungahlin",
    "Woden",
  ],
};

const MapScreen = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { location: currentLocation, reputation, adultMode, marketIntel,mates } = useSelector((state: RootState) => state.player);
  const handleTravel = (location: string) => {
    if (location !== currentLocation) {
      dispatch(travel(location));
      dispatch(updatePricesWithLocation({ 
        reputation, 
        location, 
        adultMode,
        prevLocation: currentLocation,
        marketIntel: marketIntel
      }));

      dispatch(triggerRandomEventAsync(location))
    }
  };

  return (
    <div className="routes space-y-3">
      <div className="market-sign"><Street town={currentLocation}/>
        <h2 className="text-lg font-bold mb-0">{adultMode ? "Travel · 18+" : "Travel · one day"}</h2>
      </div>

      {mates && <div className="locals" role="status">
      {cast.filter(name=>mates[name]).map(name=><div key={name}><Local name={name}/><p><strong>{name}</strong> · {mates[name]==='settled'?'All square':mates[name]==='backed'?'Owes you one':'Remembers the deal'}</p></div>)}
      </div>}
      {currentLocation === "Wollongong" && <ClubScoreboard />}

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
              {locations.map((loc) => {
                return (
                  <button
                    key={loc}
                    onClick={() => handleTravel(loc)}
                    disabled={loc === currentLocation}
                    className={`min-h-11 px-2 py-2 rounded-lg text-sm font-medium transition-all duration-200 flex items-center justify-between gap-1
                      ${loc === currentLocation ? 'bg-primary text-white shadow-md' : 'bg-background hover:bg-primary/10'}`}
                  >
                    <span className="min-w-0">{loc}</span>
                    {loc === currentLocation && <span className="text-xs opacity-90 shrink-0">Here</span>}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default MapScreen;