import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import { createAsyncThunk } from '@reduxjs/toolkit'
import { RootState } from './store'
import { direct, fresh, type History } from './director'
import { getLocationType, locationTypes } from './marketSlice'

export interface InventoryItem {
  name: string
  quantity: number
}

import type { Friend } from './mates'
import { adjustStatsFromEvent } from './playerSlice'

export interface EventOutcome {
  friend?: Friend
  heat?: number
  cash?: number
  reputation?: number
  inventory?: InventoryItem[]
  message?: string
  policeEvasion?: number
}

export interface LocationRequirement {
  blacklist: string[]
  failureMessage: string
}

export interface EventChoiceOutcome {
  successChance?: number
  success?: EventOutcome
  failure?: EventOutcome
  baseEffects?: EventOutcome
  catchChance?: number
  caughtEffects?: EventOutcome
  triggerMinigame?: boolean
  requireLocation?: LocationRequirement
  opponentType?: 'police' | 'gang' | 'bikie' | 'dealer'
  combatModifiers?: {
    playerDamageMultiplier?: number
    opponentHealthMultiplier?: number
    specialEffects?: {
      bleed?: number
      stun?: number
    }
  }
}

export interface EventChoice {
  text: string
  outcome: EventOutcome | EventChoiceOutcome
}

interface EventConditions {
  mature?: boolean
  minReputation?: number
  maxReputation?: number
  location?: string[]
  timeOfDay?: number[]
  chance?: number
}

interface Event {
  id: string
  description: string
  choices: EventChoice[]
}

export interface EnhancedEvent extends Event {
  conditions: EventConditions
  repeatable: boolean
  cooldown?: number
  lastTriggered?: number
}

export interface EventState {
  history?: History
  trace?: string[]
  chance?: number
  activeEvent: Event | null
}

// First fix the standardOutcomes interface
interface StandardOutcome {
  text?: string
  baseEffects?: EventOutcome
  catchChance?: number
  caughtEffects?: EventOutcome
  success?: EventOutcome
  failure?: EventOutcome
  outcome?: {
    triggerMinigame?: boolean
    requireLocation?: LocationRequirement
    opponentType?: 'police' | 'gang' | 'bikie' | 'dealer'
    combatModifiers?: {
      playerDamageMultiplier?: number
      opponentHealthMultiplier?: number
      specialEffects?: {
        bleed?: number
        stun?: number
      }
    }
  }
}

const standardFight: EventChoiceOutcome = {
  triggerMinigame: true,
  opponentType: 'police',
  requireLocation: {
    blacklist: ['Kings Cross', 'Sydney CBD'],
    failureMessage: "Can't fight here - too many witnesses!",
  },
  combatModifiers: {
    playerDamageMultiplier: 1.0,
    opponentHealthMultiplier: 1.0,
    specialEffects: {
      bleed: 0.1,
      stun: 0.05,
    },
  },
}

// Update the standardOutcomes object
const standardOutcomes: Record<string, StandardOutcome> = {
  bribe: {
    text: '💰 Bribe',
    success: {
      cash: -500,
      reputation: 15,
      policeEvasion: 0,
      inventory: [],
    },
    failure: {
      cash: -750,
      reputation: -20,
      policeEvasion: -10,
      inventory: [{ name: 'Ice', quantity: -2 }],
    },
  },
  fight: {
    text: '👊 Fight',
    outcome: standardFight,
  },
  runaway: {
    text: '🏃 Run Away',
    success: {
      cash: 0,
      reputation: -10,
      policeEvasion: 10,
      inventory: [],
    },
    failure: {
      cash: -200,
      reputation: -15,
      policeEvasion: -5,
      inventory: [],
    },
  },
}

// Update createEventChoices to handle the new structure
const createEventChoices = (
  modifications: Partial<Record<string, StandardOutcome>> = {}
): EventChoice[] => {
  return [
    {
      text: standardOutcomes.bribe.text || '💰 Bribe',
      outcome: {
        successChance: 0.7,
        success: {
          ...standardOutcomes.bribe.success,
          ...(modifications.bribe?.success || {}),
        },
        failure: {
          ...standardOutcomes.bribe.failure,
          ...(modifications.bribe?.failure || {}),
        },
      },
    },
    {
      text: standardOutcomes.fight.text || '👊 Fight',
      outcome: {
        triggerMinigame: true as const,
        opponentType: modifications.fight?.outcome?.opponentType || 'police',
        requireLocation: standardOutcomes.fight.outcome?.requireLocation || {
          blacklist: [],
          failureMessage: "You can't fight here!",
        },
      },
    },
    {
      text: standardOutcomes.runaway.text || '🏃 Run Away',
      outcome: {
        successChance: 0.7,
        success: {
          ...standardOutcomes.runaway.success,
          ...(modifications.runaway?.success || {}),
        },
        failure: {
          ...standardOutcomes.runaway.failure,
          ...(modifications.runaway?.failure || {}),
        },
      },
    },
  ]
}

