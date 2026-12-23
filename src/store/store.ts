import { configureStore } from '@reduxjs/toolkit'
import player, { PlayerState } from './playerSlice'
import market, { MarketState } from './marketSlice'
import events, { EventState } from './eventSlice'
import { decode, key } from './save'

export interface RootState {
  player: PlayerState
  market: MarketState
  events: EventState
}

export function createGameStore() {
  let preloadedState: RootState | undefined
  let unreadable = false
  try {
    const raw = localStorage.getItem(key)
    if (raw) preloadedState = decode(raw)
  } catch {
    unreadable = true
  }
  const game = configureStore({
    reducer: { player, market, events },
    preloadedState,
  })
  return Object.assign(game, {
    unreadable,
    freshRun: !preloadedState && !unreadable,
  })
}
export const store = createGameStore()
export type AppDispatch = typeof store.dispatch
