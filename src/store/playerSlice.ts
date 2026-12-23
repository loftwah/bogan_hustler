import { heatChange, rank, nextAsset, type Category } from './progression'
import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import { InventoryItem } from '../types'

import type { Friend, Mates } from './mates'

export interface PlayerState {
  mates?: Mates
  heat?: number
  heatReason?: string
  credReason?: string
  wheels?: number
  testTier?: number
  cash: number
  inventory: InventoryItem[]
  inventorySpace: number
  reputation: number
  location: string
  currentDay: number
  maxDays: number
  debt: number
  debtInterest: number
  policeEvasion: number
  marketIntel: number
  adultMode: boolean
}

export const initialState: PlayerState = {
  heat: 0,
  wheels: 0,
  cash: 1000,
  inventory: [],
  inventorySpace: 10,
  reputation: 0,
  location: 'Kings Cross',
  currentDay: 1,
  maxDays: 30,
  debt: 0,
  debtInterest: 0.05,
  policeEvasion: 0,
  marketIntel: 0,
  adultMode: false,
}

const MAX_DEBT = 1000000 // $1M max debt
const MIN_DEBT = 0

// Add new action for handling event outcomes
export interface EventOutcomePayload {
  friend?: Friend
  heat?: number
  cash?: number
  reputation?: number
  policeEvasion?: number
}