// Now we can define events much more concisely
export const enhancedEvents: EnhancedEvent[] = [
  {
    id: 'police_raid',
    description: "Police are conducting a raid! What's your move?",
    choices: [
      {
        text: '💰 Bribe ($500)',
        outcome: standardOutcomes.bribe,
      },
      {
        text: '👊 Fight',
        outcome: standardFight,
      },
      {
        text: '🏃 Run Away',
        outcome: { ...standardOutcomes.runaway, successChance: 0.7 },
      },
    ],
    conditions: {
      minReputation: -100,
      maxReputation: 100,
      chance: 0.3,
    },
    repeatable: true,
    cooldown: 3,
  },
  {
    id: 'gang_encounter',
    description: 'Local gang members have spotted you! They demand payment!',
    choices: [
      {
        text: '💰 Pay them off ($500)',
        outcome: standardOutcomes.bribe,
      },
      {
        text: '👊 Stand and Fight',
        outcome: { ...standardFight, opponentType: 'gang' },
      },
      {
        text: '🏃 Run Away',
        outcome: { ...standardOutcomes.runaway, successChance: 0.7 },
      },
    ],
    conditions: {
      minReputation: -100,
      maxReputation: 100,
      chance: 0.25,
    },
    repeatable: true,
    cooldown: 4,
  },
  {
    id: 'bikie_shakedown',
    description:
      'The Rusty Mudguards want a cut of every sale at %location%. Even the sausage rolls.',
    conditions: {
      mature: true,
      minReputation: -30,
      maxReputation: 70,
      chance: 0.25,
    },
    repeatable: true,
    cooldown: 7,
    choices: createEventChoices({
      bribe: {
        success: {
          cash: -600,
          reputation: 15,
          policeEvasion: 5,
          inventory: [],
        },
        failure: {
          cash: -500,
          reputation: -15,
          policeEvasion: -10,
          inventory: [{ name: 'Ice', quantity: -2 }],
        },
      },
    }),
  },
  {
    id: 'underbelly_meeting',
    description:
      'The bloke who runs the dodgems at %location% wants to sell you a protection plan. Both his arms are in plaster.',
    conditions: {
      mature: true,
      minReputation: 30,
      location: ['Carlton', 'Melbourne CBD', 'St Kilda'],
      chance: 0.2,
    },
    repeatable: false,
    choices: [
      {
        text: '💰 Pay Protection ($2000)',
        outcome: {
          successChance: 0.8,
          success: {
            cash: -2000,
            reputation: 30,
            policeEvasion: -10,
            inventory: [{ name: 'Ice', quantity: 5 }],
          },
          failure: {
            cash: -2000,
            reputation: -20,
            policeEvasion: -15,
            inventory: [],
          },
        },
      },
      {
        text: '🏃 Lay Low',
        outcome: {
          successChance: 0.7,
          success: {
            cash: 0,
            reputation: -15,
            policeEvasion: 10,
            inventory: [],
          },
          failure: {
            cash: -1000,
            reputation: -30,
            policeEvasion: -10,
            inventory: [{ name: 'Ice', quantity: -2 }],
          },
        },
      },
      {
        text: '👊 Stand Your Ground',
        outcome: {
          triggerMinigame: true,
          requireLocation: {
            blacklist: ['Melbourne CBD', 'Kings Cross'],
            failureMessage: 'Too many witnesses here for a fight!',
          },
        },
      },
    ],
  },
  {
    id: 'chopper_shakedown',
    description: 'Old Double Receipt is outside. He reckons you owe him twice.',
    conditions: {
      mature: true,
      minReputation: -20,
      maxReputation: 40,
      location: ['Melbourne CBD', 'Pentridge', 'Brunswick'],
      chance: 0.15,
    },
    repeatable: true,
    cooldown: 14,
    choices: [
      {
        text: '💰 Pay Protection ($1000)',
        outcome: {
          successChance: 0.75,
          success: {
            cash: -1000,
            reputation: 25,
            policeEvasion: 10,
            inventory: [],
          },
          failure: {
            cash: -1000,
            reputation: -15,
            policeEvasion: -10,
            inventory: [],
          },
        },
      },
      {
        text: '🏃 Lay Low',
        outcome: {
          successChance: 0.7,
          success: {
            cash: 0,
            reputation: -10,
            policeEvasion: 15,
            inventory: [],
          },
          failure: {
            cash: -1500,
            reputation: -25,
            policeEvasion: -15,
            inventory: [{ name: 'Ice', quantity: -3 }],
          },
        },
      },
      {
        text: '👊 Stand Your Ground',
        outcome: {
          triggerMinigame: true,
          requireLocation: {
            blacklist: ['Melbourne CBD'],
            failureMessage: 'Too many witnesses here for a fight!',
          },
        },
      },
    ],
  },
  {
    id: 'kings_cross_incident',
    description:
      'The Milk Crate Syndicate wants rent for your corner at %location%.',
    conditions: {
      mature: true,
      location: ['Kings Cross'],
      chance: 0.25,
    },
    repeatable: true,
    cooldown: 10,
    choices: [
      {
        text: '💰 Pay Territory Fee ($500)',
        outcome: {
          successChance: 0.8,
          success: {
            cash: -500,
            reputation: 20,
            policeEvasion: 5,
            inventory: [],
          },
          failure: {
            cash: -500,
            reputation: -15,
            policeEvasion: -5,
            inventory: [{ name: 'Ice', quantity: -2 }],
          },
        },
      },
      {
        text: '🏃 Move to Different Area',
        outcome: {
          successChance: 0.7,
          success: {
            cash: 0,
            reputation: -15,
            policeEvasion: 10,
            inventory: [],
          },
          failure: {
            cash: -750,
            reputation: -25,
            policeEvasion: -10,
            inventory: [{ name: 'Ice', quantity: -3 }],
          },
        },
      },
      {
        text: '👊 Stand Your Ground',
        outcome: {
          triggerMinigame: true,
          requireLocation: {
            blacklist: ['Kings Cross CBD'],
            failureMessage: 'Too many witnesses here for a fight!',
          },
        },
      },
    ],
  },
  {
    id: 'junkie_story',
    description:
      'A wild-eyed bloke at %location% starts telling you about the time he fought off a drop bear while high on ice.',
    conditions: {
      mature: true,
      chance: 0.15,
      minReputation: -50,
    },
    repeatable: true,
    cooldown: 7,
    choices: [
      {
        text: '🎭 Listen to his story',
        outcome: {
          successChance: 0.7,
          success: {
            cash: -50,
            reputation: 5,
            policeEvasion: 0,
            inventory: [],
          },
          failure: {
            cash: -100,
            reputation: -5,
            policeEvasion: 0,
            inventory: [],
          },
        },
      },
      {
        text: '💊 Share some gear',
        outcome: {
          successChance: 0.8,
          success: {
            cash: 0,
            reputation: 10,
            policeEvasion: 5,
            inventory: [{ name: 'Ice', quantity: -1 }],
          },
          failure: {
            cash: 0,
            reputation: -10,
            policeEvasion: -5,
            inventory: [{ name: 'Ice', quantity: -2 }],
          },
        },
      },
    ],
  },
]

const initialState: EventState = {
  activeEvent: null,
}

const eventSlice = createSlice({
  name: 'events',
  initialState,
  extraReducers: builder => {
    builder.addCase(adjustStatsFromEvent, (state, action) => {
      // Resolve a favour and retire its popup in one saved transaction.
      if (action.payload.friend) state.activeEvent = null
    })
  },
  reducers: {
    triggerEvent: (state, action: PayloadAction<Event>) => {
      state.activeEvent = action.payload
    },
    recordTrip: (state, action: PayloadAction<ReturnType<typeof direct>>) => {
      const { history, event, trace, chance } = action.payload
      state.history = history
      state.activeEvent = event
      state.trace = trace
      state.chance = chance
    },
    clearEvent: state => {
      state.activeEvent = null
    },
  },
})

export const { triggerEvent, recordTrip, clearEvent } = eventSlice.actions

export const triggerRandomEventAsync = createAsyncThunk(
  'events/triggerRandom',
  (location: string, { getState, dispatch }) => {
    const state = getState() as RootState
    if (
      state.events.activeEvent ||
      state.player.currentDay > state.player.maxDays
    )
      return null
    const result = direct(
      { ...state.player, location },
      state.events.history ?? fresh,
      enhancedEvents,
      locationTypes[getLocationType(location)].policeRisk
    )
    dispatch(recordTrip(result))
    return result.event
  }
)
export default eventSlice.reducer