const playerSlice = createSlice({
  name: 'player',
  initialState,
  reducers: {
    debugRun: (
      state,
      action: PayloadAction<
        Pick<
          PlayerState,
          'cash' | 'currentDay' | 'reputation' | 'heat' | 'location'
        >
      >
    ) => {
      Object.assign(state, action.payload)
    },
    debugTier: (state, action: PayloadAction<number | undefined>) => {
      state.testTier = action.payload
    },
    purchase: (state, action: PayloadAction<Category>) => {
      const k = action.payload
      const asset = nextAsset(state, k)
      if (!asset || state.cash < asset[1] || rank(state).index < asset[2])
        return
      state.cash -= asset[1]
      if (k === 'storage') state.inventorySpace += 5
      if (k === 'contacts')
        state.marketIntel = Math.min(100, state.marketIntel + 15)
      if (k === 'transport') {
        state.wheels = (state.wheels ?? 0) + 1
        state.policeEvasion = Math.min(100, state.policeEvasion + 20)
      }
    },
    travel: (state, action: PayloadAction<string>) => {
      state.location = action.payload
      state.currentDay += 1
      heatChange(state, -5 - 2 * (state.wheels ?? 0), 'Day on the road')

      if (state.debt > MIN_DEBT) {
        // Use fixed-point arithmetic to avoid floating-point errors
        const interestAmount =
          Math.floor(state.debt * state.debtInterest * 100) / 100
        state.debt = Math.min(MAX_DEBT, state.debt + interestAmount)
      }
    },
    buyDrug: (
      state,
      action: PayloadAction<{ drug: string; quantity: number; price: number }>
    ) => {
      const { drug, quantity, price } = action.payload

      // Add input validation
      if (
        !Number.isSafeInteger(quantity) ||
        !Number.isSafeInteger(price) ||
        quantity <= 0 ||
        price <= 0
      ) {
        console.error('Invalid quantity or price')
        return
      }

      // Round quantity and price to ensure integers
      const intQuantity = Math.round(quantity)
      const intPrice = Math.round(price)
      const totalCost = intQuantity * intPrice

      // Add more descriptive error messages
      if (totalCost > state.cash) {
        console.warn(
          `Insufficient funds: Required $${totalCost}, have $${state.cash}`
        )
        return
      }

      const currentSpace = state.inventory.reduce(
        (acc: number, item: InventoryItem) => acc + item.quantity,
        0
      )
      const spaceNeeded = intQuantity

      if (currentSpace + spaceNeeded > state.inventorySpace) {
        console.warn(
          `Insufficient space: Required ${spaceNeeded}, have ${state.inventorySpace - currentSpace}`
        )
        return
      }

      state.cash -= totalCost
      if (intQuantity >= 5)
        heatChange(state, Math.min(20, intQuantity), 'Bulk order')

      const existingItem = state.inventory.find(
        (item: InventoryItem) => item.name === drug
      )
      if (existingItem) {
        if (existingItem.averageCost !== undefined) {
          existingItem.averageCost =
            (existingItem.averageCost * existingItem.quantity + totalCost) /
            (existingItem.quantity + intQuantity)
        }
        existingItem.quantity += intQuantity
      } else {
        state.inventory.push({
          name: drug,
          quantity: intQuantity,
          averageCost: intPrice,
        })
      }
    },
    sellDrug: (
      state,
      action: PayloadAction<{ drug: string; quantity: number; price: number }>
    ) => {
      const { drug, quantity, price } = action.payload
      if (
        !Number.isSafeInteger(quantity) ||
        !Number.isSafeInteger(price) ||
        quantity <= 0 ||
        price <= 0
      )
        return
      const intQuantity = quantity
      const totalEarned = quantity * price
      if (
        !Number.isSafeInteger(Math.round(state.cash * 100) + totalEarned * 100)
      )
        return

      const existingItem = state.inventory.find(
        (item: InventoryItem) => item.name === drug
      )
      if (!existingItem || existingItem.quantity < intQuantity) {
        console.warn(
          `Insufficient quantity: Required ${intQuantity}, have ${existingItem?.quantity || 0}`
        )
        return
      }

      state.cash += totalEarned
      if (intQuantity >= 5)
        heatChange(state, Math.min(20, intQuantity), 'Big sale')
      existingItem.quantity -= intQuantity

      if (existingItem.quantity === 0) {
        state.inventory = state.inventory.filter(
          (item: InventoryItem) => item.name !== drug
        )
      }
    },
    takeLoan: (state, action: PayloadAction<number>) => {
      if (
        !Number.isSafeInteger(action.payload) ||
        action.payload <= 0 ||
        state.debt + action.payload > MAX_DEBT
      )
        return
      state.cash += action.payload
      state.debt += action.payload
    },
    payLoan: (state, action: PayloadAction<number>) => {
      if (!Number.isFinite(action.payload) || action.payload <= 0) return
      const payment = Math.min(action.payload, state.debt)
      if (state.cash >= payment) {
        state.cash = Math.round((state.cash - payment) * 100) / 100
        state.debt = Math.round((state.debt - payment) * 100) / 100
      }
    },
    upgradeInventory: state => {
      if (state.cash >= 500) {
        state.cash -= 500
        state.inventorySpace += 5
      }
    },
    upgradePoliceEvasion: state => {
      if (state.cash >= 1000 && state.policeEvasion < 100) {
        state.cash -= 1000
        state.policeEvasion = Math.min(100, state.policeEvasion + 20)
      }
    },
    upgradeMarketIntel: state => {
      if (state.cash >= 750 && state.marketIntel < 100) {
        state.cash -= 750
        state.marketIntel = Math.min(100, state.marketIntel + 15)
      }
    },
    toggleAdultMode: state => {
      state.adultMode = !state.adultMode
    },
    adjustCashFromEvent: (state, action: PayloadAction<number>) => {
      state.cash += action.payload
    },
    adjustStatsFromEvent: (
      state,
      action: PayloadAction<EventOutcomePayload>
    ) => {
      const { cash, reputation, policeEvasion } = action.payload
      const friend = action.payload.friend
      if (friend) {
        state.mates ??= {}
        state.mates[friend.name] = friend.state
      }
      if (cash) state.cash = Math.max(0, state.cash + cash)
      if (reputation) {
        const was = state.reputation
        state.reputation = Math.max(-100, Math.min(100, was + reputation))
        state.credReason =
          'Encounter · ' +
          (state.reputation > was ? '+' : '') +
          (state.reputation - was) +
          ' Cred'
      }
      heatChange(
        state,
        action.payload.heat ??
          (reputation ? Math.min(12, Math.abs(reputation)) : 0),
        'Encounter'
      )
      if (policeEvasion)
        state.policeEvasion = Math.max(
          0,
          Math.min(100, state.policeEvasion + policeEvasion)
        )
    },
  },
})

export const {
  travel,
  purchase,
  debugTier,
  debugRun,
  buyDrug,
  sellDrug,
  takeLoan,
  payLoan,
  upgradeInventory,
  upgradePoliceEvasion,
  upgradeMarketIntel,
  toggleAdultMode,
  adjustCashFromEvent,
  adjustStatsFromEvent,
} = playerSlice.actions

export default playerSlice.reducer
